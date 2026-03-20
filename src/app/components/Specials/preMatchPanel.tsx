import { FunctionComponent } from "preact";
import { Select } from "../Select";
import { liveMarkets } from "@/state/liveMarkets";
import { apiGetMatches } from "@/api/apiGetMatches";
import { useTranslate } from "@/shared/i18n/i18n";
import { summarySports } from "@/state/summarySports";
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
import { loadedMatchesState } from "@/state/loadedMatchesState";
import { loadedPrematchState } from "@/state/loadedPrematch";
import { getTranslate } from "@/helpers/getTranslate";
import { getAppConfig } from "@/shared/config/appConfig";
import { apiGetTeamLogoByArray } from "@/api/apiGetTeamLogoByArray";
import { getTeamlogosByArray } from "@/helpers/getTeamlogos";

export const PreMatchPanel: FunctionComponent = () => {
  const { t: tCommon } = useTranslate("common");
  const { t } = useTranslate("navigation");
  const [, setLocation] = useLocation();

  const [selectedSport, setSelectedSport] = useState<string>("Popular");

  const [loadingMatches, setLoadingMatches] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedMarketSlug, setSelectedMarketSlug] =
    useState<string>("Winner");
  const [sportsData, setSportsData] = useState<
    { count: number; name: string; slug: string }[]
  >([]);
  const [loadedCount, setLoadedCount] = useState<Record<string, number>>({});
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [loadedSports, setLoadedSports] = useState<Set<string>>(new Set());

  type FlatItem = {
    id: number;
    region: string;
    league: string;
    sport: string;
  };
  type Grouped = Record<string, Record<string, { id: number }[]>>;

  const fromFlat = (flat: FlatItem[]): Grouped => {
    const out: Grouped = {};
    for (const { id, region, league } of flat) {
      if (!out[region]) out[region] = {};
      if (!out[region][league]) out[region][league] = [];
      out[region][league].push({ id });
    }
    return out;
  };

  const flatList = useMemo((): FlatItem[] => {
    if (selectedSport === "Popular") {
      const list: FlatItem[] = [];
      const state = popularMatchesState.value;
      for (const sport of Object.keys(state)) {
        for (const region of Object.keys(state[sport] ?? {})) {
          for (const league of Object.keys(state[sport][region] ?? {})) {
            const ids = state[sport][region][league] ?? [];
            for (const id of ids) {
              list.push({
                id: id,
                region: region as string,
                league: league as string,
                sport: sport as string,
              });
            }
          }
        }
      }
      return list;
    }

    const data = summarySports.value.data?.[selectedSport];
    const list: FlatItem[] = [];

    if (data) {
      const regions = Object.keys(data).filter((r) => r !== "Esoccer");
      for (const region of regions) {
        const leagues = Object.keys(data[region] ?? {});
        for (const league of leagues) {
          const events = Object.values(data[region]?.[league] ?? {});
          for (const e of events) {
            list.push({
              id: e.id,
              region: region as string,
              league: league as string,
              sport: selectedSport as string,
            });
          }
        }
      }
    }
    return list;
  }, [selectedSport, summarySports.value.data, popularMatchesState.value]);

  const groupedLimited = useMemo(
    () => fromFlat(flatList.slice(0, loadedCount[selectedSport] ?? 0)),
    [flatList, loadedCount, selectedSport],
  );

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

  useEffect(() => {
    if (Object.keys(popularMatchesState.value).length > 0) return;
    (async () => {
      try {
        const res = await apiGetFeaturedMatches();
        popularMatchesState.value = (res ?? {}) as Record<
          string,
          Record<string, Record<string, number[]>>
        >;
        // popularMatchesState.value = { ...popularMatchesState.value };
      } catch (e) {
        console.error("Error fetching featured/popular matches:", e);
      }
    })();
  }, []);

  // Initial load: fetch first 10 events for Popular or selected sport.
  // Do not depend on summarySports.value.data or flatList so polling does not re-run this.
  useEffect(() => {
    if (
      !loadedSidebarState.value ||
      !summarySports.value.data
      // loadedSports.has(selectedSport)
    )
      return;
    if (!popularMatchesState.value && selectedSport === "Popular") return;

    if (selectedSport !== "Popular" && !summarySports.value.data[selectedSport])
      return;

    const list = flatList;
    const firstBatch = list.slice(0, 10);
    if (firstBatch.length === 0) {
      setLoadingMatches(false);
      setLoading(false);
      setLoadedCount({ [selectedSport]: 0 });
      return;
    }

    setLoadedCount({ [selectedSport]: 0 });
    // setLoading(true);
    setLoadingMatches(true);

    const eventsTemp: Record<
      number,
      { region: string; league: string; sport: string }
    > = Object.fromEntries(
      firstBatch.map(({ id, region, league, sport }) => [
        id,
        { region, league, sport },
      ]),
    );
    let cancelled = false;

    (async () => {
      try {
        const res = await apiGetMatches(firstBatch.map((x) => x.id));
        if (cancelled) return;
        const participantNames: Record<string, string[]> = {};
        for (const event of res ?? []) {
          const meta = eventsTemp[event.id];
          if (meta) {
            storeEvent({
              ...event,
              sport: meta.sport,
              region: meta.region,
              league: meta.league,
            });
            (event.participants ?? []).forEach((p) => {
              if (p?.name) {
                if (!participantNames[meta.sport]) {
                  participantNames[eventsTemp[event.id].sport] = [];
                }
                participantNames[eventsTemp[event.id].sport].push(p.name);
              }
            });
          }
        }
        setLoadedCount({ [selectedSport]: 10 });
        loadedPrematchState.value = true;
        loadedAllMatches.value = true;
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
      } catch (err) {
        console.error("Error fetching prematch matches:", err);
      } finally {
        if (!cancelled) {
          setLoadingMatches(false);
          setLoading(false);
          setLoadedSports((prev) => prev.add(selectedSport));
          loadedMatchesState.value = true;
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedSport, loadedSidebarState.value, popularMatchesState.value]);

  const handleShowMore = useCallback(() => {
    (async () => {
      const current = loadedCount[selectedSport] ?? 0;
      if (loadingMore || current >= flatList.length) return;
      const nextBatch = flatList.slice(current, current + 10);
      if (nextBatch.length === 0) return;

      const eventsTemp: Record<
        number,
        { region: string; league: string; sport: string }
      > = Object.fromEntries(
        nextBatch.map(({ id, region, league, sport }) => [
          id,
          { region, league, sport },
        ]),
      );

      setLoadingMore(true);
      const res = await apiGetMatches(nextBatch.map((x) => x.id));
      setLoadingMore(false);

      try {
        if (!res) return;
        const participantNamesBySport: Record<string, string[]> = {};
        for (const event of res ?? []) {
          const meta = eventsTemp[event.id];
          storeEvent({ ...event, ...meta });
          const sport = meta?.sport ?? "";
          if (!sport) continue;
          (event.participants ?? []).forEach((p) => {
            if (!p?.name) return;
            if (!participantNamesBySport[sport]) {
              participantNamesBySport[sport] = [];
            }
            participantNamesBySport[sport].push(p.name);
          });
        }
        const allParticipantNames: string[] = [];
        for (const names of Object.values(participantNamesBySport)) {
          allParticipantNames.push(...names);
        }
        for (const sport of Object.keys(participantNamesBySport)) {
          const names = participantNamesBySport[sport] ?? [];
          if (names.length > 0) {
            void getTeamlogosByArray(sport, names as string[]);
          }
        }
        setLoadedCount((prev) => ({
          ...prev,
          [selectedSport]: prev[selectedSport] + nextBatch.length,
        }));
      } catch (err) {
        console.error("Error fetching more prematch matches:", err);
      } finally {
        setLoadingMore(false);
      }
    })();
  }, [loadingMore, loadedCount, flatList, selectedSport]);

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
          loading={loading}
          isLive={true}
          showPopular={true}
        />
      </div>
      {loadingMatches && (loadedCount[selectedSport] ?? 0) === 0 ? (
        <LiveMatchesPanelLoader showMarketTabs={false} />
      ) : (
        <>
          {/* {
            <div className="flex w-full rounded-[4px] px-2 gap-[2px] items-center mb-[10px]">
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
          } */}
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
                      const existEvents = Object.keys(storeState.value).filter(
                        (id) => eventIds.includes(parseInt(id)),
                      );
                      if (existEvents.length === 0) return null;
                      return (
                        <>
                          {groupedLimited[region][league].map((event) => {
                            if (!storeState.value[event.id]) return null;
                            return (
                              <div
                                // key={event.id}
                                className="flex rounded-[8px] mt-1 overflow-hidden border border-white/10"
                                style={{
                                  order:
                                    popularMatchesState.value?.[
                                      selectedSport
                                    ]?.[region]?.[league]?.indexOf(event.id) ??
                                    999,
                                }}
                              >
                                {(() => {})()}
                                <Match
                                  key={`${event.id}-${region}-${league}`}
                                  eventId={event.id}
                                  theme="dark"
                                  marketSlug={selectedMarketSlug}
                                  // isLive={true}
                                  allowAutoSelect={true}
                                />
                              </div>
                            );
                          })}
                        </>
                      );
                    }),
                  )
                  .flat()
              )}
              {loadingMore && (
                <div
                  className="flex flex-col gap-[2px] py-[2px] mt-1"
                  style={{ order: 999 }}
                >
                  <UpcomingMatchSkeleton />
                  <UpcomingMatchSkeleton />
                  <UpcomingMatchSkeleton />
                </div>
              )}
            </>
          </div>
          {(loadedCount[selectedSport] ?? 0) > 0 &&
            (loadedCount[selectedSport] ?? 0) < flatList.length && (
              <button
                className="text-[12px] md:mx-[5px] md:py-2 text-[var(--text-secondary-color-dark)] rounded-full cursor-pointer bg-[var(--sub-element-secondary-dark)] px-2 py-1 disabled:opacity-50"
                type="button"
                onClick={() => handleShowMore()}
                disabled={loadingMore}
              >
                Show More
              </button>
            )}
        </>
      )}
    </div>
  );
};
