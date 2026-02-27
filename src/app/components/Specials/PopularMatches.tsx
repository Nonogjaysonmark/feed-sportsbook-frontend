import { FunctionComponent } from "preact";
import { useEffect, useState } from "preact/hooks";
import { BASE_ASSET_PUBLIC_URL, getAppConfig } from "@/shared/config/appConfig";
import { MarketInfoType, MarketTypes } from "@/shared/utils/Market";
import { UpcomingMatchComponent } from "@/app/components/Specials/components/UpcomingMatchComponent";
import { UpcomingMatchesLoader } from "@/app/components/Loading";
import { useTranslate } from "@/shared/i18n/i18n";
import {
  apiGetPopularMatches,
  tGetPopularMatchesResponse,
} from "@/api/special-matches/apiGetPopularMatches";
import { SportsList } from "../SportsList";
import { popularMatchesState } from "@/state/eventState";
import { storeEvent } from "@/helpers/storeEvent";
import { tEvent } from "@/types/tEvent";
const marketSelectOptions = ["winner", "total", "handicap"];

export const PopularMatches: FunctionComponent = () => {
  const { t } = useTranslate("liveCalendar");
  const [selectedMarket, setSelectedMarket] = useState<string>("winner");
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<tGetPopularMatchesResponse>([]);
  const [marketIds, setMarketIds] = useState<number[]>([]);
  const [selectedSport, setSelectedSport] = useState<string>();
  const [sportsData, setSportsData] = useState<
    { count: number; name: string; slug: string }[]
  >([]);
  const { baseTheme } = getAppConfig();

  useEffect(() => {
    let marketTemp: number[] = [];
    Object.values(MarketTypes).forEach((markets: MarketInfoType[]) => {
      markets.slice(0, 3).forEach((market: MarketInfoType) => {
        marketTemp.push(market.id);
      });
    });
    setMarketIds(marketTemp);
  }, []);

  const getPopularMatches = async () => {
    try {
      setLoading(true);
      const res = await apiGetPopularMatches();
      setData(res);

      setSportsData(
        res.map((item) => ({
          count: item.regions.reduce(
            (acc, region) =>
              acc +
              region.leagues.reduce(
                (acc, league) => acc + league.matches.length,
                0,
              ),
            0,
          ),
          name: item.translations?.["en"],
          slug: item.sport,
        })),
      );
      res.forEach((sport) => {
        sport.regions.forEach((region) => {
          region.leagues.forEach((league) => {
            league.matches.forEach((match) => {
              // Process each match here
              storeEvent({
                id: match.matchInfo.eventId,
                ...match.matchInfo,
                markets: match.markets,
                live: match.backup?.[0]?.live || {},
              } as unknown as tEvent);
            });
          });
        });
      });
      const newEvents = res.flatMap((sport) =>
        sport.regions.flatMap((region) =>
          region.leagues.flatMap((league) =>
            league.matches.map((match) => ({
              ...match.matchInfo,
              markets: match.markets,
              liveScores: match.backup ? [match.backup[0]] : [],
              // sanitize participants so required numeric fields are not null
              participants:
                match.matchInfo.participants?.map((p) => ({
                  ...p,
                  providerId: (p as any).providerId ?? 0,
                  providerName: (p as any).providerName ?? "",
                  // ensure a boolean 'home' exists (default to true for home participant)
                  home: (p as any).home ?? true,
                })) ?? [],
            })),
          ),
        ),
      );
      // cast to match the expected popularMatchesState type after sanitization
      popularMatchesState.value = newEvents as any;
    } catch (error) {
      console.error("Error fetching upcoming matches:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (marketIds.length > 0) getPopularMatches();
  }, [marketIds]);

  useEffect(() => {
    if (data?.length > 0) {
      setSelectedSport(data[0].sport);
    }
  }, [data]);

  return (
    <div
      className={`flex flex-col rounded-[16px] ${baseTheme === "dark" ? "text-[var(--text-basic-color-dark)]" : "text-[var(--text-basic-color)]"} w-full min-h-0 overflow-y-auto`}
    >
      <div className="flex flex-1 items-center pt-4 pb-2 md:px-4 gap-2 text-[20px]">
        <img
          src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/top.png`}
          className={`w-[24px] h-[24px] object-contain ${baseTheme === "dark" ? "invert" : ""}`}
        />
        <span className="text-[20px] font-bold">{t("TopMatches")}</span>
      </div>
      <div className="flex w-full md:px-2">
        <SportsList
          sportsData={sportsData}
          selectedSport={selectedSport || "soccer"}
          onSelectSport={(slug) => setSelectedSport(slug)}
        />
      </div>
      <div className="flex w-full rounded-[4px] h-[48px] gap-[2px] items-center mb-[10px]">
        {/* Styled Tablist for market types */}
        <nav
          role="tablist"
          aria-label="Market types"
          className="flex gap-2 overflow-x-auto no-scrollbar w-full md:px-2 border-b border-white/10"
        >
          {marketSelectOptions.map((market) => (
            <button
              key={market}
              role="tab"
              aria-selected={selectedMarket === market}
              onClick={() => setSelectedMarket(market)}
              className={`mx-2 text-[12px] pb-1 focus:outline-none transition-colors ${
                selectedMarket === market
                  ? "border-b-[2px] border-[var(--background-element-dark)] text-[var(--text-primary-color)] font-semibold"
                  : "hover:text-[var(--text-basic-color)]"
              }`}
            >
              {t(market)}
            </button>
          ))}
        </nav>
      </div>

      {loading ? (
        <UpcomingMatchesLoader matchesCount={4} />
      ) : (
        <div className="flex flex-col w-full h-full">
          {data.map(({ sport, regions }) => {
            const isExpanded = selectedSport === sport;
            const events = regions
              .flatMap((region) =>
                region.leagues.map((league) => ({
                  ...league,
                  region: region.region,
                })),
              )
              .flatMap((league) =>
                league.matches.map((match) => ({
                  ...match,
                  league: league.league,
                  region: league.region,
                })),
              );

            return (
              <div
                key={sport}
                className="flex flex-col w-full md:px-2 rounded-[4px]"
              >
                {/* Sport Content - Market Labels and Matches */}
                {isExpanded && (
                  <div className="w-full h-full transition-all duration-300 ease-in-out">
                    <div className="flex flex-col w-full h-full">
                      {/* Match Components */}
                      <div className="flex w-full h-full flex-col rounded-[16px] overflow-hidden bg-[var(--background-element)]">
                        {events.map((event) => {
                          return (
                            <div className="flex w-full h-full flex-col">
                              <div className="flex w-full h-full">
                                <UpcomingMatchComponent
                                  eventId={event.matchInfo.eventId}
                                  selectedMarket={selectedMarket}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
