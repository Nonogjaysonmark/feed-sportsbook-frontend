import { FunctionComponent } from "preact";
import { LiveCalendarEvent } from "@/shared/utils/EventsUtils";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { useLocation } from "wouter-preact";
import { LiveCalendarMarket } from "@/app/pages/LiveCalendar/components/LiveCalendarMarket";
import { MarketTypes } from "@/shared/utils/Market";
import { Market } from "@/shared/utils/types";
import { isMobile } from "@/state/isMobile";
import { tBasicEvent } from "@/types/tBasicEvent";
import { getFlagIconFromregionName } from "@/helpers/getFlagIconFromregionName";
import { tEvent } from "@/types/tEvent";
import { useEffect, useState } from "preact/hooks";

interface LiveCalendarEventComponentProps {
  event: tBasicEvent;
  selectedMarket: string;
}

export const LiveCalendarEventComponent: FunctionComponent<
  LiveCalendarEventComponentProps
> = ({ event, selectedMarket }) => {
  const [location, setLocation] = useLocation();
  const [selectedMarketData, setSelectedMarketData] = useState<Market>();

  const LinkButtonOnClick = (e: MouseEvent, path: string) => {
    e.stopPropagation();
    if (e.ctrlKey || e.metaKey) {
      const fullUrl = `${window.location.origin}${window.location.pathname}#sportsbook=${path}`;
      window.open(fullUrl, "_blank");
    } else {
      setLocation(path);
    }
  };
  // Format start time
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

  const startTime = formatStartTime(event.startDate || 0);
  const homeTeam = event.participants[0]?.name || "Team 1";
  const awayTeam = event.participants[1]?.name || "Team 2";
  const sportIcon = `${BASE_ASSET_PUBLIC_URL}/sportsicons/${event.sportName}.png`;
  // select the market
  useEffect(() => {
    if (event) {
      const marketData = event.markets?.[selectedMarket]?.market as Market;
      setSelectedMarketData(marketData);
    }
  }, [event, selectedMarket]);

  if (isMobile.value)
    return (
      <div className="flex w-full min-h-[56px] my-[3px] rounded-[4px] bg-[var(--background-element)] overflow-hidden items-center">
        <div className="flex flex-col items-center gap-[2px] w-full h-full cursor-pointer">
          <div className="flex items-center bg-white/10 w-full h-full cursor-pointer">
            <div
              onClick={(e) => {
                LinkButtonOnClick(
                  e,
                  `/event-view/pre-match/${event.sportSlug}/${event.regionSlug}/${event.leagueSlug}/${event.eventId}`,
                );
              }}
              className="flex flex-col w-full min-w-0"
            >
              <span className="text-[12px] px-2 pt-2 truncate">{homeTeam}</span>
              <span className="text-[12px] px-2 pb-2 truncate">{awayTeam}</span>
            </div>
            <div
              className="flex w-full h-full"
              style={{ height: "-webkit-fill-available" }}
            >
              {/* <LiveCalendarMarket
                market={selectedMarket}
                MarketData={selectedMarketData || ({} as Market)}
                event={event as unknown as tEvent}
              /> */}
            </div>
          </div>
          {/* Second div: Team names, flag, market count, and icons */}
          <div
            onClick={(e) => {
              LinkButtonOnClick(
                e,
                `/event-view/pre-match/${event.sportSlug}/${event.regionSlug}/${event.leagueSlug}/${event.eventId}`,
              );
            }}
            className="flex items-center w-full bg-white/10 justify-between px-2 h-full min-w-0"
          >
            <div className="flex w-full justify-start items-center gap-2 p-2 px-0 h-full">
              <img
                src={sportIcon}
                alt={event.sportName || "Sport"}
                onError={(e) => {
                  e.currentTarget.src = `${BASE_ASSET_PUBLIC_URL}/icons/all-sports.png`;
                }}
                className="w-[16px] h-[16px]"
              />
              <div className="flex items-center gap-1">
                <img
                  src={`${BASE_ASSET_PUBLIC_URL}/icons/clock.png`}
                  className="w-[14px] h-[14px]"
                  alt="time"
                />
                <span className="text-[12px]">{startTime}</span>
              </div>
            </div>

            <div className="flex w-full justify-end items-center gap-[2px] p-2 px-0 h-full">
              <div className="flex items-center gap-2">
                {event?.regionName && (
                  <img
                    src={getFlagIconFromregionName(event?.regionName)}
                    alt={event?.regionName}
                    className="w-[22px] h-[14px]"
                  />
                )}
                <div className="w-[1px] h-[14px] bg-white/60 rounded-full" />
                <img
                  src={`${BASE_ASSET_PUBLIC_URL}/icons/stream.png`}
                  className="w-[11px] h-[11px]"
                  alt="statistics"
                />
                <div className="w-[1px] h-[14px] bg-white/60 rounded-full" />
                <img
                  src={`${BASE_ASSET_PUBLIC_URL}/icons/star.png`}
                  className="w-[11px] h-[11px]"
                  alt="favorite"
                />
                <div className="w-[1px] h-[14px] bg-white/60 rounded-full" />
                <span className="text-[12px]">+{event.marketCount}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );

  return (
    <div className="flex flex-col w-full bg-[var(--background-element)]">
      <div className="flex w-full min-h-[56px] bg-white/10 rounded-[4px] overflow-hidden items-center">
        <div
          onClick={(e) => {
            LinkButtonOnClick(
              e,
              `/event-view/pre-match/${event.sportSlug}/${event.regionSlug}/${event.leagueSlug}/${event.eventId}`,
            );
          }}
          className="flex items-center gap-2 w-full h-full cursor-pointer"
        >
          {/* First div: Sport icon and start time (165px width) */}
          <div className="flex items-center gap-2 w-[165px] px-3 h-full border-r border-white/20">
            <img
              src={sportIcon}
              alt={event.sportName || "Sport"}
              onError={(e) => {
                e.currentTarget.src = `${BASE_ASSET_PUBLIC_URL}/icons/all-sports.png`;
              }}
              className="w-[16px] h-[16px]"
            />
            <div className="flex items-center gap-1">
              <img
                src={`${BASE_ASSET_PUBLIC_URL}/icons/clock.png`}
                className="w-[14px] h-[14px]"
                alt="time"
              />
              <span className="text-[12px]">{startTime}</span>
            </div>
          </div>

          {/* Second div: Team names, flag, market count, and icons */}
          <div className="flex flex-1 items-center justify-between px-3 h-full min-w-0">
            <div className="flex flex-col flex-1 min-w-0 pr-2">
              <span className="text-[12px] truncate">{homeTeam}</span>
              <span className="text-[12px] truncate">{awayTeam}</span>
            </div>

            <div className="flex flex-col items-end gap-1">
              <div className="flex items-center gap-1">
                {event?.regionName && (
                  <img
                    src={getFlagIconFromregionName(event?.regionName)}
                    alt={event?.regionName}
                    className="w-[22px] h-[14px]"
                  />
                )}
                <span className="text-[12px]">+{event.marketCount}</span>
              </div>
              <div className="flex items-center gap-2">
                <img
                  src={`${BASE_ASSET_PUBLIC_URL}/icons/stream.png`}
                  className="w-[11px] h-[11px]"
                  alt="statistics"
                />
                <img
                  src={`${BASE_ASSET_PUBLIC_URL}/icons/star.png`}
                  className="w-[11px] h-[11px]"
                  alt="favorite"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Third div: Market section (odds) */}
        <div
          className="flex min-w-[315px]"
          style={{ height: "-webkit-fill-available" }}
        >
          <LiveCalendarMarket market={selectedMarket} eventId={event.eventId} />
        </div>
      </div>
    </div>
  );
};
