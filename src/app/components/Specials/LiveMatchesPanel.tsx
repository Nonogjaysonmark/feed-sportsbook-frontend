import { FunctionComponent } from "preact";
import { Select } from "../Select";
import { liveMarkets } from "@/state/liveMarkets";
import { apiGetMatches } from "@/api/apiGetMatches";
import { useTranslate } from "@/shared/i18n/i18n";
import { summarySportsLive } from "@/state/summarySports";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "preact/hooks";
import { isMobile } from "@/state/isMobile";
import { SportsList } from "../SportsList";
import {
  LiveMatchesPanelLoader,
  UpcomingMatchSkeleton,
} from "@/app/components/Loading";
import { BASE_ASSET_PUBLIC_URL, getAppConfig } from "@/shared/config/appConfig";
import { useRouteParams } from "@/hooks/useRotueParams";
import { storeEvent } from "@/helpers/storeEvent";
import { useLocation } from "wouter-preact";
import { storeState } from "@/state/storeState";
import { loadedSidebarState } from "@/state/loadedSidebarState";
import { loadedAllMatches } from "@/state/loadedAllMatches";
import { Match } from "../MatchesBoard/components/Match";
import { linkButtonOnClick } from "@/helpers/linkButtonClick";
import { getTranslate, getTranslatedText } from "@/helpers/getTranslate";
import { getTeamlogosByArray } from "@/helpers/getTeamlogos";
import InfiniteScroll from "react-infinite-scroll-component";

/** React lib used under Preact; cast for JSX compatibility */
const InfiniteScrollComponent = InfiniteScroll as any;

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
  const [loadedCount, setLoadedCount] = useState<number>(0);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  useEffect(() => {
    (async () => {
      const lang = getAppConfig().lang;
      if (lang === "en") return;
      const data = summarySportsLive.value.data;
      if (!data) return;
      const sourceTexts = [
        ...Object.keys(data),
        ...Object.values(data).flatMap((sport) => Object.keys(sport)),
        ...Object.values(data).flatMap((sport) =>
          Object.values(sport).flatMap((region) => Object.keys(region)),
        ),
      ];
      await getTranslate(sourceTexts);
    })();
  }, [summarySportsLive.value]);

  const flatList = useMemo(() => {
    const data = summarySportsLive.value.data?.[selectedSport];
    if (!data) return [];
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
    return flat;
  }, [selectedSport, summarySportsLive.value.data]);

  const groupedLimited = useMemo(() => {
    const limited = flatList.slice(0, loadedCount);
    const grouped: Record<string, Record<string, { id: number }[]>> = {};
    for (const { event, region, league } of limited) {
      if (!grouped[region]) grouped[region] = {};
      if (!grouped[region][league]) grouped[region][league] = [];
      grouped[region][league].push(event);
    }
    return grouped;
  }, [flatList, loadedCount]);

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

  // Fetch first 10 live matches when sport/data is ready.
  useEffect(() => {
    pendingDeleteRef.current = [];
    if (!loadedSidebarState.value || !summarySportsLive.value.data) return;
    const data = summarySportsLive.value.data[selectedSport];
    if (!data) return;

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

    const firstBatch = flat.slice(0, 10);
    const eventIds = firstBatch.map((x) => x.event.id);
    const eventsTemp: Record<number, { region: string; league: string }> =
      Object.fromEntries(
        firstBatch.map(({ event, region, league }) => [
          event.id,
          { region, league },
        ]),
      );

    setLoadedCount(0);
    if (eventIds.length === 0) {
      setLoadingMatches(false);
      setLoading(false);
      return;
    }

    pendingDeleteRef.current = [...eventIds];
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const res = await apiGetMatches(eventIds);
        if (cancelled) return;
        const participantNames: Record<string, string[]> = {};
        for (const event of res || []) {
          const meta = eventsTemp[event.id];
          if (meta) {
            storeEvent({
              ...event,
              ...meta,
              sport: selectedSport,
            });
            (event.participants ?? []).forEach((p) => {
              if (p?.name) {
                if (!participantNames[selectedSport]) {
                  participantNames[selectedSport] = [];
                }
                participantNames[selectedSport].push(p.name);
              }
            });
          }
        }
        if (
          getAppConfig().lang !== "en" &&
          Object.values(participantNames).flat().length > 0
        ) {
          getTranslate(Object.values(participantNames).flat());
        }
        for (const sport of Object.keys(participantNames)) {
          if (participantNames[sport].length > 0) {
            void getTeamlogosByArray(sport, participantNames[sport]);
          }
        }
        setLoadedCount(10);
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

  const loadMore = useCallback(() => {
    if (loadingMore || loadedCount >= flatList.length) return;
    const nextBatch = flatList.slice(loadedCount, loadedCount + 10);
    if (nextBatch.length === 0) return;
    const eventIds = nextBatch.map((x) => x.event.id);
    const eventsTemp: Record<number, { region: string; league: string }> =
      Object.fromEntries(
        nextBatch.map(({ event, region, league }) => [
          event.id,
          { region, league },
        ]),
      );
    setLoadingMore(true);
    apiGetMatches(eventIds)
      .then((res) => {
        const participantNames: Record<string, string[]> = {};
        for (const event of res || []) {
          const meta = eventsTemp[event.id];
          if (meta) {
            storeEvent({
              ...event,
              ...meta,
              sport: selectedSport,
            });
            (event.participants ?? []).forEach((p) => {
              if (p?.name) {
                if (!participantNames[selectedSport]) {
                  participantNames[selectedSport] = [];
                }
                participantNames[selectedSport].push(p.name);
              }
            });
          }
        }
        if (
          getAppConfig().lang !== "en" &&
          Object.values(participantNames).flat().length > 0
        ) {
          getTranslate(Object.values(participantNames).flat());
        }
        for (const sport of Object.keys(participantNames)) {
          if (participantNames[sport].length > 0) {
            void getTeamlogosByArray(sport, participantNames[sport]);
          }
        }
        setLoadedCount((prev) => prev + nextBatch.length);
      })
      .catch((err) => console.error("Error fetching more live matches:", err))
      .finally(() => setLoadingMore(false));
  }, [loadingMore, loadedCount, flatList, selectedSport]);

  const infiniteLoader = (
    <div className="flex flex-col gap-[2px] py-[2px]">
      <UpcomingMatchSkeleton />
      <UpcomingMatchSkeleton />
      <UpcomingMatchSkeleton />
    </div>
  ) as any;

  return (
    <div
      className={`overflow-hidden flex w-full flex-col gap-2 md:p-2 rounded-[16px] bg-[var(--background-element-dark)] transition-all duration-300 ease-in-out text-[var(--text-basic-color-dark)]`}
    >
      <InfiniteScrollComponent
        dataLength={loadedCount}
        next={loadMore}
        hasMore={loadedCount < flatList.length}
        loader={infiniteLoader}
      >
        <div className="flex flex-col w-full sticky top-0">
          <div className="flex w-full pt-4 pb-2 px-2 items-center">
            <div className="flex flex-1 items-center gap-2">
              <img
                src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/live.png`}
                className="w-[24px] h-[24px] object-contain"
              />
              <span className="text-[20px] font-bold">
                {tCommon("liveMatches")}(
                {summarySportsLive.value.liveTotalCount})
              </span>
            </div>
            {pageName !== "live" && (
              <div className="flex items-center gap-2">
                <span className="text-[12px] text-[var(--text-secondary-color-dark)] font-bold rounded-full cursor-default bg-[var(--sub-element-secondary-dark)] px-2 py-1">
                  {summarySportsLive.value.liveTotalCount}{" "}
                  {tCommon("liveMatches")}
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
            )}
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
                {flatList.length === 0 ? (
                  <div className="px-2 py-2">{tCommon("noDataAvailable")}</div>
                ) : (
                  Object.keys(groupedLimited)
                    .map((region) =>
                      Object.keys(groupedLimited[region]).map((league) => {
                        const eventIds = Object.values(
                          groupedLimited[region][league],
                        ).map((event) => event.id);
                        const existEvents = Object.keys(
                          storeState.value,
                        ).filter((id) => eventIds.includes(parseInt(id)));
                        if (existEvents.length === 0) return null;
                        return (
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
                                  {getTranslatedText(region || "")}
                                  {" - "}
                                  {getTranslatedText(league || "")}
                                </span>
                              </div>
                            </button>

                            <div className="overflow-hidden transition-all duration-300 ease-in-out">
                              <div className="flex flex-col w-full h-full gap-[2px] py-[2px]">
                                <div
                                  className={`flex flex-col mt-[2px] rounded-[8px] overflow-hidden border-[1px] w-full border-[var(--border-color-dark)] bg-[var(--background-element-dark)]`}
                                >
                                  {existEvents.map((event) => (
                                    <Match
                                      key={event}
                                      eventId={parseInt(event)}
                                      theme="dark"
                                      marketSlug={selectedMarketSlug}
                                      // isLive={true}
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
              </>
            </div>
          </>
        )}
      </InfiniteScrollComponent>
    </div>
  );
};
