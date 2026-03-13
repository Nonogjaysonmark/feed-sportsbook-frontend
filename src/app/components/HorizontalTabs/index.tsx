import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { FunctionalComponent } from "preact";
import { useEffect, useRef, useState, useCallback } from "preact/hooks";

type Props = {
  children: preact.ComponentChildren;
  className?: string; // wrapper
  scrollerClassName?: string; // the scrolling row
  step?: number; // px to scroll per click
};

export const HorizontalTabs: FunctionalComponent<Props> = ({
  children,
  className = "",
  scrollerClassName = "",
  step = 260,
}) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const update = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;

    // small epsilon to avoid off-by-1 rounding issues
    const eps = 1;
    setCanLeft(el.scrollLeft > eps);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - eps);
  }, []);

  useEffect(() => {
    update();
    const el = scrollerRef.current;
    if (!el) return;

    const onScroll = () => update();
    el.addEventListener("scroll", onScroll, { passive: true });

    const ro = new ResizeObserver(() => update());
    ro.observe(el);

    // if children change widths, update on next frame
    const raf = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, [update, children]);

  const scrollByPx = (dx: number) => {
    scrollerRef.current?.scrollBy({ left: dx, behavior: "smooth" });
  };

  return (
    <div className={`relative w-full ${className}`}>
      {/* Left button */}
      <button
        type="button"
        aria-label="Scroll left"
        onClick={() => scrollByPx(-step)}
        disabled={!canLeft}
        className={[
          "absolute left-1 top-1/2 -translate-y-1/2 z-10",
          "h-8 w-8 rounded-full border border-white/10 bg-black/40 backdrop-blur",
          "flex items-center justify-center",
          "disabled:opacity-0 disabled:pointer-events-none",
        ].join(" ")}
      >
        <img
          src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
          className="w-4 h-4 rotate-180 brightness-0 invert"
          alt="scroll-left"
        />
      </button>

      {/* Right button */}
      <button
        type="button"
        aria-label="Scroll right"
        onClick={() => scrollByPx(step)}
        disabled={!canRight}
        className={[
          "absolute right-1 top-1/2 -translate-y-1/2 z-10",
          "h-8 w-8 rounded-full border border-white/10 bg-black/40 backdrop-blur",
          "flex items-center justify-center",
          "disabled:opacity-0 disabled:pointer-events-none",
        ].join(" ")}
      >
        <img
          src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
          className="w-4 h-4 brightness-0 invert"
          alt="scroll-right"
        />
      </button>

      {/* The actual scroller */}
      <div
        ref={scrollerRef}
        className={[
          "overflow-x-auto overflow-y-hidden whitespace-nowrap",
          "scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none]",
          "[&::-webkit-scrollbar]:hidden",
          // "px-10", // space for buttons
          scrollerClassName,
        ].join(" ")}
      >
        {/* Use inline-flex so items stay in one line */}
        <div className="inline-flex gap-2">{children}</div>
      </div>

      {/* Optional fade edges (nice like many UIs) */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-black/60 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-black/60 to-transparent" />
    </div>
  );
};
