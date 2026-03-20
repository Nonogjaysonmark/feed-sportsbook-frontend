import { FunctionComponent } from "preact";
import { useEffect, useState, useCallback, useMemo } from "preact/hooks";
import { isMobile } from "@/state/isMobile";
import { useRouteParams } from "@/hooks/useRotueParams";
import { configState, summarySports } from "@/state/summarySports";
import { Match } from "./components/Match";
import { UpcomingMatchSkeleton } from "../Loading";
import { storeEvent } from "@/helpers/storeEvent";
import { apiGetMatches } from "@/api/apiGetMatches";
import { loadedSidebarState } from "@/state/loadedSidebarState";
import { HorizontalTabs } from "../HorizontalTabs";
import { getFlagIconFromregionName } from "@/helpers/getFlagIconFromregionName";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { getTranslate, getTranslatedText } from "@/helpers/getTranslate";
import { getTeamlogosByArray } from "@/helpers/getTeamlogos";
import { MarketNavigation } from "../marketNavigation";
import { MARKET_NAV_OPTIONS } from "@/shared/utils/marketNames";

interface props {
  theme?: "light" | "dark";
}

export const RegionMatchesBoard: FunctionComponent<props> = ({
  theme = "dark",
}) => {
  const { sportName, regionName } = useRouteParams();
  const [selectedMarketSlug, setSelectedMarketSlug] =
    useState<string>("Winner");
  const [loading, setLoading] = useState(true);

  const regionData =
    summarySports.value?.data?.[sportName || ""]?.[regionName || ""];
  const regionLeagues = useMemo(
    () => Object.keys(regionData || {}),
    [regionData],
  );

  const [selectedLeague, setSelectedLeague] = useState<string>("");

  useEffect(() => {
    if (regionLeagues.length > 0 && !selectedLeague) {
      setSelectedLeague(regionLeagues[0]);
    }
    if (regionLeagues.length > 0 && !regionLeagues.includes(selectedLeague)) {
      setSelectedLeague(regionLeagues[0]);
    }
  }, [regionLeagues, selectedLeague]);

  const selectedMarketLabels = MARKET_NAV_OPTIONS;

  const eventIdsForSelectedLeague = useMemo((): number[] => {
    if (!sportName || !regionName || !selectedLeague) return [];
    const leagueMatches =
      summarySports.value?.data?.[sportName]?.[regionName]?.[selectedLeague] ||
      {};
    return Object.values(leagueMatches).map((m) => m.id);
  }, [sportName, regionName, selectedLeague]);

  const regionLeaguesKey = regionLeagues.join(",");

  const fetchAndStoreAllLeagues = useCallback(async () => {
    if (!sportName || !regionName || regionLeagues.length === 0) return;
    setLoading(true);
    try {
      const promises = regionLeagues.map((league) => {
        const leagueMatches =
          summarySports.value?.data?.[sportName]?.[regionName]?.[league] || {};
        const ids = Object.values(leagueMatches).map((m) => m.id);
        if (ids.length === 0)
          return Promise.resolve(
            [] as Awaited<ReturnType<typeof apiGetMatches>>,
          );
        return apiGetMatches(ids);
      });
      const results = await Promise.all(promises);
      const participantNames: string[] = [];
      results.forEach((events, index) => {
        const league = regionLeagues[index];
        events
          .sort((a, b) => (a.startDate ?? 0) - (b.startDate ?? 0))
          .forEach((event) =>
            storeEvent({
              ...event,
              sport: sportName,
              region: regionName,
              league,
            }),
          );
        events.forEach((event) => {
          (event.participants ?? []).forEach((p) => {
            if (p?.name) {
              participantNames.push(p.name);
            }
          });
        });
      });
      getTeamlogosByArray(sportName, participantNames);
      getTranslate(participantNames as string[]);
    } catch (error) {
      console.error("Error fetching region matches board:", error);
    } finally {
      setLoading(false);
    }
  }, [sportName, regionName, regionLeaguesKey]);

  useEffect(() => {
    if (!sportName || !regionName || regionLeagues.length === 0) {
      setLoading(false);
      return;
    }
    fetchAndStoreAllLeagues();
  }, [fetchAndStoreAllLeagues]);

  useEffect(() => {
    if (
      !sportName ||
      !regionName ||
      regionLeagues.length === 0 ||
      !loadedSidebarState.value
    )
      return;
    fetchAndStoreAllLeagues();
  }, [loadedSidebarState.value]);

  return (
    <div
      className={`relative flex flex-col w-full h-full shadow-[-4px_4px_4px_rgba(0,0,0,0.1)] ${theme === "dark" ? "bg-[  ] text-[var(--text-basic-color-dark)]" : "bg-[var(--sub-element-color-dark)] text-[var(--text-basic-color)]"} my-2 rounded-lg overflow-hidden`}
    >
      <div className="flex flex-col w-full p-2 gap-2 rounded-b-[16px]">
        {/* League tab list */}
        {/* League tab list */}
        <nav role="tablist" aria-label="Leagues" className="w-full">
          <HorizontalTabs scrollerClassName="py-1">
            {regionLeagues.map((league) => {
              const isSelected = selectedLeague === league;
              return (
                <button
                  key={league}
                  role="tab"
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  title={league}
                  className={[
                    "flex shrink-0 px-4 py-2 gap-2 items-center rounded-lg text-[12px] transition-colors",
                    "whitespace-nowrap", // IMPORTANT
                    isSelected
                      ? "bg-[var(--highlight-background-dark)] font-bold border-[2px] border-[var(--border-color-dark)]"
                      : "bg-[var(--sub-element-secondary-dark)] hover:bg-[var(--highlight-background-dark)]",
                  ].join(" ")}
                  onClick={() => setSelectedLeague(league)}
                  style={{
                    order:
                      configState.value[sportName || ""]?.regions?.[
                        regionName || ""
                      ]?.leagues?.[league || ""]?.order || 999,
                  }}
                >
                  <img
                    src={`${BASE_ASSET_PUBLIC_URL}/logo/leagues/${encodeURIComponent(sportName || "")}/${encodeURIComponent(regionName || "")}/${encodeURIComponent(league || "").toLowerCase()}.png`}
                    onError={(e) => {
                      e.currentTarget.src = `${BASE_ASSET_PUBLIC_URL}/logo/default-logo/default-league-logo.jpg`;
                    }}
                    className="w-5"
                  />
                  {getTranslatedText(league)}
                </button>
              );
            })}
          </HorizontalTabs>
        </nav>

        <MarketNavigation
          options={selectedMarketLabels}
          selectedValue={selectedMarketSlug}
          onSelect={setSelectedMarketSlug}
        />
      </div>

      <div className="flex flex-col w-full">
        {loading ? (
          <div className="flex flex-col w-full gap-[2px] mt-1">
            {Array.from({ length: 4 }).map((_, index) => (
              <UpcomingMatchSkeleton key={`match-${index}`} />
            ))}
          </div>
        ) : (
          eventIdsForSelectedLeague.map((eventId: number) => (
            <Match
              key={eventId}
              eventId={eventId}
              marketSlug={selectedMarketSlug}
              theme="dark"
            />
          ))
        )}
      </div>
    </div>
  );
};
