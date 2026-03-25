import { FunctionComponent } from "preact";
import { useCallback, useEffect, useMemo, useState } from "preact/hooks";
import { Select, SelectItem } from "@/app/components/Select";
import { SportsList } from "@/app/components/SportsList";
import { UpcomingMatchComponent } from "@/app/components/Specials/components/UpcomingMatchComponent";
import {
  UpcomingMatchesLoader,
  UpcomingMatchSkeleton,
} from "@/app/components/Loading";
import { isMobile } from "@/state/isMobile";
import { useTranslate } from "@/shared/i18n/i18n";
import { apiGetUpcomingMatches } from "@/api/special-matches/apiGetUpcomingMatches";
import { storeEvent } from "@/helpers/storeEvent";
import { tSportResponse } from "@/api/sidebar/apiGetPrematchSidebar";
import { apiGetMatches } from "@/api/apiGetMatches";
import { getTranslate } from "@/helpers/getTranslate";
import { getTeamlogosByArray } from "@/helpers/getTeamlogos";
import { getAppConfig } from "@/shared/config/appConfig";
import { loadedSidebarState } from "@/state/loadedSidebarState";

const marketSelectOptions = ["winner", "total", "handicap"];
const marketLabels = {
  winner: ["W1", "X", "W2"],
  total: ["OVER", "UNDER"],
  handicap: ["HOME", "AWAY"],
};

export const UpcomingMatches: FunctionComponent = () => {
  const { t } = useTranslate("liveCalendar");
  const { t: tCommon } = useTranslate("common");

  const timeFilterOptions: Record<
    number,
    { id: number; name: string; value: number }
  > = {
    1: { id: 1, name: "3 hours", value: 3 },
    2: { id: 2, name: "12 hours", value: 12 },
    3: { id: 3, name: "24 hours", value: 24 },
  };
  const [selectedTimeFilter, setSelectedTimeFilter] = useState<number>(
    timeFilterOptions[1].value,
  );
  const [selectedMarket, setSelectedMarket] = useState<string>("winner");
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMatches, setLoadingMatches] = useState<boolean>(false);
  const [data, setData] = useState<tSportResponse>({} as tSportResponse);
  const [upcomingSummaryCount, setUpcomingSummaryCount] = useState<
    { count: number; name: string; slug: string }[]
  >([]);
  const [selectedSport, setSelectedSport] = useState<string>("Soccer");
  const [loadedSports, setLoadedSports] = useState<string[]>([]);
  const [loadingSumary, setLoadingSummary] = useState<boolean>(false);
  const [loadedCount, setLoadedCount] = useState<number>(0);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  type FlatItem = { eventId: number; region: string; league: string };

  const flatListByTime = useMemo((): FlatItem[] => {
    if (!selectedSport || !data[selectedSport]) return [];
    const now = Date.now();
    const filterTo = now + selectedTimeFilter * 60 * 60 * 1000;

    // console.log(
    //   "2222222UpcomingDebug",
    //   now,
    //   filterTo,
    //   selectedTimeFilter,
    //   selectedSport,
    //   data[selectedSport],
    // );
    const result: FlatItem[] = [];
    const sport = data[selectedSport];

    for (const region of Object.keys(sport)) {
      for (const league of Object.keys(sport[region] ?? {})) {
        const leagueData = (sport[region] ?? {})[league] ?? {};
        const leagueObj = leagueData as Record<
          string,
          { id?: number; startDate?: number }
        >;
        // console.log("333333leagueObj", leagueObj);
        for (const eventIdStr of Object.keys(leagueObj)) {
          const match = leagueObj[eventIdStr];
          // console.log("444444match", match);
          const startDate = match?.startDate;
          if (startDate != null && startDate >= now && startDate <= filterTo) {
            result.push({
              eventId: parseInt(eventIdStr),
              region,
              league,
            });
          }
        }
      }
    }
    // console.log("555555result", result);
    return result;
  }, [selectedTimeFilter, selectedSport, data]);

  const visibleList = useMemo(
    () => flatListByTime.slice(0, loadedCount),
    [flatListByTime, loadedCount],
  );

  const handleTimeFilterClick = (option: number) => {
    setSelectedTimeFilter(option);
  };

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setLoadingMatches(true);
        setLoadingSummary(true);
        if (!loadedSidebarState.value) return;
        const res = await apiGetUpcomingMatches(
          {
            from: new Date().getTime(),
            to: new Date().getTime() + 1000 * 60 * 60 * 24,
          },
          {
            includeMarket: 1,
          },
        );
        setData(res);
        setUpcomingSummaryCount(
          Object.keys(res).map((s) => ({
            count: Object.values(res?.[s]).reduce(
              (acc, r) =>
                acc +
                Object.values(r).reduce(
                  (acc, l) => acc + Object.keys(l).length,
                  0,
                ),
              0,
            ),
            name: s,
            slug: s,
          })),
        );
      } catch (error) {
        console.error("Error fetching upcoming matches:", error);
      } finally {
        setLoading(false);
        // setLoadingMatches(false);
        setLoadingSummary(false);
      }
    })();
  }, [loadedSidebarState.value]);

  // Initial load: fetch first 10 only (infinite scroll loads more on scroll)
  useEffect(() => {
    if (loadingSumary || !selectedSport || !data[selectedSport]) {
      return;
    }
    const list = flatListByTime;
    const firstBatch = list.slice(0, 10);
    if (firstBatch.length === 0) {
      setLoadedCount(0);
      setLoadingMatches(false);
      return;
    }

    setLoadedCount(0);
    setLoadingMatches(true);
    const eventsTemp = Object.fromEntries(
      firstBatch.map((x) => [
        x.eventId,
        { region: x.region, league: x.league },
      ]),
    );
    let cancelled = false;

    (async () => {
      try {
        const res = await apiGetMatches(firstBatch.map((x) => x.eventId));
        if (cancelled) return;
        const participantNames: Record<string, string[]> = {};
        for (const element of res ?? []) {
          const meta = eventsTemp[element.id];
          if (meta) {
            storeEvent({
              ...element,
              sport: selectedSport,
              region: meta.region,
              league: meta.league,
            });
            (element.participants ?? []).forEach((p) => {
              if (p?.name) {
                if (!participantNames[selectedSport]) {
                  participantNames[selectedSport] = [];
                }
                participantNames[selectedSport].push(p.name);
              }
            });
          }
        }
        setLoadedCount(10);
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
      } catch (error) {
        console.error("Error fetching upcoming matches:", error);
      } finally {
        if (!cancelled) {
          setLoadingMatches(false);
          setLoadedSports((prev) =>
            prev.includes(selectedSport) ? prev : [...prev, selectedSport],
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedSport, selectedTimeFilter, loadingSumary]);

  const loadMore = useCallback(() => {
    if (loadingMore || loadedCount >= flatListByTime.length) return;
    const nextBatch = flatListByTime.slice(loadedCount, loadedCount + 10);
    if (nextBatch.length === 0) return;

    const eventsTemp = Object.fromEntries(
      nextBatch.map((x) => [x.eventId, { region: x.region, league: x.league }]),
    );
    setLoadingMore(true);
    apiGetMatches(nextBatch.map((x) => x.eventId))
      .then((res) => {
        const participantNames: Record<string, string[]> = {};
        for (const element of res ?? []) {
          const meta = eventsTemp[element.id];
          if (meta) {
            storeEvent({
              ...element,
              sport: selectedSport,
              region: meta.region,
              league: meta.league,
            });
            (element.participants ?? []).forEach((p) => {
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
      .catch((err) =>
        console.error("Error fetching more upcoming matches:", err),
      )
      .finally(() => setLoadingMore(false));
  }, [loadingMore, loadedCount, flatListByTime, selectedSport]);

  return (
    <div
      className={`flex flex-col text-[var(--text-basic-color)] w-full ${isMobile ? "" : "p-2"} pb-5 min-h-0`}
    >
      <div className="flex flex-col w-full gap-[10px]">
        <div className="flex w-full items-center gap-2 p-3 rounded-[4px]">
          {/* {Object.values(timeFilterOptions).map((option) => (
            <button
              onClick={() => handleTimeFilterClick(option.id)}
              className={`h-[28px] px-2 text-[13px] rounded-[4px] border border-white/60 focus:outline-none ${
                selectedTimeFilter === option.id ? "bg-white text-black" : ""
              } ${!isMobile.value ? "hover:bg-white/20" : ""}`}
            >
              {option.name}
            </button>
          ))} */}
          <Select
            value={selectedTimeFilter}
            onSelect={(key: any) => {
              handleTimeFilterClick(key);
            }}
            className="text-[var(--text-basic-color)]"
            notInvert
            classNames={{
              panel:
                "rounded-[8px] min-w-[200px] text-[var(--text-basic-color)] border border-[var(--primary-border-color)] overflow-y-auto gap-[2px] bg-[var(--background-element)] shadow-xl shadow-[4px_4px_8px_rgba(0,0,0,0.1)]",
              item: "text-[12px] py-1 bg-transparent ",
              trigger: `bg-[var(--sub-element-secondary)] border border-[var(--border-color)] h-[28px] text-[12px] rounded-[8px] pr-1 gap-2 py-[2px]`,
            }}
          >
            <SelectItem
              value={0}
              disabled
              className="text-[11px] bg-transparent cursor-default hover:bg-[var(--sub-element-color)]"
            >
              Show matches in:
            </SelectItem>
            {Object.values(timeFilterOptions).map((option) => (
              <SelectItem
                key={option.value}
                value={option.value}
                className="hover:bg-black/15"
              >
                {option.name}
              </SelectItem>
            ))}
          </Select>
        </div>
        <div className="flex w-full pb-[10px]">
          <SportsList
            sportsData={upcomingSummaryCount}
            selectedSport={
              selectedSport || upcomingSummaryCount[0]?.slug || "soccer"
            }
            onSelectSport={setSelectedSport}
            loading={loading}
          />
        </div>
      </div>
      {loadingMatches ? (
        <UpcomingMatchesLoader matchesCount={4} />
      ) : (
        <div
          className={`flex flex-col w-full gap-1 ${isMobile.value ? "" : "overflow-y-auto"}`}
        >
          <div
            className="flex flex-col gap-[2px] w-full h-full scrollbar-none"
            style={{ height: "-webkit-fill-available" }}
          >
            <div className="flex w-full rounded-[4px] h-[36px] bg-[var(--sub-element-color)] gap-[2px] pl-3 pr-[6px] items-center">
              <div className="font-bold text-[11px] w-[60px]">
                {t("Matches")}
              </div>
              <div className="flex flex-1">
                <Select
                  value={selectedMarket}
                  onSelect={(key: any) => {
                    setSelectedMarket(key);
                  }}
                  notInvert
                  classNames={{
                    panel:
                      "rounded-[8px] min-w-[200px] border border-[var(--primary-border-color)] overflow-y-auto gap-[2px] bg-[var(--sub-element-secondary)] shadow-xl shadow-[4px_4px_8px_rgba(0,0,0,0.1)]",
                    item: "text-[12px] py-1 bg-transparent text-[var(--text-basic-color)] hover:bg-[var(--highlight-background)]",
                    trigger:
                      "bg-[var(--sub-element-color)] hover:bg-[var(--highlight-background)] border border-[var(--primary-border-color)] h-[28px] text-[12px] rounded-[8px] pr-1 gap-2 py-[2px]",
                  }}
                >
                  {marketSelectOptions.map((market) => (
                    <SelectItem
                      key={market}
                      value={market}
                      className="hover:bg-black/15"
                    >
                      {market}
                    </SelectItem>
                  ))}
                </Select>
              </div>
              <div
                className={`flex ${
                  isMobile.value ? "w-full" : "flex-1"
                } rounded-r-[4px] overflow-hidden h-full gap-[2px] items-center justify-end`}
              >
                <div
                  className={`flex py-1 ${isMobile.value ? "w-full" : "w-full"} h-full gap-2`}
                >
                  {marketLabels[
                    selectedMarket as keyof typeof marketLabels
                  ].map((label: string) => (
                    <div
                      key={label}
                      className="flex text-[11px] w-full h-full rounded-lg border-[1px] border-[var(--border-color)] bg-[var(--sub-element-secondary)] items-center justify-center"
                    >
                      {label}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="w-full rounded-lg overflow-hidden flex-1 min-h-0">
              {visibleList.length === 0 && !loadingMatches ? (
                <div className="px-2 py-2 text-[var(--text-secondary-color)]">
                  {tCommon("noDataAvailable")}
                </div>
              ) : (
                visibleList.map((item) => (
                  <div
                    key={`${item.eventId}-upcoming-match`}
                    className="flex w-full"
                    // style={{ height: "-webkit-fill-available" }}
                  >
                    <UpcomingMatchComponent
                      eventId={item.eventId}
                      selectedMarket={selectedMarket}
                    />
                  </div>
                ))
              )}
              {loadingMore && (
                <div className="flex flex-col gap-[2px] py-[2px]">
                  <UpcomingMatchSkeleton />
                  <UpcomingMatchSkeleton />
                  <UpcomingMatchSkeleton />
                </div>
              )}
              {visibleList.length > 0 &&
                loadedCount < flatListByTime.length && (
                  <button
                    className="text-[14px] mt-2 w-full text-[var(--text-secondary-color)] rounded-full cursor-pointer bg-[var(--sub-element-secondary)] px-2 py-2 disabled:opacity-50"
                    onClick={loadMore}
                    disabled={loadingMore}
                  >
                    Show More
                  </button>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
