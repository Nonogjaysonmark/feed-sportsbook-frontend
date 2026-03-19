import { FunctionComponent } from "preact";
import { useRef, useEffect, useState, useMemo } from "preact/hooks";
import { useLocation } from "wouter-preact";
import { BASE_ASSET_PUBLIC_URL, getAppConfig } from "@/shared/config/appConfig";
import { sidebarItemsCybet } from "@/shared/utils/Sports";
import { isMobile } from "@/state/isMobile";
import { useTranslate } from "@/shared/i18n/i18n";
import { linkButtonOnClick } from "@/helpers/linkButtonClick";
import { tSearchEvent } from "@/api/apiSearchEvents";
import { getTranslate, getTranslatedText } from "@/helpers/getTranslate";

interface SearchResultPanelProps {
  results: tSearchEvent[];
  onClose: () => void;
  panelRef?: preact.RefObject<HTMLDivElement>;
}

export const SearchResultPanel: FunctionComponent<SearchResultPanelProps> = ({
  results,
  onClose,
  panelRef,
}) => {
  const { t } = useTranslate("alt");
  const { t: tSidebar } = useTranslate("sidebar");
  const [, setLocation] = useLocation();

  const internalPanelRef = useRef<HTMLDivElement>(null);
  const panelRefToUse = panelRef || internalPanelRef;
  const [maxHeight, setMaxHeight] = useState<string>("100px");

  useEffect(() => {
    const calculateHeight = () => {
      const ref = panelRefToUse?.current;
      if (ref) {
        // Calculate distance from panel's top to bottom of viewport
        const rect = ref.getBoundingClientRect();
        const distanceToBottom = window.innerHeight - rect.top;
        // Set maxHeight to reach the bottom of the screen with some padding
        setMaxHeight(`${Math.max(200, distanceToBottom - 10)}px`);
      }
    };

    // Use requestAnimationFrame to ensure DOM is ready
    requestAnimationFrame(calculateHeight);
    window.addEventListener("resize", calculateHeight);
    return () => window.removeEventListener("resize", calculateHeight);
  }, [results, panelRefToUse]);

  useEffect(() => {
    if (getAppConfig().lang === "en") return;
    if (!results?.length) return;
    const sourceTexts = new Set<string>();
    results.forEach((r) => {
      if (r.league?.name) sourceTexts.add(r.league.name);
      r.participants?.forEach((p) => {
        if (p?.name) sourceTexts.add(p.name);
      });
    });
    if (sourceTexts.size) getTranslate([...sourceTexts]);
  }, [results]);

  const formatDate = (timestamp: number): string => {
    const date = new Date(timestamp);
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  };

  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    return `${hours}:${minutes}`;
  };

  if (results.length === 0) {
    return null;
  }

  return (
    <div
      ref={panelRefToUse}
      className={`absolute top-[50px] left-[5px] right-[5px] h-full z-50 bg-[var(--background-color)] rounded-[4px] overflow-auto border border-white/15 flex flex-col max-h-${maxHeight}`}
      style={{ maxHeight }}
    >
      <div className="flex items-center justify-between px-3 py-2 bg-[var(--greenblue-color)] border-b border-white/10 shrink-0">
        <span className="text-black text-[12px]">
          {tSidebar("searchResults")} ({results.length})
        </span>
        <button
          onClick={onClose}
          className={` transition-colors ${!isMobile.value ? "hover:" : ""}`}
        >
          <img
            src={`${BASE_ASSET_PUBLIC_URL}/icons/close.png`}
            className="w-3"
            alt={t("close")}
          />
        </button>
      </div>
      <div className="flex flex-col flex-1 overflow-y-auto min-h-0 gap-[1px]">
        {results.map((result) => {
          return (
            <div key={result.eventId} className="flex flex-col gap-[2px]">
              <div
                onClick={(e) => {
                  linkButtonOnClick(
                    e,
                    `/event-view/pre-match/${result.sportSlug}/${result.regionSlug}/${result.leagueSlug}/${result.eventId}`,
                    setLocation,
                  );
                }}
                className={`w-full cursor-pointer flex flex-col px-3 py-2 bg-white/10 transition-colors ${
                  !isMobile.value ? "hover:bg-white/10" : ""
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-left text-[11px] truncate">
                    {getTranslatedText(result.league.name || "")}
                  </span>
                </div>
                <div className="text-[11px] truncate text-left mb-1">
                  {getTranslatedText(result.participants[0].name || "")} -{" "}
                  {getTranslatedText(result.participants[1].name || "")}
                </div>
                <div className="text-[11px] truncate text-left">
                  {formatDate(result.startDate)}, {formatTime(result.startDate)}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
