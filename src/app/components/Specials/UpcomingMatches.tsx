import { FunctionComponent } from "preact";
import { useCallback, useEffect, useMemo, useState } from "preact/hooks";

import { isMobile } from "@/state/isMobile";
import { useTranslate } from "@/shared/i18n/i18n";
import { apiGetUpcomingMatches } from "@/api/special-matches/apiGetUpcomingMatches";
import { tGetUpcomingMatchesResponse } from "@/api/special-matches/apiGetUpcomingMatches";
import { apiGetMatches, responseEvent } from "@/api/apiGetMatches";
import { loadedSidebarState } from "@/state/loadedSidebarState";
import { Select, SelectItem } from "../Select";
import { SportsList } from "../SportsList";
import { UpcomingMatchesLoader, UpcomingMatchSkeleton } from "../Loading";
import { UpcomingMatchComponent } from "./components/UpcomingMatchComponent";
import { convertAndStoreEvent } from "@/helpers/convertAndStoreEvent";
import { tEvent, tParticipant, tMarket, tOdd } from "@/types/tEvent";
import { storeState } from "@/state/storeState";
import { getTeamlogosByArray } from "@/helpers/getTeamlogos";
import { getTranslate } from "@/helpers/getTranslate";
import { getAppConfig } from "@/shared/config/appConfig";
import { storeEvent } from "@/helpers/storeEvent";
import { MarketNavigation } from "../marketNavigation";

export const UpcomingMatches: FunctionComponent = () => {
  const [marketSelectOptions, setMarketSelectOptions] = useState<string[]>([
    "Winner",
    "Total",
    "Handicap",
  ]);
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
  const [data, setData] = useState<Record<string, Set<number>>>();
  const [upcomingSummaryCount, setUpcomingSummaryCount] = useState<
    { count: number; name: string; slug: string }[]
  >([]);
  const [selectedSport, setSelectedSport] = useState<string>("Soccer");
  const [showLoadMore, setShowLoadMore] = useState<Record<string, boolean>>({});
  const [loadedCount, setLoadedCount] = useState<Record<string, number>>({});
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  console.log("marketSelectOptions", marketSelectOptions);
  console.log("selectedMarket", selectedMarket);

  const handleResponse = (res: tGetUpcomingMatchesResponse) => {
    const participantNames: Record<string, string[]> = {};
    const dataTemp: Record<string, Set<number>> = data ?? {};

    for (const [
      id,
      sport,
      region,
      league,
      participants,
      outright,
      sportRadarId,
      markets,
      status,
      startDate,
    ] of res.map ?? []) {
      // store event id by sport
      dataTemp[sport ?? ""] ??= new Set();
      dataTemp[sport ?? ""].add(id ?? 0);

      // store participants by sport
      const participantsTemp: tParticipant[] = [];
      for (const [name, home] of participants ?? []) {
        participantsTemp.push({ name, home });
      }

      // store markets by sport
      const marketsTemp: tMarket[] = [];
      for (const [
        marketId,
        name,
        odds,
        status,
        sort,
        column,
        groups,
      ] of markets ?? []) {
        const oddsTemp: tOdd[] = [];
        for (const [
          oddId,
          value,
          impliedOdd,
          mv,
          column,
          status,
          name,
          sort,
        ] of odds ?? []) {
          oddsTemp.push({
            id: oddId ?? "",
            value: value ?? 0,
            status: status ?? "",
            mv: mv ?? 0,
            impliedOdd: impliedOdd ?? null,
            name: name ?? "",
            column: column ?? 0,
            sort: sort ?? 0,
          });
        }
        marketsTemp.push({
          id: marketId ?? "",
          name: name ?? "",
          status: status ?? "",
          sort: sort ?? 0,
          column: column ?? 0,
          groups: groups ?? [],
          odds: oddsTemp ?? [],
        });
      }
      storeEvent({
        id: id ?? 0,
        sport: sport ?? "",
        region: region ?? "",
        league: league ?? "",
        participants: participantsTemp ?? [],
        outright: outright ?? false,
        sportRadarId: sportRadarId ?? 0,
        markets: marketsTemp ?? [],
        status: status ?? "",
        startDate: startDate ?? 0,
      });
      (participantsTemp ?? []).forEach((p) => {
        if (p?.name) {
          if (!participantNames[sport]) {
            participantNames[sport] = [];
          }
          participantNames[sport].push(p.name);
        }
      });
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
    setData({ ...data, ...dataTemp });
    setMarketSelectOptions(res?.marketsMeta ?? []);
    setSelectedMarket(res?.marketsMeta?.[0] ?? "");
    setShowLoadMore({
      ...showLoadMore,
      [selectedSport]: res?.map?.length >= 10,
    });
    const tempSummaryCount: { count: number; name: string; slug: string }[] =
      [];
    const tempLoadedCount: Record<string, number> = {};
    for (const sport of Object.keys(dataTemp)) {
      tempSummaryCount.push({
        count: dataTemp[sport].size,
        name: sport,
        slug: sport,
      });
      tempLoadedCount[sport] = dataTemp[sport].size;
    }
    setLoadedCount(tempLoadedCount);
    setUpcomingSummaryCount(tempSummaryCount);
  };

  const handleTimeFilterClick = (option: number) => {
    setSelectedTimeFilter(option);
  };

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setLoadingMatches(true);
        if (!loadedSidebarState.value) return;
        const res = await apiGetUpcomingMatches(
          {
            from: new Date().getTime(),
            to: new Date().getTime() + 1000 * 60 * 60 * 24,
            limit: 20,
          },
          // {
          //   includeMarket: 1,
          // },
        );
        console.log("----upcoming matches", res.map);

        handleResponse(res);
      } catch (error) {
        console.error("Error fetching upcoming matches:", error);
      } finally {
        setLoading(false);
        setLoadingMatches(false);
      }
    })();
  }, [loadedSidebarState.value]);

  // useEffect(() => {
  //   if (!data) return;
  //   setUpcomingSummaryCount(
  //     Object.keys(data).map((sport) => ({
  //       count: data[sport].length,
  //       name: sport,
  //       slug: sport,
  //     })),
  //   );
  // }, [data]);

  const loadMore = useCallback(() => {
    if (loadingMore) return;
    const now = Date.now();
    const filterTo = now + selectedTimeFilter * 60 * 60 * 1000;
    setLoadingMore(true);
    apiGetUpcomingMatches({
      from: now,
      to: filterTo,
      sport: selectedSport,
      limit: 10,
      offset: Math.ceil(loadedCount[selectedSport] / 10) + 1,
    })
      .then((res) => {
        handleResponse(res);
      })
      .catch((err) =>
        console.error("Error fetching more upcoming matches:", err),
      )
      .finally(() => setLoadingMore(false));
  }, [loadingMore, selectedSport, selectedTimeFilter, loadedCount]);

  return (
    <div
      className={`flex flex-col text-[var(--text-basic-color)] w-full ${isMobile ? "" : "p-2"} pb-5 min-h-0`}
    >
      <div className="flex flex-col w-full gap-[10px]">
        <div className="flex w-full items-center gap-2 p-3 rounded-[4px]">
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
                key={`upcoming-${option.value}`}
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
            loading={loadingMatches}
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
            <MarketNavigation
              options={marketSelectOptions}
              selectedValue={selectedMarket}
              onSelect={setSelectedMarket}
            />
            <div className="w-full rounded-lg overflow-hidden flex-1 min-h-0">
              {data?.[selectedSport]?.size === 0 && !loadingMatches ? (
                <div className="px-2 py-2 text-[var(--text-secondary-color)]">
                  {tCommon("noDataAvailable")}
                </div>
              ) : (
                Array.from(data?.[selectedSport] ?? []).map((item) => (
                  <div key={`upcoming-${item}`} className="flex w-full">
                    <UpcomingMatchComponent
                      eventId={item}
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
              {showLoadMore[selectedSport ?? ""] && (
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
