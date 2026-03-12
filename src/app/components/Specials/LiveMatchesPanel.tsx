import { FunctionComponent } from "preact";
import { Select } from "../Select";
import { liveMarkets } from "@/state/liveMarkets";
import { apiGetMatches } from "@/api/apiGetMatches";
import { useTranslate } from "@/shared/i18n/i18n";
import { summarySportsLive } from "@/state/summarySports";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { isMobile } from "@/state/isMobile";
import { SportsList } from "../SportsList";
import { LiveMatchesPanelLoader } from "@/app/components/Loading";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { useRouteParams } from "@/hooks/useRotueParams";
import { storeEvent } from "@/helpers/storeEvent";
import { useLocation } from "wouter-preact";
import { storeState } from "@/state/storeState";
import { loadedSidebarState } from "@/state/loadedSidebarState";
import { loadedAllMatches } from "@/state/loadedAllMatches";
import { Match } from "../MatchesBoard/components/Match";
import { linkButtonOnClick } from "@/helpers/linkButtonClick";

export const LiveMatchesPanel: FunctionComponent = () => {
  const { t: tCommon } = useTranslate("common");
  const [, setLocation] = useLocation();

  const [selectedSport, setSelectedSport] = useState<string>("Soccer");

  const pendingDeleteRef = useRef<number[]>([]);
  const [loadingMatches, setLoadingMatches] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedMarketSlug, setSelectedMarketSlug] =
    useState<string>("Winner");
  const [sportsData, setSportsData] = useState<
    { count: number; name: string; slug: string }[]
  >([]);
  const [loadedAll, setLoadedAll] = useState<boolean>(false);
  const { pageName } = useRouteParams();
  const [showAllMatches, setShowAllMatches] = useState<boolean>(false);
  const matchLimit =
    pageName === "live" ? (showAllMatches ? undefined : 10) : 7;

  const groupedLimited = useMemo(() => {
    const data = summarySportsLive.value.data?.[selectedSport];
    if (!data) return {} as Record<string, Record<string, { id: number }[]>>;
    const regions =
      pageName === "live"
        ? Object.keys(data)
        : Object.keys(data)
            .filter((r) => r !== "Esoccer")
            .slice(0, 2);
    const flat: { event: { id: number }; region: string; league: string }[] =
      [];
    for (const region of regions) {
      const leagues =
        pageName === "live"
          ? Object.keys(data[region] ?? {})
          : Object.keys(data[region] ?? {}).slice(0, 2);
      for (const league of leagues) {
        const events = Object.values(data[region]?.[league] ?? {});
        for (const event of events) flat.push({ event, region, league });
      }
    }
    const limited = matchLimit != null ? flat.slice(0, matchLimit) : flat;
    const grouped: Record<string, Record<string, { id: number }[]>> = {};
    for (const { event, region, league } of limited) {
      if (!grouped[region]) grouped[region] = {};
      if (!grouped[region][league]) grouped[region][league] = [];
      grouped[region][league].push(event);
    }
    return grouped;
  }, [selectedSport, pageName, matchLimit, summarySportsLive.value.data]);

  const selectedMarekts = [
    "Winner",
    "Total",
    "Double Chance",
    "Both Teams to Score",
    "Half Time Over/Under",
    "Corners",
    "Handicap",
  ];
  const marketLabels = {
    winner: ["W1", "X", "W2"],
    total: ["OVER", "UNDER"],
    handicap: ["HOME", "AWAY"],
  };
  // const selectedMarkets = useMemo(() => {
  //   return (
  //     summarySportsLive.value.config.find(
  //       (s) =>
  //         s.sportSlug ===
  //         slugify(selectedSport, { lower: true, trim: true, strict: true }),
  //     )?.selectedMarkets || []
  //   );
  // }, [selectedSport, summarySportsLive.value]);

  // useEffect(() => {
  //   setSelectedMarketSlug(
  //     selectedMarekts.length > 0 ? selectedMarekts[0] || "" : "",
  //   );
  // }, [selectedMarkets.length]);

  // Fetch live matches for all sports concurrently and populate eventsBySport
  useEffect(() => {
    pendingDeleteRef.current = [];
    if (
      !loadedSidebarState.value ||
      !summarySportsLive.value.data
      // !config.value?.[selectedSport]?.enabled
    ) {
      return;
    }
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const eventsTemp: Record<number, { region: string; league: string }> =
          {};
        if (pageName === "live") {
          const promises = Object.keys(
            summarySportsLive.value.data?.[selectedSport] || {},
          ).flatMap(async (r) => {
            const eventIds = Object.keys(
              summarySportsLive.value.data?.[selectedSport]?.[r] || {},
            )?.flatMap(
              (l) =>
                Object.keys(
                  summarySportsLive.value.data?.[selectedSport]?.[r]?.[l] || {},
                ).map((m) => {
                  eventsTemp[parseInt(m)] = {
                    region: r,
                    league: l,
                  };
                  return parseInt(m);
                }) || [],
            );
            if (eventIds.length === 0) return [];
            pendingDeleteRef.current.push(...eventIds);
            // return apiGetMatches(eventIds || []).then((res) => ({
            //   events: res,
            // }));
            const res = await apiGetMatches(eventIds || []);
            if (!res?.length) {
              summarySportsLive.value.counts = {
                ...summarySportsLive.value.counts,
                [selectedSport]: {
                  ...summarySportsLive.value.counts[selectedSport],
                  regions: {
                    ...summarySportsLive.value.counts[selectedSport]?.regions,
                    [r]: {
                      total: 0,
                      leagues: {},
                    },
                  },
                },
              };
            }
            for (const event of res) {
              storeEvent({
                ...event,
                ...eventsTemp[event.id],
                sport: selectedSport,
              });
            }
          });
          await Promise.all(promises);
          if (cancelled) return;
          // results.forEach(({ events }) => {
          //   events.forEach((event) => {
          //     storeEvent({
          //       ...event,
          //       ...eventsTemp[event.id],
          //       sport: selectedSport,
          //     });
          //   });
          // });
        } else {
          const promises = Object.keys(
            summarySportsLive.value.data?.[selectedSport] ?? {},
          )
            .filter((r) => r !== "Esoccer")
            .slice(0, 2)
            .flatMap(async (r) => {
              const eventIds =
                Object.keys(summarySportsLive.value.data?.[selectedSport]?.[r])
                  ?.slice(0, 2)
                  .flatMap((l) =>
                    Object.keys(
                      summarySportsLive.value.data?.[selectedSport]?.[r]?.[l],
                    ).map((m) => {
                      eventsTemp[parseInt(m)] = {
                        region: r,
                        league: l,
                      };
                      return parseInt(m);
                    }),
                  ) || [];
              if (eventIds.length === 0) return [];
              pendingDeleteRef.current.push(...eventIds);
              const res = await apiGetMatches(eventIds || []);
              if (!res?.length) {
                summarySportsLive.value.counts = {
                  ...summarySportsLive.value.counts,
                  [selectedSport]: {
                    ...summarySportsLive.value.counts[selectedSport],
                    regions: {
                      ...summarySportsLive.value.counts[selectedSport]?.regions,
                      [r]: {
                        total: 0,
                        leagues: {},
                      },
                    },
                  },
                };
              }
              for (const event of res) {
                storeEvent({
                  ...event,
                  ...eventsTemp[event.id],
                  sport: selectedSport,
                });
              }
              for (const event of res) {
                storeEvent({
                  ...event,
                  ...eventsTemp[event.id],
                  sport: selectedSport,
                });
              }
            });
          await Promise.all(promises);
          if (cancelled) return;
        }
        setLoadedAll(true);
        loadedAllMatches.value = true;
      } catch (err) {
        console.error("Error fetching live matches for all sports:", err);
      } finally {
        if (!cancelled) {
          setLoadingMatches(false);
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      pendingDeleteRef.current.forEach((id) => {
        delete storeState.value[id];
      });
      pendingDeleteRef.current = [];
    };
  }, [selectedSport, pageName, loadedSidebarState.value]);

  useEffect(() => {
    setSportsData(
      Object.keys(summarySportsLive.value.data).map((sport) => ({
        count: Object.values(summarySportsLive.value.data[sport]).reduce(
          (acc, region) =>
            acc +
            Object.values(region).reduce(
              (acc, league) => acc + Object.keys(league).length,
              0,
            ),
          0,
        ),
        name: sport,
        slug: sport,
      })) || [],
    );
  }, [summarySportsLive.value]);

  return (
    <div
      className={`overflow-hidden flex w-full flex-col gap-2 md:p-2 rounded-[16px] bg-[var(--background-element-dark)] transition-all duration-300 ease-in-out text-[var(--text-basic-color-dark)]`}
    >
      <div className="flex flex-col w-full sticky top-0">
        <div className="flex w-full pt-4 pb-2 px-2 items-center">
          <div className="flex flex-1 items-center gap-2">
            <img
              src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/live.png`}
              className="w-[24px] h-[24px] object-contain"
            />
            <span className="text-[20px] font-bold">
              {tCommon("liveMatches")}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[12px] text-[var(--text-secondary-color-dark)] rounded-full cursor-default bg-[var(--sub-element-secondary-dark)] px-2 py-1">
              {summarySportsLive.value.liveTotalCount} {tCommon("liveMatches")}
            </span>
            <img
              src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/arrow.png`}
              className={`w-[12px] h-[12px] object-contain cursor-pointer ${pageName === "live" && "hidden"}`}
              alt="arrow"
              onClick={() => {
                if (pageName !== "live") {
                  setLocation("/event-view/live");
                }
              }}
            />
          </div>
        </div>
        <SportsList
          sportsData={sportsData}
          selectedSport={selectedSport}
          onSelectSport={(sport) => setSelectedSport(sport)}
          theme="dark"
          loading={loadingMatches}
          isLive={true}
        />
      </div>
      {loading ? (
        <LiveMatchesPanelLoader showMarketTabs={pageName === "live"} />
      ) : (
        <>
          {
            <div className="flex w-full rounded-[4px] md:px-2 gap-[2px] items-center mb-[10px]">
              {/* Styled Tablist for market types */}
              <nav
                role="tablist"
                aria-label="Market types"
                className={`flex gap-6 w-full ${isMobile && "overflow-x-auto scrollbar-none"} md:px-4 text-[var(--text-basic-color-dark)] snap-x snap-mandatory`}
              >
                {selectedMarekts.map((m) => {
                  const isSelected = selectedMarketSlug === m;
                  return (
                    <button
                      role="tab"
                      aria-selected={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      title={m}
                      key={m}
                      className={`snap-start flex items-center ${!isMobile && "overflow-x-auto"} justify-center whitespace-nowrap transition-colors text-sm ${
                        isSelected
                          ? "border-b-[2px] border-[var(--primary-border-color)] font-bold"
                          : "hover:font-bold"
                      } focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400`}
                      onClick={() => {
                        setSelectedMarketSlug(m);
                      }}
                    >
                      <span className="truncate uppercase">{m}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          }
          <div className="flex flex-col mt-1 rounded-[4px]">
            <>
              {Object.keys(summarySportsLive.value.data?.[selectedSport] ?? {})
                ?.length === 0 ? (
                <div className="px-2 py-2">{tCommon("noDataAvailable")}</div>
              ) : pageName === "live" ? (
                Object.keys(groupedLimited)
                  .map((region) =>
                    Object.keys(groupedLimited[region]).map((league) => (
                      <div
                        key={`${region}-${league}`}
                        className={`flex flex-col md:px-[5px]`}
                      >
                        <button
                          className={`flex items-center h-[34px] justify-start py-2 transition-colors w-full`}
                        >
                          <div className="flex items-center text-[12px] md:px-2 pb-1 pt-2 gap-2 flex-1 min-w-0">
                            <img
                              src={`${BASE_ASSET_PUBLIC_URL}/icons/star.png`}
                              className="w-[16px] h-[16px] object-contain"
                            />
                            <span className="flex-1 text-left truncate min-w-0">
                              {region || ""}
                              {" - "}
                              {league || ""}
                            </span>
                          </div>
                        </button>

                        <div className="overflow-hidden transition-all duration-300 ease-in-out">
                          <div className="flex flex-col w-full h-full gap-[2px] py-[2px]">
                            <div
                              className={`flex flex-col mt-[2px] rounded-[8px] overflow-hidden border-[1px] w-full border-[var(--border-color-dark)] bg-[var(--background-element-dark)]`}
                            >
                              {groupedLimited[region][league].map((event) => (
                                <Match
                                  key={event.id}
                                  eventId={event.id}
                                  theme="dark"
                                  marketSlug={selectedMarketSlug}
                                  isLive={true}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )),
                  )
                  .flat()
              ) : (
                Object.keys(groupedLimited)
                  .map((region) =>
                    Object.keys(groupedLimited[region]).map((league) => (
                      <div
                        key={`l-${region}-${league || ""}`}
                        className={`flex flex-col md:px-[5px]`}
                      >
                        <button
                          className={`flex items-center h-[34px] justify-start py-2 transition-colors w-full`}
                        >
                          <div className="flex items-center text-[12px] px-2 pb-1 pt-2 gap-2 flex-1 min-w-0">
                            <img
                              src={`${BASE_ASSET_PUBLIC_URL}/icons/star.png`}
                              className="w-[16px] h-[16px] object-contain"
                            />
                            <span className="flex-1 text-left truncate min-w-0">
                              {region || ""}
                              {" - "}
                              {league || ""}
                            </span>
                          </div>
                        </button>

                        <div className="overflow-hidden transition-all duration-300 ease-in-out">
                          <div className="flex flex-col w-full h-full gap-[2px] py-[2px]">
                            <div
                              className={`flex flex-col mt-[2px] rounded-[8px] overflow-hidden border-[1px] w-full border-[var(--border-color-dark)] bg-[var(--background-element-dark)]`}
                            >
                              {groupedLimited[region][league].map((event) => (
                                <Match
                                  key={event.id}
                                  eventId={event.id}
                                  theme="dark"
                                  marketSlug={selectedMarketSlug}
                                  isLive={true}
                                  allowAutoSelect={true}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )),
                  )
                  .flat()
              )}
              <button
                className="text-[12px] md:mx-[5px] md:py-2 text-[var(--text-secondary-color-dark)] rounded-full cursor-pointer bg-[var(--sub-element-secondary-dark)] px-2 py-1"
                onClick={(e) => {
                  if (pageName === "live") {
                    setShowAllMatches(!showAllMatches);
                  } else {
                    linkButtonOnClick(e, "/event-view/live", setLocation);
                  }
                }}
              >
                {showAllMatches ? "Show Less" : "Show All"}
              </button>
            </>
          </div>
        </>
      )}
    </div>
  );
};
