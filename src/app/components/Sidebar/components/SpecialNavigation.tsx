import { FunctionComponent } from "preact";
import { useState, useEffect, useMemo } from "preact/hooks";
import { BASE_ASSET_PUBLIC_URL, getAppConfig } from "@/shared/config/appConfig";
import { useLocation } from "wouter-preact";
import { isMobile } from "@/state/isMobile";
import { getFlagIconFromregionName } from "@/helpers/getFlagIconFromregionName";
import {
  SpecialNavigationItem,
  useSpecialNavigationItems,
} from "@/hooks/useSpecialNavigationItems";
import {
  apiGetPopularLeagues,
  transformPopularLeagues,
} from "@/api/special-matches/apiGetPopularLeagues";
import { tPopularLeague } from "@/types/tPopularLeagues";
import { popularLeaguesState } from "@/state/popularLeaguesState";
import { useRouteParams } from "@/hooks/useRotueParams";
import { summarySports } from "@/state/summarySports";
import { useTranslate } from "@/shared/i18n/i18n";
import { isOpenedSidebar } from "@/state/isOpenedSidebar";

interface SpecialNavigationProps {}

export const SpecialNavigation: FunctionComponent<
  SpecialNavigationProps
> = () => {
  const { baseTheme } = getAppConfig();
  const [, setLocation] = useLocation();
  const { sportName } = useRouteParams();
  const { t: tCommon } = useTranslate("common");

  const LinkButtonOnClick = (e: MouseEvent, path: string) => {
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

  // const { getRegionNameById } = useRegionCompetition();
  const [loading, setLoading] = useState<boolean>(true);
  const [itemExpanded, setItemExpanded] = useState<Record<string, boolean>>({});
  const navigationItems = useSpecialNavigationItems();

  useEffect(() => {
    const fetchPopularCompetitions = async () => {
      if (
        popularLeaguesState.value.length !== 0 ||
        Object.keys(summarySports.value).length === 0 ||
        !itemExpanded["competitions"]
      )
        return;
      try {
        setLoading(true);
        const response = await apiGetPopularLeagues();
        popularLeaguesState.value = transformPopularLeagues(response);
      } catch (error) {
        console.error("Error fetching popular competitions:", error);
        popularLeaguesState.value = [];
      } finally {
        setLoading(false);
      }
    };
    fetchPopularCompetitions();
  }, [summarySports.value, itemExpanded]);

  const onNavigationItemClick = (item: SpecialNavigationItem) => {
    if (item.isExpandable) {
      setItemExpanded((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
    } else {
      if (isMobile.value) {
        isOpenedSidebar.value = false;
      }
      setLocation(`/event-view/special/${item.id}`);
    }
  };

  return (
    <div
      className={`flex flex-col w-full ${baseTheme === "dark" ? "text-[var(--text-basic-color-dark)]" : "text-[var(--text-basic-color)]"} rounded-[4px]`}
    >
      {navigationItems.map((item) => (
        <div
          className={`flex flex-col w-full rounded-[4px] px-1 md:hover:bg-white/10 overflow-hidden ${
            item.id === sportName ? "font-bold" : ""
          }`}
          style={
            item.id === sportName
              ? { background: "var(--selected-item-color)" }
              : undefined
          }
        >
          <button
            onClick={() => {
              onNavigationItemClick(item);
            }}
            className={`flex w-full items-center justify-between py-2 rounded-[4px] text-[14px] transition-colors group ${
              !isMobile.value ? "" : ""
            } ${item.isExpandable ? "font-bold uppercase justify-start" : ""}`}
          >
            <div className="flex w-full h-full items-center gap-2">
              {item.icon && (
                <img
                  src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/${item.icon}.png`}
                  className={`w-[24px] h-[24px] ${baseTheme === "light" ? "" : "invert"}`}
                />
              )}

              <span className="text-left">{item.name}</span>
            </div>

            {item.hasArrow && (
              <>
                {item.isExpandable ? (
                  <img
                    src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
                    className={`w-[24px] h-[24px]  brightness-0 transition-all duration-300 ${baseTheme === "light" ? "" : "invert"} ${
                      itemExpanded[item.id] ? " -rotate-90" : "rotate-90"
                    }`}
                  />
                ) : (
                  <img
                    src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
                    className={`w-[24px] h-[24px]  transition-all duration-300 ${baseTheme === "light" ? "" : "invert"}`}
                  />
                )}
              </>
            )}
          </button>

          {item.isExpandable && (
            <div
              className={`overflow-hidden transition-all duration-300 ease-in-out ${
                itemExpanded[item.id]
                  ? "max-h-[2000px] opacity-100"
                  : "max-h-0 opacity-0"
              }`}
            >
              <div className="flex flex-col gap-[2px] py-[2px]">
                {loading ? (
                  <div className="flex items-center justify-center py-4 text-[12px]">
                    {tCommon("loading")}
                  </div>
                ) : (
                  popularLeaguesState.value.map((league: tPopularLeague) => (
                    <div
                      onClick={(e) => {
                        LinkButtonOnClick(
                          e,
                          `/event-view/pre-match/${league.sportName}/${league.regionSlug}/${league.leagueSlug}`,
                        );
                      }}
                      className={`flex items-center text-[12px] cursor-pointer justify-between pl-1 py-1 gap-[8px] rounded-[4px] bg-white/5 transition-colors w-full ${
                        !isMobile.value ? "hover:bg-black/5" : ""
                      }`}
                    >
                      <img
                        src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/sportsicons/${league.sportName}.png`}
                        className={`w-[16px] h-full grayscale-100 ${baseTheme === "light" ? "" : "invert"}`}
                      />
                      <div className="flex flex-1 flex-col">
                        <span className="flex-1 text-left text-[var(--text-blue)]">
                          {league.leagueName}
                        </span>
                        <span>{league.regionName}</span>
                      </div>
                      {/* <input
                        type="checkbox"
                        className="w-[16px] h-[16px] accent-[var(--primary-color)]"
                      /> */}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
