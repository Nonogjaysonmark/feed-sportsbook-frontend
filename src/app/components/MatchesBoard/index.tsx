import { FunctionComponent } from "preact";
import { useEffect, useState, useCallback } from "preact/hooks";
import { useLocation } from "wouter-preact";
import { Select, SelectItem } from "@/app/components/Select/index";
import { isMobile } from "@/state/isMobile";
import { useTranslate } from "@/shared/i18n/i18n";
import { getFlagIconFromregionName } from "@/helpers/getFlagIconFromregionName";
import { useRouteParams } from "@/hooks/useRotueParams";
import { summarySports } from "@/state/summarySports";
import { Match } from "./components/Match";
import { prematchMarkets } from "@/state/prematchMarkets";
import { UpcomingMatchSkeleton } from "../Loading";
import { storeEvent } from "@/helpers/storeEvent";
import { apiGetMatches } from "@/api/apiGetMatches";
import { getAppConfig } from "@/shared/config/appConfig";
import { loadedSidebarState } from "@/state/loadedSidebarState";
import { getTranslate, getTranslatedText } from "@/helpers/getTranslate";
import { HorizontalTabs } from "../HorizontalTabs";
import { getTeamlogosByArray } from "@/helpers/getTeamlogos";

interface props {
  theme?: "light" | "dark";
}

export const MatchesBoard: FunctionComponent<props> = ({ theme = "light" }) => {
  const { t } = useTranslate("markets");
  const { sportName, regionName, leagueName } = useRouteParams();
  const [, setLocation] = useLocation();
  const [selectedMarketSlug, setSelectedMarketSlug] =
    useState<string>("Winner");
  // config.value[sportName]?.markets?.[0]?.market || "",
  //   ?.market || "",
  // );
  const [loading, setLoading] = useState(true);
  const [compact, setCompact] = useState<number>();
  const [rootWidthPx, setRootWidthPx] = useState<number>(0);
  const sportRegions = summarySports.value.data?.[sportName || ""] || [];
  const { baseTheme } = getAppConfig();
  console.log("baseTheme", baseTheme);
  const eventIds =
    Object.values(
      summarySports.value?.data?.[sportName || ""]?.[regionName || ""]?.[
        leagueName || ""
      ] || {},
    )?.map((m) => m?.id) || ([] as number[]);

  // useEffect(() => {
  //   setSelectedMarketSlug(
  //     summarySports.value.config.find((s) => s.sport === sportName)
  //       ?.markets?.[0]?.market || "",
  //   );
  // }, [sportName, summarySports.value.config.length]);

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
  // summarySports.value.config.find((s) => s.sport === sportName)?.markets ||
  // [];

  // All regions (with leagues) for the selected sport
  // const sportRegions = useMemo(() => {
  //   return Object.keys(summarySports.value.data?.[sportName || ""]) || [];
  // }, [summarySports.value, sportName]);

  // Leagues for the selected region (memoized)
  // const regionLeagues = useMemo(() => {
  //   return (
  //     Object.keys(
  //       summarySports.value.data?.[sportName || ""]?.[regionName || ""],
  //     ) || []
  //   );
  // }, [summarySports.value, sportName, regionName]);

  const selectValue =
    regionName && leagueName ? `${regionName}/${leagueName}` : "";

  // useEffect(() => {}, [selectedleagueNameLocal]);

  const calculateWidth = useCallback(() => {
    setRootWidthPx(window.innerWidth);
  }, [window.innerWidth]);

  useEffect(() => {
    // Use requestAnimationFrame to ensure DOM is ready
    const rafId = requestAnimationFrame(() => {
      calculateWidth();
    });

    // Add resize listener
    window.addEventListener("resize", calculateWidth);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", calculateWidth);
    };
  }, [calculateWidth]);

  useEffect(() => {
    // Only update compact when we have a valid width measurement
    if (rootWidthPx > 0) {
      if (rootWidthPx < 1600) {
        setCompact(1);
      } else if (rootWidthPx < 1900) {
        setCompact(2);
      } else if (rootWidthPx >= 1900) {
        setCompact(3);
      }
    }
  }, [rootWidthPx]);

  const getMatchesBoard = useCallback(async () => {
    if (
      !sportName ||
      !regionName ||
      !leagueName ||
      Object.keys(
        summarySports.value.data[sportName || ""]?.[regionName || ""]?.[
          leagueName || ""
        ] || {},
      ).length === 0
    )
      return;
    try {
      const eventIds: number[] =
        Object.values(
          summarySports.value.data[sportName || ""]?.[regionName || ""]?.[
            leagueName || ""
          ] || {},
        ).map((m) => m.id) || ([] as number[]);

      const res = await apiGetMatches(eventIds);
      const newEvents = res.sort(
        (a, b) => (a.startDate ?? 0) - (b.startDate ?? 0),
      );

      const participantNames: string[] = [];
      newEvents.forEach((event) =>
        storeEvent({
          ...event,
          sport: sportName,
          region: regionName,
          league: leagueName,
        }),
      );
      res.forEach((event) => {
        (event.participants ?? []).forEach((p) => {
          if (p?.name) {
            participantNames.push(p.name);
          }
        });
      });
      getTeamlogosByArray(sportName || "", participantNames);
      getTranslate(participantNames);
    } catch (error) {
      console.error("Error fetching matches board:", error);
    }
  }, [sportName, regionName, leagueName]);

  useEffect(() => {
    setLoading(true);
    if (
      !sportName ||
      !regionName ||
      !leagueName ||
      Object.keys(
        summarySports.value.data[sportName || ""]?.[regionName || ""]?.[
          leagueName || ""
        ] || {},
      ).length === 0
    )
      return;
    (async () => {
      try {
        await getMatchesBoard();
      } catch (error) {
        console.error("Error fetching matches board:", error);
      } finally {
        setLoading(false);
      }
    })();
  }, [getMatchesBoard]);

  useEffect(() => {
    if (
      sportName &&
      regionName &&
      leagueName &&
      Object.keys(
        summarySports.value.data[sportName || ""]?.[regionName || ""]?.[
          leagueName || ""
        ] || {},
      ).length > 0 &&
      loading
    ) {
      (async () => {
        try {
          await getMatchesBoard();
        } catch (error) {
          console.error("Error fetching matches board:", error);
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [loadedSidebarState.value, leagueName]);

  return (
    <div
      className={`relative flex flex-col w-full h-full shadow-[-4px_4px_4px_rgba(0,0,0,0.1)] ${theme === "dark" ? "bg-[var(--background-element-dark)] text-[var(--text-basic-color-dark)]" : "bg-[var(--sub-element-color-dark)] text-[var(--text-basic-color)]"} my-2 rounded-lg overflow-hidden`}
    >
      <div
        className="flex flex-col w-full pb-2 rounded-b-[16px]"
        style={{
          background: `linear-gradient(to right, transparent, #00109E 0%, #0041C2 100%)`,
        }}
      >
        <div className="p-4">
          <Select
            value={selectValue}
            onSelect={(val: string) => {
              // ignore region header selections
              if (!val || val.startsWith("region__")) return;
              // setSelectedleagueNameLocal(val.split("/")[1]);
              const newPath = `/event-view/pre-match/${sportName}/${val}`;
              setLocation(newPath);
            }}
            className={`text-[#black] `}
            classNames={{
              trigger:
                "max-w-fit gap-3 text-[20px] text-[var(--text-basic-color-dark)]",
              panel: `bg-[var(--background-element-dark)] ${baseTheme === "dark" ? "text-[var(--text-basic-color-dark)]" : "text-[var(--text-basic-color)]"} gap-1 rounded-[8px] min-w-fit border border-[var(--primary-border-color)] max-h-[60vh] overflow-auto`,
              item: `flex ${baseTheme === "dark" ? "text-[var(--text-basic-color-dark)]" : "text-[var(--text-basic-color)]"} min-w-fit rounded-[4px] transition-colors `,
            }}
            notInvert
          >
            {Object.keys(sportRegions).length === 0 ? (
              <SelectItem value="">{t("noResults")}</SelectItem>
            ) : (
              Object.keys(sportRegions).map((region) => (
                <>
                  <SelectItem
                    key={`region-${region}`}
                    value={`region__${region}`}
                    disabled
                    className="flex font-bold text-[13px] items-center gap-2"
                  >
                    <img
                      src={getFlagIconFromregionName(region || region)}
                      alt={region || region}
                      className="w-5 h-5 rounded-full"
                    />
                    {getTranslatedText(region || "")}
                  </SelectItem>
                  {Object.keys(sportRegions[region] ?? {}).map((l) => (
                    <SelectItem
                      key={`${region}/${l}`}
                      value={`${region}/${l}`}
                      className="pl-6 text-[12px] hover:bg-black/20 rounded-[4px]"
                    >
                      {getTranslatedText(l)}
                    </SelectItem>
                  ))}
                </>
              ))
            )}
          </Select>
        </div>
        <div className="flex w-full rounded-[4px] px-2 gap-[2px] items-center mb-[10px]">
          {/* Styled Tablist for market types */}
          <HorizontalTabs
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
                  <span className="truncate">{getTranslatedText(m)}</span>
                </button>
              );
            })}
          </HorizontalTabs>
          {/* <nav
            role="tablist"
            aria-label="Market types"
            className={`flex gap-6 w-full ${isMobile && "overflow-x-auto scrollbar-none"} px-4 text-[var(--text-basic-color-dark)] snap-x snap-mandatory`}
          >
            
          </nav> */}
        </div>
      </div>

      <div className="flex flex-col w-full">
        {loading ? (
          <div className="flex flex-col w-full gap-[2px] mt-1">
            {Array.from({ length: 4 }).map((_, index) => (
              <UpcomingMatchSkeleton key={`match-${index}`} />
            ))}
          </div>
        ) : (
          eventIds
            // .filter((event: any) => !event.outright)
            .map((eventId: number) => (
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
