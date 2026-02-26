import { useEffect, useRef, useState } from "preact/hooks";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { isMobile } from "@/state/isMobile";
import { FunctionComponent } from "preact";
import { useTranslate } from "@/shared/i18n/i18n";
import { SportsListLoader } from "@/app/components/Loading";
import { summarySports, summarySportsLive } from "@/state/summarySports";
import slugify from "slugify";

interface SportsListProps {
  sportsData: { count: number; name: string; slug: string }[];
  selectedSport: string;
  onSelectSport: (sport: string) => void;
  theme?: "dark" | "light";
  loading?: boolean;
  isLive?: boolean;
}

export const SportsList: FunctionComponent<SportsListProps> = ({
  sportsData,
  selectedSport,
  onSelectSport,
  theme = "dark",
  loading = false,
  isLive = false,
}) => {
  console.log(
    "Rendering SportsList with data:",
    sportsData,
    "Selected Sport:",
    selectedSport,
  );
  const { t: tAlt } = useTranslate("alt");
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState<boolean>(false);
  const [showRightArrow, setShowRightArrow] = useState<boolean>(false);
  const checkScrollPosition = () => {
    if (!scrollContainerRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
    setShowLeftArrow(scrollLeft > 0);
    setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 1);
  };
  useEffect(() => {
    const scrollContainer = scrollContainerRef.current;
    if (scrollContainer) {
      // Hide webkit scrollbar
      const style = document.createElement("style");
      style.textContent = `
        .sports-scroll::-webkit-scrollbar {
          display: none;
        }
      `;
      document.head.appendChild(style);

      // Check initial scroll position
      setTimeout(() => checkScrollPosition(), 0);
      scrollContainer.addEventListener("scroll", checkScrollPosition);
      const resizeObserver = new ResizeObserver(() => checkScrollPosition());
      resizeObserver.observe(scrollContainer);

      return () => {
        scrollContainer.removeEventListener("scroll", checkScrollPosition);
        resizeObserver.disconnect();
        if (document.head.contains(style)) {
          document.head.removeChild(style);
        }
      };
    }
  }, [sportsData]);

  const scrollTabs = (direction: "left" | "right") => {
    if (!scrollContainerRef.current) return;
    const scrollAmount = scrollContainerRef.current.clientWidth * 0.8; // Scroll 80% of visible width
    const newScrollLeft =
      scrollContainerRef.current.scrollLeft +
      (direction === "right" ? scrollAmount : -scrollAmount);
    scrollContainerRef.current.scrollTo({
      left: newScrollLeft,
      behavior: "smooth",
    });
  };

  if (loading) {
    return <SportsListLoader sportsCount={6} />;
  }

  return (
    <div
      className={`relative -z-1 flex w-full py-[10px] gap-0 items-center ${theme === "dark" ? "text-[var(--text-basic-color-dark)]" : "text-[var(--text-basic-color)]"} rounded-full`}
    >
      {/* Left Arrow */}
      {showLeftArrow && (
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            scrollTabs("left");
          }}
          className={`absolute  left-0 top-[14px] flex items-center justify-start w-14 shrink-0 z-[5] ${
            isMobile.value ? "h-[64px]" : "h-[32px]"
          }`}
          style={{
            background:
              "linear-gradient(to right, var(--background-color), #00000000)",
          }}
        >
          <img
            src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
            className="w-4 h-4 rotate-180 brightness-0"
            alt={tAlt("scrollLeft")}
          />
        </button>
      )}

      {/* Scrollable Container */}
      <div
        ref={scrollContainerRef}
        className="flex gap-[6px] overflow-x-auto pt-[4px] sports-scroll min-w-0"
        style={{
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
      >
        {sportsData
          .filter((sport) => sport.count > 0)
          .map((sport) => (
            <div
              key={sport.name}
              onClick={() => onSelectSport(sport.name)}
              className={`relative flex  ${
                sport.name === selectedSport
                  ? theme === "dark"
                    ? "bg-[var(--highlight-background-dark)]"
                    : "bg-[var(--highlight-background)]"
                  : ""
              } rounded-full px-2 py-1 gap-1 items-center justify-center cursor-pointer`}
              style={{
                order: isLive
                  ? (summarySportsLive.value.config.find(
                      (s) =>
                        s.sportSlug ===
                        slugify(sport.name, {
                          lower: true,
                          trim: true,
                          strict: true,
                        }),
                    )?.order ?? 999)
                  : (summarySports.value.config.find(
                      (s) =>
                        s.sport ===
                        slugify(sport.name, {
                          lower: true,
                          trim: true,
                          strict: true,
                        }),
                    )?.order ?? 999),
              }}
            >
              <div className="w-[28px] h-[24px] flex items-center justify-center">
                <img
                  src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/sportsicons/${sport.name}.png`}
                  onError={(e) => {
                    e.currentTarget.src = `${BASE_ASSET_PUBLIC_URL}/icons/all-sports.png`;
                  }}
                  // alt={sport.name}
                  className={`w-full ${theme === "dark" ? "filter brightness-0 invert" : "brightness-0"}`}
                />
              </div>

              {/* {isMobile.value ? (
              <>
                <span className="text-[12px] truncate w-full block text-center">
                  {sport.name}
                </span>
                <span className="absolute text-[10px] top-[2px] right-[2px] pr-[10px]">
                  {sport.count}
                </span>
              </>
            ) : (
              <div className="absolute z-5 top-[-4px] right-[-3px] rounded-full bg-[var(--background-color)] shadow-[0_0_2px_1px_rgba(0,0,0,0.2)] text-[10px] flex items-center justify-center w-[16px] h-[16px]">
                <span className="bg-white/15 flex rounded-full items-center justify-center w-full h-full">
                  {sport.count}
                </span>
              </div>
            )} */}
              <span className="text-[12px] truncate w-full block text-center">
                {sport.name}
              </span>
            </div>
          ))}
      </div>

      {/* Right Arrow */}
      {showRightArrow && (
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            scrollTabs("right");
          }}
          className={`absolute right-0 top-[14px] flex items-center justify-end w-14 shrink-0 z-[5] ${
            isMobile.value ? "h-[64px]" : "h-[32px]"
          }`}
          style={{
            background:
              "linear-gradient(to left, var(--background-color), #00000000)",
          }}
        >
          <img
            src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
            className={`w-4 h-4 ${theme === "dark" ? "" : "brightness-0"}`}
            alt={tAlt("scrollRight")}
          />
        </button>
      )}
    </div>
  );
};
