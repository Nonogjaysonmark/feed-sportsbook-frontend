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
  const [selectedMarketData, setSelectedMarketData] = useState<Market>();
  const { pageName, sportName, regionName, leagueName } = useRouteParams();
  const event = storeState.value?.[eventId]?.value;

  const { homeTeam, awayTeam } = useMemo(() => {
    const homeIndex = event?.participants[0]?.home ? 0 : 1;
    const awayIndex = 1 - homeIndex;
    if (!event?.participants || event.participants.length < 2) {
      console.log(
        `Event ${eventId} has insufficient participant data:`,
        event?.participants,
      );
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

  // if (isMobile.value)
  //   return (
  //     <div className="flex w-full pl-3 pr-[6px] py-3 min-h-[56px] my-[3px] rounded-[4px] bg-[var(--background-element)] overflow-hidden">
  //       <div className="flex flex-col items-center gap-[2px] w-full h-full cursor-pointer">
  //         <div className="flex items-center bg-white/10 w-full h-full cursor-pointer">
  //           <div
  //             onClick={(e) => {
  //               linkButtonOnClick(
  //                 e,
  //                 `/event-view/${pageName}/${sportSlug || event?.sportSlug}/${regionSlug || event?.regionSlug}/${leagueSlug || event?.leagueSlug}/${event?.id}`,
  //                 setLocation,
  //               );
  //             }}
  //             className="flex flex-col flex-1 min-w-0"
  //           >
  //             <span className="text-[12px] px-2 pt-2 truncate text-ellipsis overflow-hidden block">
  //               {homeTeam}
  //             </span>
  //             <span className="text-[12px] px-2 pb-2 truncate text-ellipsis overflow-hidden block">
  //               {awayTeam}
  //             </span>
  //           </div>
  //           {isLive ? (
  //             <div
  //               className="flex flex-1 h-full items-center justify-center"
  //               style={{ height: "-webkit-fill-available" }}
  //             >
  //               <MarketComponent
  //                 market={selectedMarketData || ({} as Market)}
  //                 single={true}
  //                 event={event}
  //                 isHightFull={true}
  //               />
  //             </div>
  //           ) : (
  //             <div
  //               className="flex flex-1 items-center justify-center"
  //               style={{ height: "-webkit-fill-available" }}
  //             >
  //               <LiveCalendarMarket
  //                 market={selectedMarket || ""}
  //                 MarketData={selectedMarketData || ({} as Market)}
  //                 event={event as unknown as tEvent}
  //               />
  //             </div>
  //           )}
  //         </div>
  //         {/* Second div: Team names, flag, market count, and icons */}
  //         <div
  //           onClick={(e) => {
  //             linkButtonOnClick(
  //               e,
  //               `/event-view/${pageName}/${sportSlug || event?.sportSlug}/${regionSlug || event?.regionSlug}/${leagueSlug || event?.leagueSlug}/${event?.id}`,
  //               setLocation,
  //             );
  //           }}
  //           className="flex items-center w-full bg-white/10 justify-between px-2 h-full min-w-0"
  //         >
  //           <div className="flex w-full justify-start items-center gap-2 p-2 px-0 h-full">
  //             {isLive ? (
  //               <>
  //                 <img
  //                   src={`${BASE_ASSET_PUBLIC_URL}/sportsicons/${event?.sportName}.png`}
  //                   onError={(e) => {
  //                     e.currentTarget.src = `${BASE_ASSET_PUBLIC_URL}/icons/all-sports.png`;
  //                   }}
  //                   alt={event?.sportName}
  //                   className="w-[16px] h-[16px]"
  //                 />
  //                 <div className="w-[1px] h-[14px] bg-white/60 rounded-full" />
  //                 <span className="text-[12px] truncate">{liveStatusInfo}</span>
  //                 <div className="w-[1px] h-[14px] bg-white/60 rounded-full" />
  //                 <div className="flex gap-1">
  //                   {isLive ? (
  //                     <span className="text-[12px]">{`${homeGoals} : ${awayGoals}`}</span>
  //                   ) : (
  //                     <span className="text-[12px]">{statusText}</span>
  //                   )}
  //                   <div className="w-[1px] h-[14px] bg-white/60 rounded-full" />
  //                   <span className="text-[12px]">{minutesDisplay}</span>
  //                 </div>
  //               </>
  //             ) : (
  //               <>
  //                 <div className="flex items-center gap-1">
  //                   <img
  //                     src={`${BASE_ASSET_PUBLIC_URL}/icons/clock.png`}
  //                     className="w-[14px] h-[14px]"
  //                     alt="time"
  //                   />
  //                   <span className="text-[12px]">{startTime}</span>
  //                 </div>
  //               </>
  //             )}
  //           </div>

  //           <div className="flex w-full justify-end items-center gap-[2px] p-2 px-0 h-full">
  //             <div className="flex items-center gap-2">
  //               {event?.regionName && !isLive && (
  //                 <>
  //                   <img
  //                     src={getFlagIconFromregionName(event?.regionName)}
  //                     alt={event?.regionName}
  //                     className="w-[22px] h-[14px]"
  //                   />
  //                   <div className="w-[1px] h-[14px] bg-white/60 rounded-full" />
  //                 </>
  //               )}
  //               <img
  //                 src={`${BASE_ASSET_PUBLIC_URL}/icons/stream.png`}
  //                 className="w-[11px] h-[11px]"
  //                 alt="statistics"
  //               />
  //               <div className="w-[1px] h-[14px] bg-white/60 rounded-full" />
  //               {!isLive && (
  //                 <>
  //                   <img
  //                     src={`${BASE_ASSET_PUBLIC_URL}/icons/star.png`}
  //                     className="w-[11px] h-[11px]"
  //                     alt="favorite"
  //                   />
  //                   <div className="w-[1px] h-[14px] bg-white/60 rounded-full" />
  //                 </>
  //               )}
  //               <span className="text-[12px]">+{event?.marketCount || 0}</span>
  //             </div>
  //           </div>
  //         </div>
  //       </div>
  //     </div>
  //   );

  return (
    <div
      className={`flex flex-col md:flex-row w-full h-full overflow-hidden border-[1px] items-center pl-3 pr-[6px] py-3 text-[var(--text-basic-color-dark)] bg-[var(--sub-element-color-dark)] border-[var(--border-color-dark)]`}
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
            <span className="text-[13px] truncate text-ellipsis overflow-hidden">
              {homeTeam}
            </span>
            <span className="text-[13px] truncate text-ellipsis overflow-hidden">
              {awayTeam}
            </span>
          </div>
        </div>
      </div>

      {/* Third div: Market section (odds) */}
      <div className="flex w-full px-[5px] md:px-0 md:flex-1 h-full items-center">
        <LiveCalendarMarket market={selectedMarket || ""} eventId={eventId} />
      </div>
    </div>
  );
};
