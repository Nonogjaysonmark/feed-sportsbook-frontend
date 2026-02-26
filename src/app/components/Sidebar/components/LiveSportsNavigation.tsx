import { liveCount, summarySports, summarySportsLive } from "@/state/summarySports";
import { FunctionComponent } from "preact";
import { useEffect, useState } from "preact/hooks";
import { useLocation } from "wouter-preact";
import { isMobile } from "@/state/isMobile";
import { LiveSportSection } from "@/app/components/Sidebar/components/LiveSportSection";
import { useRouteParams } from "@/hooks/useRotueParams";
import { apiGetLiveSidebar } from "@/api/apiGetLiveSidebar";
import { liveMarkets } from "@/state/liveMarkets";
import slugify from "slugify";

interface LiveSportsNavigationProps {
  selectedSport?: string;
  groupByRegions?: boolean;
}

export const LiveSportsNavigation: FunctionComponent<LiveSportsNavigationProps> = ({
  selectedSport,
  groupByRegions = false,
}) => {
  const { pageName, sportName, regionName, leagueName, eventId } = useRouteParams();
  const [, setLocation] = useLocation();
  const [expandedSports, setExpandedSports] = useState<Set<string>>(new Set(["Soccer"])); // Football expanded by default
  const [loading, setLoading] = useState<boolean>(true);
  const [expandedRegions, setExpandedRegions] = useState<Set<string>>(new Set([]));

  useEffect(() => {
    if (pageName !== "live" || isMobile.value) return;
    setExpandedSports((prev) => {
      const newSet = new Set(prev);
      newSet.add(sportName || "");
      return newSet;
    });
  }, [pageName, sportName, regionName, summarySportsLive.value]);

  const toggleSport = (sportName: string | null) => {
    if (sportName === null) return;
    setExpandedSports((prev) => {
      const newSet = new Set(prev);
      const wasExpanded = newSet.has(sportName);

      if (wasExpanded) {
        // Collapsing
        newSet.delete(sportName);
      } else {
        // Expanding - fetch data
        newSet.add(sportName);
      }
      return newSet;
    });
  };

  return (
    <div className="flex flex-col w-full gap-[2px] rounded-[4px]">
      {Object.keys(summarySportsLive.value.data)?.map((sport) => {
        if (summarySportsLive.value.counts[sport]?.total === 0) return null;
        const isExpanded = isMobile.value ? selectedSport === sport : expandedSports.has(sport);
        if (!isExpanded && isMobile.value) return null;
        return (
          <div
            className="flex w-full"
            key={sport}
            style={{
              order:
                summarySportsLive.value.config.find(
                  (item) =>
                    item.sportSlug === slugify(sport, { lower: true, trim: true, strict: true }),
                )?.order ?? 999,
            }}
          >
            <LiveSportSection
              key={sport}
              isExpanded={isExpanded}
              toggleSport={toggleSport}
              groupByRegions={groupByRegions}
              selectedSportName={sport}
            />
          </div>
        );
      })}
    </div>
  );
};
