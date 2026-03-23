/** @jsxImportSource preact */
import { FunctionComponent } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { useLocation } from "wouter-preact";
import { isMobile } from "@/state/isMobile";
import { useTranslate } from "@/shared/i18n/i18n";
import { useRouteParams } from "@/hooks/useRotueParams";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { getAppConfig, setAppConfig } from "@/shared/config/appConfig";
import { isOpenedSidebar } from "@/state/isOpenedSidebar";
import { isOpenedMyBet } from "@/state/betState";
import { showSearchState } from "@/state/showSearchState";
import { baseColorTheme } from "@/state/baseColorTheme";

export const TabList: FunctionComponent = () => {
  const [location, setLocation] = useLocation();
  const baseTheme = baseColorTheme.value;
  const { t } = useTranslate("navigation");
  const { pageName } = useRouteParams();
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  const onClickLinkButton = (e: MouseEvent, path: string) => {
    e.stopPropagation();
    // Check if Control (Windows/Linux) or Cmd (Mac) is pressed
    if (e.ctrlKey || e.metaKey) {
      // Open in new tab with hash-based URL
      const fullUrl = `${window.location.origin}${window.location.pathname}#sportsbook=${path}`;
      window.open(fullUrl, "_blank");
    } else {
      // Normal navigation in same tab
      setLocation(path);
    }
  };

  const tabs = [
    { id: 1, label: t("sport"), key: "pre-match", route: "/" },
    {
      id: 2,
      label: t("live-betting"),
      key: "live",
      route: "event-view/live",
    },
  ];

  const isActive = (key: string) => {
    if (isMobile.value && isOpenedMyBet.value) {
      return key === "my-bets";
    }
    if (isMobile.value && isOpenedSidebar.value) {
      return key === "menu";
    }
    if (location === "/" && key === "pre-match") return true;
    return pageName === key;
  };

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (
        showThemeMenu &&
        settingsRef.current &&
        !settingsRef.current.contains(event.target as Node)
      ) {
        setShowThemeMenu(false);
      }
    };

    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [showThemeMenu]);

  const applyTheme = (nextTheme: "light" | "dark") => {
    const cfg = getAppConfig();
    setAppConfig({ ...cfg, baseTheme: nextTheme });
    baseColorTheme.value = nextTheme;

    const root = document.getElementById("sportsbook-placeholder")?.shadowRoot;
    if (root?.host) {
      root.host.setAttribute("data-theme", nextTheme);
    } else {
      document.documentElement.setAttribute("data-theme", nextTheme);
    }
  };

  return (
    <nav className="relative flex w-full min-h-[64px] items-center justify-center gap-10 px-4 bg-[var(--sub-element-secondary)]">
      {/* <img
          className="h-full items-center object-cover"
          src={`${BASE_ASSET_PUBLIC_URL}/logo/stoiximan-logo.png`}
          alt="Logo"
        /> */}
      {/* <span className="px-[54px]"/> */}
      <div className="flex flex-1 items-center gap-8 justify-center">
        {tabs.map((tab) => {
          const active = isActive(tab.key);
          return (
            <div
              key={tab.id}
              onClick={(e) => {
                onClickLinkButton(e, tab.route);
                if (isMobile.value) {
                  isOpenedSidebar.value = false;
                  isOpenedMyBet.value = false;
                }
              }}
              className={`relative h-full text-center text-[12px] text-[var(--text-basic-color)] uppercase font-medium transition-colors cursor-pointer
                ${active ? "font-bold" : ""}
              `}
            >
              {tab.label}
              {active && (
                <div className="absolute -bottom-[24px] left-0 right-0 h-[4px] rounded-t-[2px] bg-[var(--primary-color)]" />
              )}
            </div>
          );
        })}

        {/* </div> */}
        {/* <div className="flex items-center gap-4 justify-end"> */}
        <button
          className={`relative flex md:hidden h-full text-center text-[12px] text-[var(--text-basic-color)] uppercase ${isActive("my-bets") ? "font-bold" : ""} transition-colors cursor-pointer`}
          onClick={(e) => {
            e.stopPropagation();
            if (isMobile.value) {
              isOpenedSidebar.value = false;
              isOpenedMyBet.value = !isOpenedMyBet.value;
            }
          }}
        >
          {/* <img
              src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/column.png`}
              alt="menu"
              className="w-5 min-w-5 object-contain brightness-0 invert cursor-pointer"
            /> */}
          {t("my-bets")}
          {isActive("my-bets") && (
            <div className="absolute -bottom-[24px] left-0 right-0 h-[4px] rounded-t-[2px] bg-[var(--primary-color)]" />
          )}
        </button>
        <button
          className={`relative flex md:hidden h-full text-center text-[12px] text-[var(--text-basic-color)] uppercase ${isActive("menu") ? "font-bold" : ""} transition-colors cursor-pointer`}
          onClick={(e) => {
            e.stopPropagation();
            if (isMobile.value) {
              isOpenedMyBet.value = false;
              isOpenedSidebar.value = !isOpenedSidebar.value;
            }
          }}
        >
          {/* <img
              src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/menu.png`}
              alt="menu"
              className="w-5 min-w-5  object-contain invert cursor-pointer"
            /> */}
          {t("menu")}
          {isActive("menu") && (
            <div className="absolute -bottom-[24px] left-0 right-0 h-[4px] rounded-t-[2px] bg-[var(--primary-color)]" />
          )}
        </button>
      </div>
      <div className="flex items-center gap-2">
        <div className="relative" ref={settingsRef}>
          <button
            className={`flex items-center justify-end h-full pr-3 text-[12px] text-[var(--text-basic-color)] uppercase transition-colors cursor-pointer`}
            onClick={(e) => {
              e.stopPropagation();
              setShowThemeMenu((prev) => !prev);
            }}
          >
            <img
              src={`${BASE_ASSET_PUBLIC_URL}/icons/settings.png`}
              className={`min-w-5 search-icon min-h-5 w-5 h-5 brightness-0 ${baseTheme === "light" ? "" : "invert"} rounded-full`}
            />
          </button>
          {showThemeMenu && (
            <div className="absolute right-0 top-[calc(100%+8px)] min-w-[120px] rounded-md border border-[var(--line-color)] bg-[var(--sub-element-secondary)] shadow-lg z-[200]">
              <button
                className={`w-full text-left px-3 py-2 text-[12px] uppercase text-[var(--text-basic-color)] ${baseTheme === "light" ? "font-bold" : ""}`}
                onClick={(e) => {
                  e.stopPropagation();
                  applyTheme("light");
                  setShowThemeMenu(false);
                }}
              >
                Light
              </button>
              <button
                className={`w-full text-left px-3 py-2 text-[12px] uppercase text-[var(--text-basic-color)] ${baseTheme === "dark" ? "font-bold" : ""}`}
                onClick={(e) => {
                  e.stopPropagation();
                  applyTheme("dark");
                  setShowThemeMenu(false);
                }}
              >
                Dark
              </button>
            </div>
          )}
        </div>
        <button
          className={`flex items-center justify-end h-full pr-3 text-[12px] text-[var(--text-basic-color)] uppercase ${isActive("search") ? "font-bold" : ""} transition-colors cursor-pointer`}
          onClick={(e) => {
            e.stopPropagation();
            showSearchState.value = !showSearchState.value;
          }}
        >
          <img
            src={`${BASE_ASSET_PUBLIC_URL}/icons/search.png`}
            className={`min-w-5 search-icon min-h-5 w-5 h-5 brightness-0 ${baseTheme === "light" ? "" : "invert"} rounded-full`}
          />
        </button>
      </div>
    </nav>
  );
};
