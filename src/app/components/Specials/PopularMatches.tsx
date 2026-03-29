import { FunctionComponent } from "preact";
import { useEffect, useState } from "preact/hooks";
import { BASE_ASSET_PUBLIC_URL, getAppConfig } from "@/shared/config/appConfig";
import { UpcomingMatchComponent } from "@/app/components/Specials/components/UpcomingMatchComponent";
import { UpcomingMatchSkeleton } from "@/app/components/Loading";
import { useTranslate } from "@/shared/i18n/i18n";
import { apiGetFeaturedMatches } from "@/api/special-matches/apiGetFeaturedMatches";
import { SportsList } from "../SportsList";
import { storeEvent } from "@/helpers/storeEvent";
import { apiGetMatches } from "@/api/apiGetMatches";
import { popularMatchesState } from "@/state/popularMatchesState";
import { MarketNavigation } from "../marketNavigation";
import {
  MARKET_NAMES,
  POPULAR_MARKET_NAV_OPTIONS,
} from "@/shared/utils/marketNames";
import { convertAndStoreEvent } from "@/helpers/convertAndStoreEvent";

export const PopularMatches: FunctionComponent = () => {
  const { t } = useTranslate("liveCalendar");
  const [selectedMarket, setSelectedMarket] = useState<string>("Winner");
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedSport, setSelectedSport] = useState<string>("Soccer");
  const [sportsData, setSportsData] = useState<
    { count: number; name: string; slug: string }[]
  >([]);
  const [selectedMarkets, setSelectedMarkets] = useState<string[]>([]);

  const getPopularMatches = async () => {
    if (!!popularMatchesState.value) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiGetFeaturedMatches();
      popularMatchesState.value = res ?? {};
      const firstSport = Object.keys(popularMatchesState.value)[0];
      if (firstSport) setSelectedSport(firstSport);

      const flat: {
        sport: string;
        region: string;
        league: string;
        id: number;
      }[] = [];
      for (const sport of Object.keys(popularMatchesState.value)) {
        for (const region of Object.keys(
          popularMatchesState.value[sport] ?? {},
        )) {
          for (const league of Object.keys(
            popularMatchesState.value[sport][region] ?? {},
          )) {
            const ids = popularMatchesState.value[sport][region][league] ?? [];
            for (const id of ids) flat.push({ sport, region, league, id });
          }
        }
      }
      const eventIds = flat.map((x) => x.id);
      const BATCH = 25;
      const allEvents: Awaited<ReturnType<typeof apiGetMatches>>[] = [];
      for (let i = 0; i < eventIds.length; i += BATCH) {
        const slice = eventIds.slice(i, i + BATCH);
        const batch = await apiGetMatches(slice);
        allEvents.push(batch);
      }

      convertAndStoreEvent(allEvents.flatMap((x) => x.data));
      setSelectedMarkets(allEvents.flatMap((x) => x.marketsMeta));
    } catch (error) {
      console.error("Error fetching upcoming matches:", error);
    } finally {
      setLoading(false);
    }
  };

  const syncSportsDataFromState = () => {
    const state = popularMatchesState.value;
    setSportsData(
      Object.keys(state).map((sport) => {
        let count = 0;
        for (const region of Object.keys(state[sport] ?? {})) {
          for (const league of Object.keys(state[sport][region] ?? {})) {
            count += (state[sport][region][league] ?? []).length;
          }
        }
        return { count, name: sport, slug: sport };
      }),
    );
  };

  const getEventIdsForSport = (sport: string): number[] => {
    const state = popularMatchesState.value[sport];
    if (!state) return [];
    const ids: number[] = [];
    for (const region of Object.keys(state)) {
      for (const league of Object.keys(state[region] ?? {})) {
        ids.push(...(state[region][league] ?? []));
      }
    }
    return ids;
  };

  useEffect(() => {
    getPopularMatches();
  }, []);

  useEffect(() => {
    syncSportsDataFromState();
  }, [Object.keys(popularMatchesState.value)]);

  return (
    <div
      className={`flex flex-col md:px-2 rounded-[16px] text-[var(--text-basic-color)] w-full min-h-0 overflow-y-auto`}
    >
      <div className="flex flex-1 items-center pt-4 pb-2 md:px-4 gap-2 text-[20px]">
        <img
          src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/top.png`}
          className={`w-[24px] h-[24px] object-contain invert`}
        />
        <span className="text-[20px] font-bold">{t("TopMatches")}</span>
      </div>
      <div className="flex w-full md:px-2">
        <SportsList
          sportsData={sportsData}
          selectedSport={selectedSport || "Soccer"}
          onSelectSport={(slug) => setSelectedSport(slug)}
        />
      </div>
      <MarketNavigation
        options={selectedMarkets}
        selectedValue={selectedMarket || "Winner"}
        onSelect={setSelectedMarket}
      />

      {loading ? (
        <div className="flex flex-col w-full gap-[2px] mt-1">
          {Array.from({ length: 4 }).map((_, index) => (
            <UpcomingMatchSkeleton key={`skeleton-${index}`} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col w-full h-full rounded-lg overflow-hidden">
          {getEventIdsForSport(selectedSport).map((eventId) => (
            <div key={eventId} className="flex flex-col w-full rounded-[4px]">
              <div className="w-full h-full transition-all duration-300 ease-in-out">
                <div className="flex flex-col w-full h-full">
                  <UpcomingMatchComponent
                    eventId={eventId}
                    selectedMarket={selectedMarket}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
