import { FunctionComponent } from "preact";
import { useLocation } from "wouter-preact";
import { LiveCalendarMarket } from "@/app/pages/LiveCalendar/components/LiveCalendarMarket";
import { Market } from "@/shared/utils/types";
import { useState, useEffect, useMemo } from "preact/hooks";
import { linkButtonOnClick } from "@/helpers/linkButtonClick";
import { tBasicEvent } from "@/types/tBasicEvent";
import { tEvent } from "@/types/tEvent";
import { useRouteParams } from "@/hooks/useRotueParams";
import { storeState } from "@/state/storeState";
import { BASE_ASSET_PUBLIC_URL, getAppConfig } from "@/shared/config/appConfig";
import { getTranslatedText } from "@/helpers/getTranslate";
import { getTeamlogo } from "@/helpers/getTeamlogos";
import { baseColorTheme } from "@/state/baseColorTheme";

interface UpcomingMatchComponentProps {
  // event: tBasicEvent;
  eventId: number;
  selectedMarket: string;
  specialType?: "popular" | "upcoming";
}

// Format start time
const formatStartDate = (timestamp: number): string => {
  const date = new Date(timestamp);
  return date.toLocaleDateString("en-US", {
    month: "numeric",
    day: "numeric",
  });
};

const formatStartTime = (timestamp: number): string => {
  try {
    const date = new Date(timestamp);
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    return `${hours}:${minutes}`;
  } catch {
    return "00:00";
  }
};

export const UpcomingMatchComponent: FunctionComponent<
  UpcomingMatchComponentProps
> = ({ eventId, selectedMarket }) => {
  const [, setLocation] = useLocation();
  const { pageName, sportName, regionName, leagueName } = useRouteParams();
  const event = storeState.value?.[eventId]?.value;
  const baseTheme = baseColorTheme.value;

  const { homeTeam, awayTeam } = useMemo(() => {
    const homeIndex = event?.participants[0]?.home ? 0 : 1;
    const awayIndex = 1 - homeIndex;
    if (!event?.participants || event.participants.length < 2) {
    }
    return {
      homeTeam: event?.participants[homeIndex]?.name || "Team 1",
      awayTeam: event?.participants[awayIndex]?.name || "Team 2",
    };
  }, [event?.participants]);

  const startTime = formatStartTime(event?.startDate);
  const startDate = formatStartDate(event?.startDate);
  // Get odds array based on selected market

  // Get live status info (1st Half, Half Time, 2nd Half)
  const getLiveStatusDisplay = (): string => {
    if (!event?.live) return "";

    const statusInfo = event?.live?.status?.info || "";
    const scoreBoardState =
      event?.live?.scoreBoard && "state" in event?.live.scoreBoard
        ? (event?.live.scoreBoard as { state: string }).state
        : "";

    // Map common states to display text
    if (statusInfo) {
      // Handle common status values
      if (statusInfo === "Finished" || scoreBoardState === "FT") {
        return "Finished";
      }
      return statusInfo; // Return as-is for "1st Half", "Half Time", "2nd Half", etc.
    }

    // Fallback to scoreBoard state if status info not available
    if (scoreBoardState) {
      const stateMap: Record<string, string> = {
        FT: "Finished",
        HT: "Half Time",
        "1H": "1st Half",
        "2H": "2nd Half",
      };

      return stateMap[scoreBoardState] || scoreBoardState;
    }

    return "";
  };

  // Check if event is live
  const isLive = event?.live?.status?.info === "In progress";

  // Get goals from live data or default to 0
  const homeGoals =
    event?.live?.scoreBoard && "goals" in event?.live.scoreBoard
      ? (event?.live.scoreBoard.goals as { h: number; g: number }).h || 0
      : 0;

  const awayGoals =
    event?.live?.scoreBoard && "goals" in event?.live.scoreBoard
      ? (event?.live.scoreBoard.goals as { h: number; g: number }).g || 0
      : 0;

  // Get minutes from live data
  const liveMinutes = event?.live?.status?.time
    ? event?.live.status.time
    : event?.live?.scoreBoard && "time" in event?.live.scoreBoard
      ? (event?.live.scoreBoard as { time: string }).time
      : null;

  const formatMinutes = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}'`;
  };

  // Format minutes display
  const minutesDisplay = liveMinutes
    ? typeof liveMinutes === "string"
      ? liveMinutes
      : formatMinutes(liveMinutes as number)
    : null;

  const liveStatusInfo = getLiveStatusDisplay();
  const statusText = isLive
    ? liveStatusInfo
    : event?.status === "Not started yet"
      ? "Not Started"
      : event?.status;
  if (!event) return null;

  return (
    <div
      className={`flex flex-col md:flex-row w-full h-full p-[1px] overflow-hidden border-[1px] items-center pl-3 pr-[6px] py-3 text-[var(--text-basic-color)] bg-[var(--sub-element-color)] border-[var(--border-color)]`}
    >
      <div className="flex flex-col items-start md:items-center gap-2 w-full md:w-[60px] p-[5px] h-full">
        <div className="flex flex-row md:flex-col gap-1 items-center justify-center h-full">
          <span className="text-[12px]">{startDate}</span>
          <span className="text-[12px]">{startTime}</span>
        </div>
      </div>
      <div
        onClick={(e) => {
          linkButtonOnClick(
            e,
            `/event-view/pre-match/${sportName || event?.sport}/${regionName || event?.region}/${leagueName || event?.league}/${event?.id}`,
            setLocation,
          );
        }}
        className="flex w-full md:flex-1 items-center min-w-0 h-full cursor-pointer"
      >
        {/* First div: Sport icon and start time (165px width) */}

        {/* Second div: Team names, flag, market count, and icons */}
        <div
          className={`flex flex-1 items-center justify-between px-[5px] md:px-3 h-full min-w-0`}
        >
          <div className="flex flex-col flex-1 min-w-0 pr-2">
            <div className="flex items-center gap-2 text-[13px] truncate text-ellipsis overflow-hidden">
              <img
                key={homeTeam}
                src={
                  getTeamlogo(event.sport, homeTeam) ||
                  `${BASE_ASSET_PUBLIC_URL}/logo/default-logo/default-home.png`
                }
                className="w-[14px] h-[14px] object-contain shrink-0"
                alt=""
              />
              {getTranslatedText(homeTeam) || homeTeam}
            </div>
            <div className="flex items-center gap-2 text-[13px] truncate text-ellipsis overflow-hidden">
              <img
                key={awayTeam}
                src={
                  getTeamlogo(event.sport, awayTeam) ||
                  `${BASE_ASSET_PUBLIC_URL}/logo/default-logo/default-away.png`
                }
                className="w-[14px] h-[14px] object-contain shrink-0"
                alt=""
              />
              {getTranslatedText(awayTeam) || awayTeam}
            </div>
            <div className="flex gap-[2px] h-full mt-1 text-[11px] items-center justify-start truncate text-ellipsis overflow-hidden">
              <div className="flex relative items-center w-[14px] h-[14px] justify-center rounded-full border border-[var(--primary-border-color)] p-[1px]">
                <img
                  src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/sportsicons/${event?.sport}.png`}
                  onError={(e) => {
                    e.currentTarget.src = `${BASE_ASSET_PUBLIC_URL}/icons/all-sports.png`;
                  }}
                  className={`w-[12px] h-[12px] ${baseTheme === "dark" ? "brightness-0 invert" : "brightness-0"} object-contain shrink-0`}
                  alt=""
                />
              </div>
              <div className="flex relative left-[-6px] z-[1] items-center overflow-hidden w-[14px] h-[14px] justify-center rounded-full border border-[var(--primary-border-color)] p-[1px]">
                <img
                  src={`${BASE_ASSET_PUBLIC_URL}/logo/leagues/${encodeURIComponent(event?.sport || "")}/${encodeURIComponent(event?.region || "")}/${encodeURIComponent(event?.league || "").toLowerCase()}.png`}
                  onError={(e) => {
                    e.currentTarget.src = `${BASE_ASSET_PUBLIC_URL}/logo/default-logo/default-league-logo.jpg`;
                  }}
                  className="w-[12px] h-[12px] object-contain shrink-0"
                  alt=""
                />
              </div>
              <span className="relative left-[-6px]">
                {/* {translationState.value.translations?.[event.league || ""] ||
                    event.league ||
                    ""} */}
                {getTranslatedText(event?.league) || event?.league}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Third div: Market section (odds) */}
      <div className="flex w-full p-[5px] md:p-0 md:flex-1 h-full items-center">
        <LiveCalendarMarket market={selectedMarket || ""} eventId={eventId} />
      </div>
    </div>
  );
};
