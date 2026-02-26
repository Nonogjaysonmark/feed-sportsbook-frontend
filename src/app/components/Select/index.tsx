/** @jsxImportSource preact */
import { ComponentChildren, FunctionComponent, VNode, Fragment } from "preact";
import { useState, useRef, useEffect, useMemo } from "preact/hooks";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { isMobile } from "@/state/isMobile";
import { useTranslate } from "@/shared/i18n/i18n";
import { createPortal } from "preact/compat";

interface SelectProps {
  children: ComponentChildren;
  value?: string | number | null | (string | number)[];
  onSelect: (key: string | string[] | any) => void;
  placeholder?: string;
  label?: string;
  triggerIcon?: string;
  className?: string;
  classNames?: {
    trigger?: string;
    wrapper?: string;
    panel?: string;
    item?: string;
  };
  showCheckbox?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultSelected?: string | number | null;
  notInvert?: boolean;
}

interface SelectItemProps {
  value: string | number | null;
  children: ComponentChildren;
  className?: string;
  icon?: string;
  disabled?: boolean;
}

interface SelectItemComponentProps {
  item: SelectItemProps;
  isSelected: boolean;
  showCheckbox: boolean;
  classNames: {
    item?: string;
  };
  onSelect: (value: string | number | null | any) => void;
  disabled?: boolean;
}

// This is used as a child component in JSX
export const SelectItem: FunctionComponent<SelectItemProps> = () => null;
// Make it easier to detect across bundlers/minification:
(SelectItem as any).displayName = "SelectItem";

function isVNode(x: any): x is VNode {
  return x && typeof x === "object" && "type" in x && "props" in x;
}

/**
 * Robustly collect <SelectItem /> nodes from any children shape:
 * - arrays from map()
 * - fragments (<>...</>)
 * - conditional rendering
 * - wrappers (<div>...</div>)
 */
function collectSelectItems(
  children: ComponentChildren,
  out: SelectItemProps[] = [],
): SelectItemProps[] {
  if (children == null || children === false) return out;

  // array
  if (Array.isArray(children)) {
    for (const c of children) collectSelectItems(c as any, out);
    return out;
  }

  // primitives (string/number)
  if (typeof children !== "object") return out;

  // vnode
  if (isVNode(children)) {
    const node: any = children;

    const nodeType = node.type;
    const isSelectItemNode =
      nodeType === SelectItem ||
      nodeType?.displayName === "SelectItem" ||
      nodeType?.name === "SelectItem";

    if (isSelectItemNode) {
      out.push({
        value: node.props.value,
        children: node.props.children,
        className: node.props.className,
        icon: node.props.icon,
        disabled: node.props.disabled,
      });
      return out;
    }

    // unwrap fragment
    if (nodeType === Fragment) {
      collectSelectItems(node.props?.children, out);
      return out;
    }

    // any other wrapper/component: recurse into its children
    if (node.props && "children" in node.props) {
      collectSelectItems(node.props.children, out);
    }

    return out;
  }

  // unknown object shape
  return out;
}

export const Select: FunctionComponent<SelectProps> = ({
  children,
  value,
  onSelect,
  placeholder = "Select...",
  label,
  triggerIcon,
  className = "",
  classNames = {},
  showCheckbox = false,
  defaultSelected,
  onOpenChange,
  notInvert = false,
}) => {
  const { t } = useTranslate("common");
  const [isOpen, setIsOpen] = useState(false);
  const selectRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const [panelPos, setPanelPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const setOpen = (open: boolean) => {
    setIsOpen(open);
    onOpenChange?.(open);
  };

  const isControlled = value !== undefined;

  const getInitialValue = (): string | number | null | (string | number)[] => {
    if (isControlled) return showCheckbox ? [] : null;

    if (defaultSelected !== undefined) {
      if (defaultSelected === null) return showCheckbox ? [] : null;

      if (showCheckbox) {
        return Array.isArray(defaultSelected)
          ? (defaultSelected.filter(
              (v): v is string | number => v !== null,
            ) as any)
          : [defaultSelected];
      }
      return defaultSelected;
    }

    return showCheckbox ? [] : null;
  };

  const [internalValue, setInternalValue] = useState<
    string | number | null | (string | number)[]
  >(() => getInitialValue());

  const currentValue = isControlled ? value : internalValue;
  const updatePanelPosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;

    const r = btn.getBoundingClientRect();
    setPanelPos({
      top: r.bottom + 6, // mt-1-ish
      left: r.left,
      width: r.width,
    });
  };

  useEffect(() => {
    if (!isOpen) return;

    updatePanelPosition();

    const onScroll = () => updatePanelPosition();
    const onResize = () => updatePanelPosition();

    const onPointerDown = (e: PointerEvent) => {
      const wrapper = selectRef.current;
      if (!wrapper) return;

      const path = (e.composedPath?.() ?? []) as EventTarget[];
      if (!path.includes(wrapper)) setOpen(false);
    };

    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    document.addEventListener("pointerdown", onPointerDown);

    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [isOpen]);

  // ✅ Items are collected robustly from the vnode tree
  const items = useMemo(() => collectSelectItems(children, []), [children]);

  const isMultiSelect = showCheckbox;

  const selectedValues = isMultiSelect
    ? Array.isArray(currentValue)
      ? currentValue
      : currentValue !== null && currentValue !== undefined
        ? [currentValue]
        : []
    : [];

  const selectedItem = !isMultiSelect
    ? (items.find((item) => String(item.value) === String(currentValue)) ??
      null)
    : null;

  const selectedItems = isMultiSelect
    ? items.filter((item) =>
        selectedValues.some((v) => String(v) === String(item.value)),
      )
    : [];

  const handleSelect = (itemValue: string | number | null) => {
    if (isMultiSelect) {
      const currentValues = Array.isArray(currentValue)
        ? [...currentValue]
        : currentValue !== null && currentValue !== undefined
          ? [currentValue]
          : [];

      const valueStr = String(itemValue);
      const index = currentValues.findIndex((v) => String(v) === valueStr);

      let newValues: (string | number)[];
      if (index >= 0) {
        newValues = currentValues.filter((_, i) => i !== index) as (
          | string
          | number
        )[];
      } else {
        newValues = [...currentValues, itemValue as string | number] as (
          | string
          | number
        )[];
      }

      if (!isControlled) setInternalValue(newValues);
      onSelect(newValues as string[]);
    } else {
      if (!isControlled) setInternalValue(itemValue);
      onSelect(itemValue as string);
      setOpen(false);
    }
  };

  const getDisplayText = () => {
    if (isMultiSelect) {
      if (selectedItems.length === 0) return placeholder;
      if (selectedItems.length === 1) return selectedItems[0].children;
      return `${selectedItems.length} selected`;
    } else {
      if (
        !selectedItem ||
        currentValue === null ||
        currentValue === undefined
      ) {
        return placeholder;
      }
      return selectedItem.children;
    }
  };

  const getDisplayIcon = () => {
    if (triggerIcon) return triggerIcon;

    if (isMultiSelect) {
      return selectedItems.length > 0 ? selectedItems[0].icon : null;
    } else {
      if (!selectedItem || currentValue === null || currentValue === undefined)
        return null;
      return selectedItem.icon || null;
    }
  };

  const panel =
    isOpen && panelPos
      ? createPortal(
          <div
            className={`rounded-[4px] overflow-hidden flex flex-col overflow-y-auto ${
              classNames.panel || ""
            }`}
            style={{
              position: "fixed",
              top: `${panelPos.top}px`,
              left: `${panelPos.left}px`,
              width: `${panelPos.width}px`,
              zIndex: 999999, // ✅ higher than your app
            }}
          >
            {/* your existing panel contents */}
            {items.length > 0 ? (
              items.map((item, index) => {
                const isSelected = isMultiSelect
                  ? selectedValues.some((v) => String(v) === String(item.value))
                  : String(item.value) === String(currentValue);

                const uniqueKey =
                  item.value !== null && item.value !== undefined
                    ? `item-${index}-${String(item.value)}`
                    : `item-${index}`;

                return (
                  <SelectItemRenderer
                    key={uniqueKey}
                    item={item}
                    isSelected={isSelected}
                    showCheckbox={showCheckbox}
                    classNames={classNames}
                    onSelect={handleSelect}
                    disabled={item.disabled}
                  />
                );
              })
            ) : (
              <div className="px-3 py-2 text-[12px]">
                {t("noOptionsAvailable")}
              </div>
            )}
          </div>,
          document.body,
        )
      : null;

  return (
    <div
      className={`relative ${className} ${classNames.wrapper || ""}`}
      ref={selectRef}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={(e: MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          const next = !isOpen;
          setOpen(next);
          if (next) updatePanelPosition();
        }}
        className={`w-full flex items-center px-3 py-2 rounded-[4px] ${
          classNames.trigger || ""
        }`}
      >
        {label ? (
          <div className="flex items-start flex-1">
            <span className="text-[10px] mb-1">{label}</span>
            <div className="flex items-center gap-2">
              {getDisplayIcon() && (
                <img
                  src={getDisplayIcon()!}
                  alt=""
                  className="w-[13px] h-[13px]"
                />
              )}
              <span className="font-medium text-inherit">
                {getDisplayText()}
              </span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1 flex-1 text-left">
            {getDisplayIcon() && (
              <img
                src={getDisplayIcon()!}
                alt=""
                className="w-[14px] h-[14px] shrink-0"
              />
            )}
            <span className="font-medium text-inherit">{getDisplayText()}</span>
          </div>
        )}

        <img
          src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
          className={`flex w-6 h-6 transition-transform ${notInvert ? "" : "invert"} duration-200 ${
            isOpen ? "-rotate-90" : "rotate-90"
          }`}
          alt="Toggle"
        />
      </button>
      {panel}
      {/* {isOpen && (
        <div
          className={`absolute top-full left-0 mt-1 rounded-[4px] overflow-hidden flex flex-col z-[100] w-full overflow-y-auto ${
            classNames.panel || ""
          }`}
        >
          {items.length > 0 ? (
            items.map((item, index) => {
              const isSelected = isMultiSelect
                ? selectedValues.some((v) => String(v) === String(item.value))
                : String(item.value) === String(currentValue);

              const uniqueKey =
                item.value !== null && item.value !== undefined
                  ? `item-${index}-${String(item.value)}`
                  : `item-${index}`;

              return (
                <SelectItemRenderer
                  key={uniqueKey}
                  item={item}
                  isSelected={isSelected}
                  showCheckbox={showCheckbox}
                  classNames={classNames}
                  onSelect={handleSelect}
                  disabled={item.disabled}
                />
              );
            })
          ) : (
            <div className="px-3 py-2 text-[12px]">
              {t("noOptionsAvailable")}
            </div>
          )}
        </div>
      )} */}
    </div>
  );
};

const SelectItemRenderer = ({
  item,
  isSelected,
  showCheckbox,
  classNames,
  onSelect,
  disabled = false,
}: SelectItemComponentProps) => {
  const handleClick = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    onSelect(item.value);
  };

  const handlePointerDown = (e: PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <button
      type="button"
      disabled={disabled}
      aria-disabled={disabled}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      className={`flex items-center gap-3 w-full px-3 py-2 bg-white/10 transition-colors ${
        disabled
          ? "opacity-50 cursor-not-allowed"
          : !isMobile.value
            ? "hover:bg-white/20"
            : ""
      } ${classNames.item || ""} ${item.className || ""}`}
    >
      {item.icon && (
        <img src={item.icon} alt="" className="w-[13px] h-[13px] shrink-0" />
      )}
      <div className="flex-1 text-left">
        {typeof item.children === "string" ||
        typeof item.children === "number" ? (
          <span className="whitespace-nowrap">{item.children}</span>
        ) : (
          <div className="flex items-center gap-2">{item.children}</div>
        )}
      </div>

      {showCheckbox &&
        (isSelected ? (
          <div className="w-4 h-4 rounded border-2 border-[var(--primary-color)] bg-[var(--primary-color)] flex items-center justify-center shrink-0">
            <svg
              className="w-2.5 h-2.5"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        ) : (
          <div className="w-4 h-4 rounded border-2 border-white/30 shrink-0" />
        ))}
    </button>
  );
};
