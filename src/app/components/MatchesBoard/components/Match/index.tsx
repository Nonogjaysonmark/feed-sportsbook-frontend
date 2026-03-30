import { FunctionComponent } from "preact";
import { useCallback, useEffect, useRef, useState } from "preact/hooks";
import { useLocation } from "wouter-preact";
import { Market } from "./Market";
import { linkButtonOnClick } from "@/helpers/linkButtonClick";
import {
  currentCompactState,
  panelCompactState,
} from "@/state/panelCompactState";
import { storeState } from "@/state/storeState";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { popularMatchesState } from "@/state/popularMatchesState";
import { getTranslatedText } from "@/helpers/getTranslate";
import { getTeamlogo } from "@/helpers/getTeamlogos";
import { baseColorTheme } from "@/state/baseColorTheme";
import { useImperativeLiveClock } from "@/hooks/useLiveClock";
import { normalizeScoreboardFast } from "@/helpers/normalizeScoreboard";

interface MatchProps {
  eventId: number;
  marketSlug?: string;
  // isLive?: boolean;
  allowAutoSelect?: boolean; // If true, will auto-select the first market if no marketSlug match is found
}

export const formatStartTime = (timestamp: number): string => {
  try {
    const date = new Date(timestamp);
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    return `${hours}:${minutes}`;
  } catch {
    return "00:00";
  }
};

export const formatStartDate = (timestamp: number): string => {
  try {
    const date = new Date(timestamp);
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    return `${day}/${month}`;
  } catch {
    return "00/00";
  }
};

export const Match: FunctionComponent<MatchProps> = ({
  eventId,
  marketSlug,
  // isLive = false,
  allowAutoSelect = false,
}) => {
  const event = storeState.value[eventId]?.value;
  const isLive = event?.status === "In progress";

  const [, setLocation] = useLocation();
  const live = event?.live;
  const baseTheme = baseColorTheme.value;
  const clockRef = useRef<HTMLSpanElement>(null);

  const participants = event?.participants || [];
  const homeTeam = participants[0]?.name || "Team 1";
  const awayTeam = participants[1]?.name || "Team 2";

  const markets = event?.markets
    ? Object.values(event.markets).map((sig) => sig.value)
    : [];
  // const isLive = event?.status === "In progress";
  const homeGoals =
    live?.scoreBoard && "goals" in live.scoreBoard
      ? (live.scoreBoard.goals as { h: number; g: number }).h || 0
      : 0;
  const awayGoals =
    live?.scoreBoard && "goals" in live.scoreBoard
      ? (live.scoreBoard.goals as { h: number; g: number }).g || 0
      : 0;

  const normalizeScoreboard = normalizeScoreboardFast(live?.scoreBoard);

  const rawTime =
    live?.status?.time ||
    live?.clock?.clock_seconds ||
    normalizeScoreboard?.clock?.seconds ||
    null;
  console.log("match rawTime", rawTime, live);
  const showClock =
    event?.status !== "Finished" &&
    event?.status !== "Coverage lost" &&
    !!event &&
    rawTime !== null &&
    live?.clock?.clock_status !== "stopped";

  useImperativeLiveClock(clockRef, rawTime, showClock);

  const getSelectedMarket = useCallback(
    (marketSlug: string): string => {
      const marketId = markets.find((m) => m.name === marketSlug)?.id ?? "";
      if (marketId) return marketId;
      if (allowAutoSelect) return markets[0]?.id ?? "";
      return "";
      // return (
      //   markets.find(
      //     (m) => {
      //       const name = m.name?.toLocaleLowerCase();
      //       if (
      //         marketSlug === "winner" &&
      //         (name === "match result" || name === "match winner")
      //       ) {
      //         return true;
      //       }

      //       if (
      //         marketSlug === "total" &&
      //         name.includes("total goals over/under") &&
      //         m.column === 2
      //       ) {
      //         return true;
      //       }

      //       if (
      //         marketSlug === "handicap" &&
      //         name.includes("handicap") &&
      //         !name.includes("3-")
      //       ) {
      //         return true;
      //       }
      //       return name.includes(marketSlug || "");
      //     },
      //     // liveMarkets.value[marketSlug]?.marketInfo.id === m.properties?.id ||
      //     // m.name
      //     //   ?.toLocaleLowerCase()
      //     //   .includes(
      //     //     marketSlug === "winner" ? "match result" : marketSlug || "",
      //     //   ) ||
      //     // m.name
      //     //   ?.toLocaleLowerCase()
      //     //   .includes(
      //     //     marketSlug === "winner" ? "match winner" : marketSlug || "",
      //     //   ) ||
      //     // (marketSlug === "handicap" &&
      //     //   m.name?.toLocaleLowerCase().includes("handicap") &&
      //     //   !m.name?.toLocaleLowerCase().includes("3-")),
      //   )?.id ||
      //   // markets?.[0]?.id ||
      //   (allowAutoSelect ? markets?.[0]?.id : "") ||
      //   ""
      // );
    },
    [markets, allowAutoSelect],
  );

  // Get winner market (usually the first market)
  const selectedMarket = getSelectedMarket(
    marketSlug || "match-result" || "winner",
  );

  const [compact, setCompact] = useState<number>();
  const matchRef = useRef<HTMLDivElement>(null);
  const [rootWidthPx, setRootWidthPx] = useState<number>(0);

  // Track live elapsed seconds and auto-increment every second while live
  const [liveSeconds, setLiveSeconds] = useState<number | null>(null);

  const parseLiveTime = (t: any): number | null => {
    if (t == null) return null;
    if (typeof t === "number") return t;
    if (typeof t === "string") {
      const parts = t.split(":").map((p) => parseInt(p, 10));
      if (parts.length === 2 && !isNaN(parts[0]))
        return parts[0] * 60 + (isNaN(parts[1]) ? 0 : parts[1]);
      if (parts.length === 3 && !isNaN(parts[0]))
        return (
          parts[0] * 3600 +
          (isNaN(parts[1]) ? 0 : parts[1]) * 60 +
          (isNaN(parts[2]) ? 0 : parts[2])
        );
      const num = parseInt(t.replace(/\D/g, ""), 10);
      if (!isNaN(num)) return num * 60;
    }
    return null;
  };

  const formatMMSS = (secs: number) => {
    const minutes = Math.floor(secs / 60);
    const seconds = secs % 60;
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  useEffect(() => {
    if (!isLive) return;
    let timer: number | undefined;
    const raw = (live as any)?.status?.time ?? (live as any)?.scoreBoard?.time;
    const initial = parseLiveTime(raw);
    setLiveSeconds(initial);
    if (initial != null) {
      timer = window.setInterval(() => {
        setLiveSeconds((prev) => (prev != null ? prev + 1 : 1));
      }, 1000) as unknown as number;
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [live?.status?.time, (live as any)?.scoreBoard?.time, event?.id, isLive]);

  useEffect(() => {
    if (panelCompactState.value === 1) {
      currentCompactState.value = compact;
      setCompact(1);
    } else if (panelCompactState.value === 3) {
      currentCompactState.value = compact;
      setCompact(3);
    } else {
      setCompact(currentCompactState.value || 2);
    }
  }, [panelCompactState.value]);

  const calculateWidth = useCallback(() => {
    setRootWidthPx(window.innerWidth);
  }, []);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      calculateWidth();
    });

    window.addEventListener("resize", calculateWidth);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", calculateWidth);
    };
  }, [calculateWidth]);

  useEffect(() => {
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

  const eventPath = `/event-view/${isLive ? "live" : "pre-match"}/${event?.sport}/${event?.region}/${event?.league}/${event?.id}`;

  if (!event || !selectedMarket) return null;

  return (
    <div
      ref={matchRef}
      className={`flex flex-col md:flex-row w-full cursor-pointer text-[14px] font-bold py-[10px] px-3 border-[1px] bg-[var(--sub-element-color)] border-[var(--border-color)] text-[var(--text-basic-color)]`}
      style={{
        order:
          popularMatchesState.value?.[event?.sport]?.[event?.region]?.[
            event?.league
          ]?.indexOf(event.id) ?? 999,
      }}
    >
      <span
        className={`text-[var(--text-sub-color)] w-[60px] text-[12px] flex shrink-0 flex-col md:h-full p-[4px] items-center justify-start md:justify-center md:text-right`}
      >
        {isLive ? (
          <>
            <img
              src={`${BASE_ASSET_PUBLIC_URL}/icons/multiple.png`}
              className="w-[18px] object-contain"
              alt="live"
            />
            <span ref={clockRef}>00:00</span>
            <>
              <span>{formatStartDate(event?.startDate || 0)}</span>
              <span>{formatStartTime(event?.startDate || 0)}</span>
            </>
          </>
        ) : (
          <>
            <span>{formatStartDate(event?.startDate || 0)}</span>
            <span>{formatStartTime(event?.startDate || 0)}</span>
          </>
        )}
      </span>
      <div className="flex flex-col md:flex-row w-full md:w-[calc(100%-60px)] h-full">
        <div
          className="flex flex-1 w-full md:max-w-[calc(50%)] px-1 min-w-0 overflow-hidden"
          onClick={(e) => {
            linkButtonOnClick(e, eventPath, setLocation);
          }}
        >
          {event?.outright ? (
            <>
              <span className="flex flex-1 h-full items-center text-ellipsis overflow-hidden font-bold">
                OutRight
              </span>
            </>
          ) : (
            <div className="flex flex-col min-w-0 h-full flex-1">
              <div className="flex gap-2 h-full items-center justify-start truncate text-ellipsis overflow-hidden">
                <img
                  key={`${event?.sport}-${homeTeam}`}
                  src={
                    getTeamlogo(event?.sport, homeTeam) ||
                    `${BASE_ASSET_PUBLIC_URL}/logo/default-logo/default-home.png`
                  }
                  // onError={(e) => {
                  //   e.currentTarget.src = `${BASE_ASSET_PUBLIC_URL}/logo/default-logo/default-home.png`;
                  // }}
                  className="w-[14px] h-[14px] object-contain shrink-0"
                  alt=""
                />
                {getTranslatedText(homeTeam) || homeTeam}
              </div>
              <div className="flex gap-2 h-full items-center justify-start truncate text-ellipsis overflow-hidden">
                <img
                  key={`${event?.sport}-${awayTeam}`}
                  src={
                    getTeamlogo(event?.sport, awayTeam) ||
                    `${BASE_ASSET_PUBLIC_URL}/logo/default-logo/default-away.png`
                  }
                  onError={(e) => {
                    e.currentTarget.src = `${BASE_ASSET_PUBLIC_URL}/logo/default-logo/default-away.png`;
                  }}
                  className="w-[14px] h-[14px] object-contain shrink-0"
                  alt=""
                />
                {getTranslatedText(awayTeam) || awayTeam}
              </div>
              <div className="flex gap-[2px] h-full text-[11px] items-center justify-start truncate text-ellipsis overflow-hidden">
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
                  {/* {JSON.stringify(event.sport)} */}
                  {getTranslatedText(event?.league) || event?.league}
                </span>
              </div>
            </div>
          )}
          {isLive && (
            <div className="flex flex-col justify-between px-2 items-center py-1 h-full">
              <span>{homeGoals}</span>
              <span>{awayGoals}</span>
            </div>
          )}
        </div>

        <div className="flex gap-2 flex-1 w-full my-[5px] md:my-0 md:min-w-[calc(50%)] md:max-w-[calc(50%)] items-center justify-center">
          <Market marketId={selectedMarket} single={true} eventId={eventId} />
          {/* {compact !== 1 && (
          <Market
            market={totalsMarket?.market as MarketType}
            single={false}
            event={event}
          />
        )}
        {compact === 3 && (
          <Market
            market={handicapMarket?.market as MarketType}
            single={false}
            event={event}
          />
        )} */}
        </div>
      </div>
    </div>
  );
};
