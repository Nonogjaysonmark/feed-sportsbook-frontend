import { FunctionComponent } from "preact";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { isMobile } from "@/state/isMobile";
import { MiniMatch } from "@/app/components/MatchesBoard/components/Match/MiniMatch";
import { useState, useEffect, useMemo, useRef } from "preact/hooks";
import { configState, summarySportsLive } from "@/state/summarySports";
import { useRouteParams } from "@/hooks/useRotueParams";
import { getFlagIconFromregionName } from "@/helpers/getFlagIconFromregionName";
import { useTranslate } from "@/shared/i18n/i18n";
import { storeEvent } from "@/helpers/storeEvent";
import { apiGetMatches } from "@/api/apiGetMatches";
import { storeState, willBeDeletedEventIds } from "@/state/storeState";
import { set } from "date-fns";
import { loadedSidebarState } from "@/state/loadedSidebarState";
import { computed } from "@preact/signals";

interface LiveSportSectionProps {
  selectedSportName: string;
  isExpanded?: boolean;
  toggleSport?: (sportSlug: string) => void;
  groupByRegions: boolean;
}

export const LiveSportSection: FunctionComponent<LiveSportSectionProps> = ({
  isExpanded = false,
  toggleSport,
  groupByRegions,
  selectedSportName,
}) => {
  const { t: tCommon } = useTranslate("common");
  const { sportName } = useRouteParams();
  const sport = computed(
    () => summarySportsLive.value.data?.[selectedSportName] || {},
  );
  const selectedMarkets = computed(() => sport.value?.selectedMarkets || []);
  const [expandedRegions, setExpandedRegions] = useState<Set<string>>(
    new Set([]),
  );
  const [unExpandedLeagues, setUnExpandedLeagues] = useState<Set<string>>(
    new Set([]),
  );
  const { regionName, leagueName, eventId } = useRouteParams();
  const [loadingMatches, setLoadingMatches] = useState<boolean>(false);
  const pendingDeleteRef = useRef<number[]>([]);

  // Horizontal tablist scroll controls
  const navRef = useRef<HTMLDivElement>(null);
  const [leftDisabled, setLeftDisabled] = useState(true);
  const [rightDisabled, setRightDisabled] = useState(false);

  // const eventIds = useMemo(() => {
  //   return Object.values(sport)?.flatMap(
  //     (region) =>
  //       Object.values(region || {}).flatMap((league) =>
  //         Object.values(league || {}).map((match) => match.id),
  //       ) || [],
  //   );
  // }, [sport]);

  const updateNavButtons = () => {
    const el = navRef.current;
    if (!el) return;
    setLeftDisabled(el.scrollLeft <= 0);
    setRightDisabled(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1);
  };

  const scrollNav = (direction: number) => {
    const el = navRef.current;
    if (!el) return;
    const amount = Math.max(el.clientWidth * 0.6, 120);
    el.scrollBy({ left: direction * amount, behavior: "smooth" });
  };

  useEffect(() => {
    updateNavButtons();
    const el = navRef.current;
    if (!el) return;
    const onScroll = () => updateNavButtons();
    window.addEventListener("resize", updateNavButtons);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("resize", updateNavButtons);
      el.removeEventListener("scroll", onScroll as any);
    };
  }, [selectedMarkets]);

  useEffect(() => {
    pendingDeleteRef.current = [];
    if (!isExpanded || !sportName || !loadedSidebarState.value) return;
    (async () => {
      setLoadingMatches(true);
      const eventsTemp: Record<number, { region: string; league: string }> = {};
      const promises = Object.keys(
        summarySportsLive.value.data?.[selectedSportName] || {},
      ).flatMap((r) => {
        const eventIds = Object.keys(
          summarySportsLive.value.data?.[selectedSportName]?.[r] || {},
        ).flatMap((l) =>
          Object.keys(
            summarySportsLive.value?.data?.[selectedSportName]?.[r]?.[l] || {},
          ).map((m) => {
            eventsTemp[parseInt(m)] = { region: r, league: l };
            return parseInt(m);
          }),
        );
        pendingDeleteRef.current.push(...eventIds);
        if (eventIds.length === 0) {
          setLoadingMatches(false);
          return [];
        }
        const res = apiGetMatches(eventIds);
        return res;
      });

      try {
        setLoadingMatches(true);
        const res = await Promise.all(promises);
        res.forEach((result) =>
          result.forEach((event) => {
            if (event) {
              storeEvent({
                ...event,
                ...eventsTemp[event.id],
                sport: selectedSportName,
              });
            }
          }),
        );
      } catch (error) {
        console.error("Error fetching live matches:", error);
      } finally {
        setLoadingMatches(false);
      }
    })();
    return () => {
      // Clear pending deletes on unmount or when sport changes
      pendingDeleteRef.current.forEach((id) => {
        if (parseInt(eventId ?? "0") === id) return;
        delete storeState.value[id];
      });
      pendingDeleteRef.current = [];
    };
  }, [isExpanded]);

  useEffect(() => {
    if (groupByRegions) {
      setUnExpandedLeagues(new Set([]));
    }
  }, [groupByRegions]);

  useEffect(() => {
    if (regionName) {
      setExpandedRegions((prev) => {
        const newSet = new Set(prev);
        newSet.add(regionName);
        return newSet;
      });
    }
    if (leagueName) {
      setUnExpandedLeagues((prev) => {
        const newSet = new Set(prev);
        newSet.delete(leagueName);
        return newSet;
      });
    }
  }, [regionName, leagueName]);

  const toggleRegion = (regionName: string) => {
    setExpandedRegions((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(regionName)) {
        newSet.delete(regionName);
      } else {
        newSet.add(regionName);
      }
      return newSet;
    });
  };

  const toggleLeague = (leagueName: string) => {
    setUnExpandedLeagues((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(leagueName)) {
        newSet.delete(leagueName);
      } else {
        newSet.add(leagueName);
      }
      return newSet;
    });
  };

  return (
    <div className={`flex w-full gap-2 flex-col`}>
      {/* Sport Item */}
      {!isMobile.value && (
        <button
          onClick={() => toggleSport?.(selectedSportName || "")}
          className={`flex items-center justify-between px-[5px] py-2  rounded-[4px] text-white font-medium transition-colors ${!isMobile.value ? "hover:" : ""}`}
        >
          <div className="flex items-center gap-2 flex-1">
            <div className="w-[20px] h-full text-[16px]">
              <img
                src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/sportsicons/${selectedSportName}.png`}
                alt={selectedSportName}
                className="w-[20px] h-[20px] invert"
              />
            </div>
            <span className="flex-1 text-left">{selectedSportName}</span>
            {
              <span className="text-white/60  pr-[10px]">
                {sport.value?.matchCount}
              </span>
            }
          </div>
          <img
            className={`w-[24px] rounded-[4px] h-[24px] transition-all duration-300 ${
              isExpanded ? "-rotate-90" : "rotate-90"
            }`}
            src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
            alt="arrow-right"
          />
        </button>
      )}

      {isExpanded && (
        <div className="overflow-hidden gap-2 transition-all duration-300 ease-in-out">
          {/* <div
            className={`relative flex w-full rounded-[4px] gap-[2px] items-center`}
          >
            <button
              aria-hidden
              onClick={() => scrollNav(-1)}
              // disabled={leftDisabled}
              className={`absolute left-0 z-10 flex items-center justify-center w-7 h-8 transition-opacity ${leftDisabled ? "opacity-30" : "opacity-100"}`}
              style={{
                background:
                  "linear-gradient(to right, var(--background-color-dark), #00000000)",
              }}
            >
              <img
                src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
                alt="left"
                className="w-5 h-5 -rotate-180"
              />
            </button>

            <div
              ref={navRef}
              className="flex gap-2 w-full overflow-x-auto px-1 py-1 scrollbar-hide"
            >
              {selectedMarkets?.map((market) => {
                const slug = market.marketSlug || "";
                const label =
                  liveMarketsState.value[slug]?.marketInfo?.name_template ||
                  slug;
                const isSelected = slug === selectedMarketSlug;
                return (
                  <button
                    key={slug}
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedMarketSlug(slug)}
                    className={`whitespace-nowrap px-3 py-1 text-[12px] rounded-full transition-colors ${isSelected ? "bg-white/25 text-white" : "bg-white/10 text-white/90"}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <button
              aria-hidden
              onClick={() => scrollNav(1)}
              disabled={rightDisabled}
              className={`absolute right-0 z-10 flex items-center justify-center w-7 h-8 transition-opacity ${rightDisabled ? "opacity-30 cursor-not-allowed" : "opacity-100"}`}
              style={{
                background:
                  "linear-gradient(to right, #00000000, var(--background-color-dark))",
              }}
            >
              <img
                src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
                alt="right"
                className="w-5 h-5"
              />
            </button>
          </div> */}

          <div className="flex flex-col mt-1 rounded-[4px]">
            {Object.keys(sport.value).length === 0 ? (
              <div className="px-2 py-2 text-white/40 ">
                {tCommon("noDataAvailable")}
              </div>
            ) : (
              // Original flat structure (region-competition combined)
              Object.keys(sport.value)
                ?.map((region) => {
                  const flagIcon = getFlagIconFromregionName(region || "");
                  if (
                    summarySportsLive.value.counts[selectedSportName]
                      ?.regions?.[region]?.total === 0 ||
                    configState.value[selectedSportName]?.regions?.[region]
                      ?.enabled === false
                  )
                    return null;
                  return (
                    <div
                      key={region}
                      style={{
                        order:
                          configState.value[selectedSportName]?.regions?.[
                            region
                          ]?.order || 999,
                      }}
                    >
                      {Object.keys(sport.value[region]).map((league) => {
                        if (
                          summarySportsLive.value.counts[selectedSportName]
                            ?.regions?.[region]?.leagues?.[league] === 0 ||
                          configState.value[selectedSportName]?.regions?.[
                            region
                          ]?.leagues?.[league]?.enabled === false
                        )
                          return null;
                        const eventIds = Object.values(
                          sport.value[region]?.[league] || {},
                        ).map((match) => match.id);
                        const existingEventIds = Object.keys(
                          storeState.value,
                        ).filter((id) => eventIds.includes(parseInt(id)));
                        if (existingEventIds.length === 0) return null;

                        return (
                          <div
                            key={`${region}-${league || ""}`}
                            className={`flex flex-col px-[5px] ${!unExpandedLeagues.has(league || "") ? "pb-[5px]" : ""}`}
                            style={{
                              // display: configState.value[selectedSportName]
                              //   ?.regions?.[region]?.leagues?.[league]?.enabled
                              //   ? "flex"
                              //   : "none",
                              order:
                                configState.value[selectedSportName]?.regions?.[
                                  region
                                ]?.leagues?.[league]?.order || 999,
                            }}
                          >
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleRegion(region || "");
                                toggleLeague(league || "");
                              }}
                              className={`flex items-center h-[36px] justify-between px-2 pt-2 pb-1 rounded-[4px] text-white/90 transition-colors w-full`}
                            >
                              <div className="flex items-center gap-[10px] min-w-0">
                                {flagIcon ? (
                                  <img
                                    src={flagIcon}
                                    alt={region || ""}
                                    className="w-[16px] h-[16px] rounded-full shrink-0"
                                  />
                                ) : (
                                  <div className="w-[18px] h-[12px] shrink-0" />
                                )}
                                <span className="flex-1 text-left truncate min-w-0">
                                  {region || ""} {league || ""}{" "}
                                  {/* {
                                    summarySportsLive.value.counts[
                                      selectedSportName
                                    ]?.regions?.[region]?.leagues?.[league]
                                  } */}
                                </span>
                                {/* <span className="text-white/60 pr-[10px] shrink-0">
                              {league.matchCount || 0}
                            </span> */}
                              </div>
                              <img
                                className={`w-[24px] rounded-[4px] h-[24px] transition-all duration-300 ${
                                  !unExpandedLeagues.has(league || "")
                                    ? "-rotate-90"
                                    : "rotate-90"
                                }`}
                                src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
                                alt="arrow-right"
                              />
                            </button>

                            {!unExpandedLeagues.has(league || "") && (
                              <div className="overflow-hidden transition-all duration-300 ease-in-out">
                                <div className="flex flex-col w-full h-full gap-2 rounded-[4px]">
                                  {(summarySportsLive.value?.counts[
                                    selectedSportName
                                  ]?.regions?.[region]?.leagues?.[league] ||
                                    0) > 0 ? (
                                    Object.values(
                                      sport.value[region]?.[league] || {},
                                    ).map((match) => {
                                      return (
                                        <>
                                          <MiniMatch
                                            key={match.id}
                                            selectedEventId={match.id}
                                            marketSlug={"match-result"}
                                            loading={loadingMatches}
                                          />
                                        </>
                                      );
                                    })
                                  ) : (
                                    <div className="px-2 py-2 text-white/40 text-[12px]">
                                      No matches available
                                      {
                                        summarySportsLive.value.counts[
                                          selectedSportName
                                        ]?.regions?.[region]?.leagues?.[league]
                                      }
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })
                .flat()
            )}
          </div>
        </div>
      )}
    </div>
  );
};
