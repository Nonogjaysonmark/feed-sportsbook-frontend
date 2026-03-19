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
import { loadedMatchesState } from "@/state/loadedMatchesState";
import { loadedPrematchState } from "@/state/loadedPrematch";
import { getTranslate } from "@/helpers/getTranslate";
import { getAppConfig } from "@/shared/config/appConfig";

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
  const [loadedAll, setLoadedAll] = useState<boolean>(false);
  const [showMore, setShowMore] = useState<boolean>(false);
  const matchLimit = showMore ? undefined : 15;

  type Grouped = Record<string, Record<string, { id: number }[]>>;

  const toFlat = (g: Grouped) => {
    const flat: { event: { id: number }; region: string; league: string }[] =
      [];
    for (const region of Object.keys(g)) {
      for (const league of Object.keys(g[region] ?? {})) {
        for (const event of g[region][league] ?? []) {
          flat.push({ event, region, league });
        }
      }
    }
    return flat;
  };
  const fromFlat = (
    flat: { event: { id: number }; region: string; league: string }[],
  ) => {
    const out: Grouped = {};
    for (const { event, region, league } of flat) {
      if (!out[region]) out[region] = {};
      if (!out[region][league]) out[region][league] = [];
      out[region][league].push(event);
    }
    return out;
  };

  const groupedLimited = useMemo((): Grouped => {
    if (selectedSport === "Popular") {
      const grouped: Grouped = {};
      const state = popularMatchesState.value;
      for (const sport of Object.keys(state)) {
        for (const region of Object.keys(state[sport] ?? {})) {
          for (const league of Object.keys(state[sport][region] ?? {})) {
            const ids = state[sport][region][league] ?? [];
            const regionKey = `${sport} - ${region}`;
            if (!grouped[regionKey]) grouped[regionKey] = {};
            if (!grouped[regionKey][league]) grouped[regionKey][league] = [];
            for (const id of ids) grouped[regionKey][league].push({ id });
          }
        }
      }
      const popularFlat = toFlat(grouped);
      const limited =
        matchLimit != null ? popularFlat.slice(0, matchLimit) : popularFlat;
      return fromFlat(limited);
    }

    const data = summarySports.value.data?.[selectedSport];
    const popularState = popularMatchesState.value?.[selectedSport];
    const popularIds = new Set<number>();
    const popular: Grouped = {};
    if (popularState) {
      for (const region of Object.keys(popularState)) {
        for (const league of Object.keys(popularState[region] ?? {})) {
          const ids = popularState[region][league] ?? [];
          for (const id of ids) popularIds.add(id);
          if (ids.length > 0) {
            if (!popular[region]) popular[region] = {};
            popular[region][league] = ids.map((id) => ({ id }));
          }
        }
      }
    }

    const others: Grouped = {};
    if (data) {
      const regions = Object.keys(data).filter((r) => r !== "Esoccer");
      for (const region of regions) {
        const leagues = Object.keys(data[region] ?? {});
        for (const league of leagues) {
          const events = Object.values(data[region]?.[league] ?? {});
          const nonPopular = events.filter((e) => !popularIds.has(e.id));
          if (nonPopular.length > 0) {
            if (!others[region]) others[region] = {};
            others[region][league] = nonPopular.map((e) => ({ id: e.id }));
          }
        }
      }
    }

    const popularFirst = toFlat(popular).concat(toFlat(others));
    const limited =
      matchLimit != null ? popularFirst.slice(0, matchLimit) : popularFirst;
    return fromFlat(limited);
  }, [
    selectedSport,
    matchLimit,
    summarySports.value.data,
    popularMatchesState.value,
  ]);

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
        popularMatchesState.value = { ...popularMatchesState.value };
      } catch (e) {
        console.error("Error fetching featured/popular matches:", e);
      }
    })();
  }, []);

  useEffect(() => {
    if (!loadedSidebarState.value || !summarySports.value.data) {
      return;
    }

    const flat: {
      id: number;
      region: string;
      league: string;
      sport: string;
    }[] = [];

    if (selectedSport === "Popular") {
      const state = popularMatchesState.value;
      for (const sport of Object.keys(state)) {
        for (const region of Object.keys(state[sport] ?? {})) {
          for (const league of Object.keys(state[sport][region] ?? {})) {
            const ids = state[sport][region][league] ?? [];
            for (const id of ids) {
              flat.push({
                id: id as number,
                region: region as string,
                league: league as string,
                sport,
              });
            }
          }
        }
      }
    } else {
      const data = summarySports.value.data[selectedSport];
      if (!data) return;

      for (const region of Object.keys(
        popularMatchesState.value?.[selectedSport] ?? {},
      )) {
        for (const league of Object.keys(
          popularMatchesState.value?.[selectedSport]?.[region] ?? {},
        )) {
          for (const id of popularMatchesState.value?.[selectedSport]?.[
            region
          ]?.[league] ?? []) {
            flat.push({
              id: id as number,
              region,
              league,
              sport: selectedSport,
            });
          }
        }
      }
      const regions = Object.keys(data).filter((r) => r !== "Esoccer");
      for (const region of regions) {
        const leagues = Object.keys(data[region] ?? {});
        for (const league of leagues) {
          const events = Object.values(data[region]?.[league] ?? {});
          for (const event of events) {
            flat.push({
              id: event.id as number,
              region,
              league,
              sport: selectedSport,
            });
          }
        }
      }
    }

    const limit = selectedSport === "Popular" ? undefined : 20;
    const toFetch = limit != null ? flat.slice(0, limit) : flat;
    const eventIds = toFetch.map((x) => x.id);
    const eventsTemp: Record<
      number,
      { region: string; league: string; sport: string }
    > = Object.fromEntries(
      toFetch.map(({ id, region, league, sport }) => [
        id,
        { region, league, sport },
      ]),
    );

    if (eventIds.length === 0) return;

    let cancelled = false;

    const CHUNK_SIZE = 20;
    const chunks: number[][] = [];
    for (let i = 0; i < eventIds.length; i += CHUNK_SIZE) {
      chunks.push(eventIds.slice(i, i + CHUNK_SIZE));
    }

    (async () => {
      setLoading(true);
      try {
        const results = await Promise.all(
          chunks.map((ids) => apiGetMatches(ids)),
        );
        setLoading(false);
        if (cancelled) return;
        const participantNames = new Set<string>();
        for (const res of results) {
          if (!res) continue;
          for (const event of res) {
            const meta = eventsTemp[event.id];
            if (meta) {
              storeEvent({
                ...event,
                ...meta,
              });
            }
            (event.participants ?? []).forEach((p) => {
              if (p?.name) participantNames.add(p.name);
            });
          }
        }
        setLoadedAll(true);
        loadedPrematchState.value = true;
        loadedAllMatches.value = true;
        const lang = getAppConfig().lang;
        if (lang !== "en" && participantNames.size > 0) {
          getTranslate([...participantNames]);
        }
      } catch (err) {
        console.error("Error fetching live matches:", err);
      } finally {
        if (!cancelled) {
          setLoadingMatches(false);
          setLoading(false);
          loadedMatchesState.value = true;
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedSport, loadedSidebarState.value, popularMatchesState.value]);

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
          showPopular={true}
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
              {(
                selectedSport === "Popular"
                  ? Object.keys(groupedLimited).length === 0
                  : Object.keys(summarySports.value.data?.[selectedSport] ?? {})
                      .length === 0
              ) ? (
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

                          {/* <div className="overflow-hidden transition-all duration-300 ease-in-out">
                            <div className="flex flex-col w-full h-full gap-[2px] py-[2px]">
                              <div
                                className={`flex flex-col mt-[2px] rounded-[8px] overflow-hidden border-[1px] w-full border-[var(--border-color-dark)] bg-[var(--background-element-dark)]`}
                              > */}
                          {groupedLimited[region][league].map((event) => {
                            if (!storeState.value[event.id]) return null;
                            return (
                              <div
                                className="flex rounded-[8px] mt-1 overflow-hidden border border-white/10"
                                style={{
                                  order:
                                    popularMatchesState.value?.[
                                      selectedSport
                                    ]?.[region]?.[league]?.indexOf(event.id) ??
                                    999,
                                }}
                              >
                                <Match
                                  key={event.id}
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
            </>
          </div>
          <button
            className="text-[12px] md:mx-[5px] md:py-2 text-[var(--text-secondary-color-dark)] rounded-full cursor-pointer bg-[var(--sub-element-secondary-dark)] px-2 py-1"
            onClick={() => {
              setShowMore(!showMore);
            }}
          >
            {showMore ? "Show Less" : "Show More"}
          </button>
        </>
      )}
    </div>
  );
};
