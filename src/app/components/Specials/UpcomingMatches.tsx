import { FunctionComponent } from "preact";
import { useCallback, useEffect, useMemo, useState } from "preact/hooks";
import { Select, SelectItem } from "@/app/components/Select";
import { SportsList } from "@/app/components/SportsList";
import { UpcomingMatchComponent } from "@/app/components/Specials/components/UpcomingMatchComponent";
import { UpcomingMatchesLoader } from "@/app/components/Loading";
import { isMobile } from "@/state/isMobile";
import { useTranslate } from "@/shared/i18n/i18n";
import { apiGetUpcomingMatches } from "@/api/special-matches/apiGetUpcomingMatches";
import { storeEvent } from "@/helpers/storeEvent";
import { tSportResponse } from "@/api/sidebar/apiGetPrematchSidebar";
import { apiGetMatches } from "@/api/apiGetMatches";
import { set } from "date-fns";

const marketSelectOptions = ["winner", "total", "handicap"];
const marketLabels = {
  winner: ["W1", "X", "W2"],
  total: ["OVER", "UNDER"],
  handicap: ["HOME", "AWAY"],
};

export const UpcomingMatches: FunctionComponent = () => {
  const { t } = useTranslate("liveCalendar");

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

  const filteredMatchesByTime = useMemo(() => {
    if (!selectedSport || !data[selectedSport]) return [];

    const now = Date.now();
    const filterTo = now + selectedTimeFilter * 60 * 60 * 1000;

    const result: any[] = [];
    const sport = data[selectedSport];

    for (const region of Object.values(sport)) {
      for (const league of Object.values(region)) {
        for (const match of Object.values(league)) {
          if (match.startDate >= now && match.startDate <= filterTo) {
            result.push(match.id);
          }
        }
      }
    }
    return result;
  }, [selectedTimeFilter, selectedSport, data]);

  const handleTimeFilterClick = (option: number) => {
    setSelectedTimeFilter(option);
  };

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setLoadingMatches(true);
        setLoadingSummary(true);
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
  }, []);

  useEffect(() => {
    if (loadingSumary) {
      setLoadingMatches(false);
      return;
    }
    (async () => {
      if (
        selectedSport &&
        data[selectedSport] &&
        !loadedSports.includes(selectedSport)
      ) {
        const promises = Object.keys(data[selectedSport]).map(async (r) => {
          const eventsTemp: Record<number, { l: string }> = {};
          const eventIds = Object.keys(data[selectedSport][r]).flatMap((l) =>
            Object.keys(data[selectedSport][r][l]).map((m) => {
              eventsTemp[parseInt(m)] = {
                l: l,
              };
              return parseInt(m);
            }),
          );
          if (eventIds.length === 0) return null;
          const res = await apiGetMatches(eventIds);
          res.forEach((element) => {
            storeEvent({
              ...element,
              sport: selectedSport,
              region: r,
              league: eventsTemp[element.id]?.l ?? "",
            });
          });
        });
        try {
          setLoadingMatches(true);
          await Promise.all(promises);
        } catch (error) {
          console.error("Error fetching matches:", error);
          setLoadingMatches(false);
        } finally {
          setLoadingMatches(false);
          setLoadedSports([...loadedSports, selectedSport]);
        }
        // const results = await Promise.all(pro);
      }
    })();
  }, [selectedSport, upcomingSummaryCount, loadingSumary]);

  return (
    <div
      className={`flex flex-col text-[var(--text-basic-color-dark)] w-full ${isMobile ? "" : "p-2"} min-h-0`}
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
            className="text-[var(--text-basic-color-dark)]"
            notInvert
            classNames={{
              panel:
                "rounded-[8px] min-w-[200px] text-[var(--text-basic-color-dark)] border border-[var(--primary-border-color)] overflow-y-auto gap-[2px] bg-[var(--background-element-dark)] shadow-xl shadow-[4px_4px_8px_rgba(0,0,0,0.1)]",
              item: "text-[12px] py-1 bg-transparent ",
              trigger: `bg-[var(--sub-element-secondary-dark)] border border-[var(--border-color-dark)] h-[28px] text-[12px] rounded-[8px] pr-1 gap-2 py-[2px]`,
            }}
          >
            <SelectItem
              value={0}
              disabled
              className="text-[11px] bg-transparent cursor-default hover:bg-[var(--background-element)]"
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
            theme="dark"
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
            <div className="flex w-full rounded-[4px] h-[36px] bg-[var(--background-element)] gap-[2px] pl-3 pr-[6px] items-center">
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
                      "rounded-[8px] min-w-[200px] border border-[var(--primary-border-color)] overflow-y-auto gap-[2px] bg-[var(--sub-element-secondary-dark)] shadow-xl shadow-[4px_4px_8px_rgba(0,0,0,0.1)]",
                    item: "text-[12px] py-1 bg-transparent hover:bg-[var(--highlight-background)]",
                    trigger:
                      "bg-[var(--background-element-dark)] border border-[var(--primary-border-color)] h-[28px] text-[12px] rounded-[8px] pr-1 gap-2 py-[2px]",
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
                  className={`flex py-1 ${isMobile.value ? "w-full" : "w-full"} h-full gap-[1px]`}
                >
                  {marketLabels[
                    selectedMarket as keyof typeof marketLabels
                  ].map((label: string) => (
                    <div
                      key={label}
                      className="flex text-[11px] w-full h-full rounded-lg border-[1px] border-[var(--border-color-dark)] bg-[var(--sub-element-secondary-dark)] items-center justify-center"
                    >
                      {label}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="w-full rounded-lg overflow-hidden">
              {filteredMatchesByTime?.map((match) => {
                // const selectedMarketId =
                //   match.markets[selectedMarket].marketId;
                return (
                  <div
                    className="flex w-full h-full"
                    style={{ height: "-webkit-fill-available" }}
                  >
                    <UpcomingMatchComponent
                      key={match}
                      eventId={match}
                      // event={{
                      //   eventId: match.eventId,
                      //   sportSlug: selectedSportData?.sportSlug,
                      //   sportName: selectedSportData?.sport.name,
                      //   regionSlug: region.regionSlug,
                      //   regionName: region.region?.name,
                      //   leagueSlug: league.leagueSlug,
                      //   leagueName: league.league?.name,
                      //   marketCount: match.marketTotalCount,
                      //   participants: match.participants,
                      //   startDateTimestamp: match.startDate,
                      //   status: match.status,
                      //   markets: match.markets,
                      // }}
                      selectedMarket={selectedMarket}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
