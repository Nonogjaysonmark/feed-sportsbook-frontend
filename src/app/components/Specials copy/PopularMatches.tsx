import { FunctionComponent } from "preact";
import { useEffect, useState } from "preact/hooks";
import { BASE_ASSET_PUBLIC_URL, getAppConfig } from "@/shared/config/appConfig";
import { MarketInfoType, MarketTypes } from "@/shared/utils/Market";
import { UpcomingMatchComponent } from "@/app/components/Specials/components/UpcomingMatchComponent";
import { UpcomingMatchSkeleton } from "@/app/components/Loading";
import { useTranslate } from "@/shared/i18n/i18n";
import { apiGetFeaturedMatches } from "@/api/special-matches/apiGetFeaturedMatches";
import { SportsList } from "../SportsList";
import { storeEvent } from "@/helpers/storeEvent";
import { apiGetMatches } from "@/api/apiGetMatches";
import { popularMatchesState } from "@/state/popularMatchesState";
const marketSelectOptions = ["winner", "total", "handicap"];

export const PopularMatches: FunctionComponent = () => {
  const { t } = useTranslate("liveCalendar");
  const [selectedMarket, setSelectedMarket] = useState<string>("winner");
  const [loading, setLoading] = useState<boolean>(true);
  // const [data, setData] = useState<Record<string, number[]>>({});
  const [marketIds, setMarketIds] = useState<number[]>([]);
  const [selectedSport, setSelectedSport] = useState<string>("Soccer");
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
    setLoading(true);

    try {
      const res = await apiGetFeaturedMatches();

      const flat: {
        sport: string;
        region: string;
        league: string;
        id: number;
      }[] = [];
      for (const sport of Object.keys(res)) {
        for (const region of Object.keys(res[sport] ?? {})) {
          for (const league of Object.keys(res[sport][region] ?? {})) {
            const eventIds = (res[sport][region][league] as number[]) ?? [];
            for (const id of eventIds) flat.push({ sport, region, league, id });
          }
        }
      }

      const BATCH_SIZE = 10;
      const chunks: {
        sport: string;
        region: string;
        league: string;
        id: number;
      }[][] = [];
      for (let i = 0; i < flat.length; i += BATCH_SIZE) {
        chunks.push(flat.slice(i, i + BATCH_SIZE));
      }

      const jobs = chunks.map((chunk) =>
        (async (): Promise<Record<string, number[]>> => {
          const matches = await apiGetMatches(chunk.map((x) => x.id));
          if (!matches?.length) return {};
          const metaById = Object.fromEntries(
            chunk.map((x) => [
              x.id,
              { sport: x.sport, region: x.region, league: x.league },
            ]),
          );
          const sportIds: Record<string, number[]> = {};
          for (const match of matches) {
            if (match.outright) continue;
            const meta = metaById[match.id];
            if (!meta) continue;
            storeEvent({
              ...match,
              sport: meta.sport,
              region: meta.region,
              league: meta.league,
            });
            (sportIds[meta.sport] ??= []).push(match.id);
          }
          return sportIds;
        })(),
      );

      const results = await Promise.all(jobs);

      const featuredMatches: Record<string, number[]> = {};
      for (const rec of results) {
        for (const sport of Object.keys(rec)) {
          featuredMatches[sport] = (featuredMatches[sport] ?? []).concat(
            rec[sport],
          );
        }
      }

      setSportsData(
        Object.keys(featuredMatches).map((sport) => ({
          count: featuredMatches[sport].length,
          name: sport,
          slug: sport,
        })),
      );
      popularMatchesState.value = featuredMatches;
      setSelectedSport(Object.keys(featuredMatches)[0]);
    } catch (error) {
      console.error("Error fetching upcoming matches:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (marketIds.length > 0) getPopularMatches();
  }, [marketIds]);

  return (
    <div
      className={`flex flex-col md:px-2 rounded-[16px] ${baseTheme === "dark" ? "text-[var(--text-basic-color-dark)]" : "text-[var(--text-basic-color)]"} w-full min-h-0 overflow-y-auto`}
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
                  ? "border-b-[2px] border-[var(--primary-color)] text-[var(--text-primary-color)] font-semibold"
                  : "hover:text-[var(--text-basic-color)]"
              }`}
            >
              {t(market)}
            </button>
          ))}
        </nav>
      </div>

      {loading ? (
        <div className="flex flex-col w-full gap-[2px] mt-1">
          {Array.from({ length: 4 }).map((_, index) => (
            <UpcomingMatchSkeleton key={`skeleton-${index}`} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col w-full h-full rounded-lg overflow-hidden">
          {popularMatchesState.value[selectedSport]?.map((eventId) => {
            // if (storeState.value[eventId]?.value?.outright) return null;
            return (
              <div key={eventId} className="flex flex-col w-full rounded-[4px]">
                {/* {/* Sport Content - Market Labels and Matches */}
                <div className="w-full h-full transition-all duration-300 ease-in-out">
                  <div className="flex flex-col w-full h-full">
                    {/* Match Components */}
                    <UpcomingMatchComponent
                      eventId={eventId}
                      selectedMarket={selectedMarket}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
