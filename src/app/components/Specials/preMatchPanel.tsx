import { FunctionComponent } from "preact";
import { Select } from "../Select";
import { liveMarkets } from "@/state/liveMarkets";
import { apiGetMatches } from "@/api/apiGetMatches";
import { useTranslate } from "@/shared/i18n/i18n";
import { summarySports } from "@/state/summarySports";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { isMobile } from "@/state/isMobile";
import { SportsList } from "../SportsList";
import { LiveMatchesPanelLoader } from "@/app/components/Loading";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { storeEvent } from "@/helpers/storeEvent";
import { useLocation } from "wouter-preact";
import { storeState } from "@/state/storeState";
import { loadedSidebarState } from "@/state/loadedSidebarState";
import { loadedAllMatches } from "@/state/loadedAllMatches";
import { Match } from "../MatchesBoard/components/Match";
import { linkButtonOnClick } from "@/helpers/linkButtonClick";
import { popularMatchesState } from "@/state/popularMatchesState";
import { apiGetFeaturedMatches } from "@/api/special-matches/apiGetFeaturedMatches";

export const PreMatchPanel: FunctionComponent = () => {
  const { t: tCommon } = useTranslate("common");
  const { t } = useTranslate("navigation");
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
  const [showMore, setShowMore] = useState<boolean>(false);
  const matchLimit = showMore ? undefined : 7;

  const groupedLimited = useMemo(() => {
    const data = summarySports.value.data?.[selectedSport];
    if (!data) return {} as Record<string, Record<string, { id: number }[]>>;
    const regions = Object.keys(data).filter((r) => r !== "Esoccer");
    const flat: { event: { id: number }; region: string; league: string }[] =
      [];
    for (const region of regions) {
      const leagues = Object.keys(data[region] ?? {});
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
  }, [selectedSport, matchLimit, summarySports.value.data]);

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
  //     summarySports.value.config.find(
  //       (s) =>
  //         s.sportSlug ===
  //         slugify(selectedSport, { lower: true, trim: true, strict: true }),
  //     )?.selectedMarkets || []
  //   );
  // }, [selectedSport, summarySports.value]);

  // useEffect(() => {
  //   setSelectedMarketSlug(
  //     selectedMarekts.length > 0 ? selectedMarekts[0] || "" : "",
  //   );
  // }, [selectedMarkets.length]);

  useEffect(() => {
    if (Object.keys(popularMatchesState.value).length > 0) return;
    (async () => {
      try {
        const res = await apiGetFeaturedMatches();
        popularMatchesState.value = (res ?? {}) as Record<
          string,
          Record<string, Record<string, number[]>>
        >;
        let total = 0;
        const state = popularMatchesState.value;
        for (const sport of Object.keys(state)) {
          for (const region of Object.keys(state[sport] ?? {})) {
            for (const league of Object.keys(state[sport][region] ?? {})) {
              total += (state[sport][region][league] ?? []).length;
            }
          }
        }
        sportsData.push({
          count: total,
          name: "Popular",
          slug: "Popular",
        });
      } catch (e) {
        console.error("Error fetching featured/popular matches:", e);
      }
    })();
  }, []);

  useEffect(() => {
    pendingDeleteRef.current = [];
    if (!loadedSidebarState.value || !summarySports.value.data) {
      return;
    }
    const data = summarySports.value.data[selectedSport];
    if (!data) return;

    const regions = Object.keys(data).filter((r) => r !== "Esoccer");
    const flat: { event: { id: number }; region: string; league: string }[] =
      [];
    if (selectedSport === "Popular") {
      const state = popularMatchesState.value;
      for (const sport of Object.keys(state)) {
        for (const region of Object.keys(state[sport] ?? {})) {
          for (const league of Object.keys(state[sport][region] ?? {})) {
            const ids = state[sport][region][league] ?? [];
            for (const id of ids) {
              flat.push({
                event: { id },
                region,
                league,
              });
            }
          }
        }
      }
    }
    for (const region of regions) {
      const leagues = Object.keys(data[region] ?? {});
      for (const league of leagues) {
        const events = Object.values(data[region]?.[league] ?? {});
        for (const event of events) flat.push({ event, region, league });
      }
    }

    const toFetch = flat.slice(0, 20);
    const eventIds = toFetch.map((x) => x.event.id);
    const eventsTemp: Record<number, { region: string; league: string }> =
      Object.fromEntries(
        toFetch.map(({ event, region, league }) => [
          event.id,
          { region, league },
        ]),
      );

    if (eventIds.length === 0) return;

    pendingDeleteRef.current = [...eventIds];
    let cancelled = false;

    const chunks: number[][] = [];
    for (let i = 0; i < eventIds.length; i += 20) {
      chunks.push(eventIds.slice(i, i + 20));
    }

    (async () => {
      setLoading(true);
      try {
        const results = await Promise.all(
          chunks.map((ids) => apiGetMatches(ids)),
        );
        if (cancelled) return;
        for (const res of results) {
          if (!res) continue;
          for (const event of res) {
            const meta = eventsTemp[event.id];
            if (meta) {
              storeEvent({
                ...event,
                ...meta,
                sport: selectedSport,
              });
            }
          }
        }
        setLoadedAll(true);
        loadedAllMatches.value = true;
      } catch (err) {
        console.error("Error fetching live matches:", err);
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
  }, [selectedSport, loadedSidebarState.value]);

  useEffect(() => {
    setSportsData(
      Object.keys(summarySports.value.data).map((sport) => ({
        count: Object.values(summarySports.value.data[sport]).reduce(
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
  }, [summarySports.value]);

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
              {t("Join-the-action")}
            </span>
          </div>
          {/* <div className="flex items-center gap-2">
            <span className="text-[12px] text-[var(--text-secondary-color-dark)] rounded-full cursor-default bg-[var(--sub-element-secondary-dark)] px-2 py-1">
              {summarySports.value.counts[selectedSport]?.total} {tCommon("liveMatches")}
            </span>
            <img
              src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/arrow.png`}
              className="w-[12px] h-[12px] object-contain cursor-pointer"
              alt="arrow"
              onClick={() => setLocation("/event-view/live")}
            />
          </div> */}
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
        <LiveMatchesPanelLoader showMarketTabs={false} />
      ) : (
        <>
          {
            <div className="flex w-full rounded-[4px] px-2 gap-[2px] items-center mb-[10px]">
              {/* Styled Tablist for market types */}
              <nav
                role="tablist"
                aria-label="Market types"
                className={`flex gap-6 w-full ${isMobile && "overflow-x-auto scrollbar-none"} px-4 text-[var(--text-basic-color-dark)] snap-x snap-mandatory`}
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
                          : "hover:pb-[2px]"
                      } focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400`}
                      onClick={() => {
                        setSelectedMarketSlug(m);
                      }}
                    >
                      <span className="truncate">{m}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          }
          <div className="flex flex-col mt-1 rounded-[4px]">
            <>
              {Object.keys(summarySports.value.data?.[selectedSport] ?? {})
                ?.length === 0 ? (
                <div className="px-2 py-2">{tCommon("noDataAvailable")}</div>
              ) : (
                Object.keys(groupedLimited)
                  .map((region) =>
                    Object.keys(groupedLimited[region]).map((league) => {
                      const eventIds = Object.values(
                        groupedLimited[region][league],
                      ).map((event) => event.id);
                      const existEvents = Object.keys(storeState.value).filter(
                        (id) => eventIds.includes(parseInt(id)),
                      );
                      if (existEvents.length === 0) return null;
                      return (
                        <div
                          key={`l-${region}-${league || ""}`}
                          className={`flex flex-col md:px-[5px]`}
                        >
                          {/* <button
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
                          </button> */}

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
                                    // isLive={true}
                                    allowAutoSelect={true}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    }),
                  )
                  .flat()
              )}
              <button
                className="text-[12px] md:mx-[5px] md:py-2 text-[var(--text-secondary-color-dark)] rounded-full cursor-pointer bg-[var(--sub-element-secondary-dark)] px-2 py-1"
                onClick={() => {
                  setShowMore(!showMore);
                }}
              >
                {showMore ? "Show Less" : "Show More"}
              </button>
            </>
          </div>
        </>
      )}
    </div>
  );
};
