import { FunctionComponent } from "preact";
import { Live, Market } from "@/shared/utils/types";
import { useEffect, useMemo, useState, useCallback } from "preact/hooks";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { useLocation } from "wouter-preact";
import { Market as MarketComponent } from "./Market";
import { isMobile } from "@/state/isMobile";
import { liveMarkets as liveMarketsState } from "@/state/liveMarkets";
import { linkButtonOnClick } from "@/helpers/linkButtonClick";
import { useRouteParams } from "@/hooks/useRotueParams";
import { favoriteMatches } from "@/state/Favorite";
import { storeState } from "@/state/storeState";
import { tEventModel, tMarketModel } from "@/types/typesForSocket.ts/tEventModel";

interface MiniMatchProps {
  selectedEventId: number;
  marketSlug: string;
  loading?: boolean;
}

const formatMinutes = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}'`;
};

export const MiniMatch: FunctionComponent<MiniMatchProps> = ({
  selectedEventId,
  marketSlug,
  loading = false,
}) => {
  const [, setLocation] = useLocation();
  const { eventId } = useRouteParams();
  const match = storeState.value[selectedEventId]?.value;

  // ✅ Avoid copying props into state (this is a common cause of growth/loops).
  // Derive live + markets directly from `match`, memoized.

  const live = storeState.value[match?.id]?.value.live ?? null;
  const markets = match?.markets || null;

  const formatMMSS = useCallback((secs: number) => {
    const minutes = Math.floor(secs / 60);
    const seconds = secs % 60;
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }, []);

  const parseLiveTime = useCallback((t: any): number | null => {
    if (t == null) return null;
    if (typeof t === "number") return t;

    if (typeof t === "string") {
      const parts = t.split(":").map((p) => parseInt(p, 10));

      if (parts.length === 2 && !isNaN(parts[0])) {
        return parts[0] * 60 + (isNaN(parts[1]) ? 0 : parts[1]);
      }

      if (parts.length === 3 && !isNaN(parts[0])) {
        return (
          parts[0] * 3600 + (isNaN(parts[1]) ? 0 : parts[1]) * 60 + (isNaN(parts[2]) ? 0 : parts[2])
        );
      }

      const num = parseInt(t.replace(/\D/g, ""), 10);
      if (!isNaN(num)) return num * 60;
    }

    return null;
  }, []);

  const [liveSeconds, setLiveSeconds] = useState<number | null>(null);

  // ✅ One interval per match, always cleaned up. No extra deps that recreate it.
  useEffect(() => {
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
  }, [match?.id, live, parseLiveTime]);

  const getTeamNames = useCallback((m: tEventModel): { homeTeam: string; awayTeam: string } => {
    if (m?.participants) {
      return {
        homeTeam: m?.participants[0]?.name || "Team 1",
        awayTeam: m?.participants[1]?.name || "Team 2",
      };
    }
    return { homeTeam: "Team 1", awayTeam: "Team 2" };
  }, []);

  const { homeTeam, awayTeam } = getTeamNames(match);

  const homeGoals =
    live?.scoreBoard && "goals" in live.scoreBoard
      ? (live.scoreBoard.goals as { h: number; g: number }).h || 0
      : 0;

  const awayGoals =
    live?.scoreBoard && "goals" in live.scoreBoard
      ? (live.scoreBoard.goals as { h: number; g: number }).g || 0
      : 0;

  const liveMinutes = live?.status?.time
    ? live.status.time
    : live?.scoreBoard && "time" in live.scoreBoard
      ? (live.scoreBoard as { time: string }).time
      : null;

  const minutesDisplay = liveMinutes
    ? typeof liveMinutes === "string"
      ? liveMinutes
      : formatMinutes(liveMinutes as number)
    : null;

  // if (!Array.isArray(markets) || markets.length === 0) return undefined;

  const desiredId = liveMarketsState.value[marketSlug]?.marketInfo?.id;
  const marketsList = Object.values(markets || {}).map((sig) => sig.value);
  const selectedMarket =
    marketsList.find((m) => {
      const idMatch = desiredId != null && m?.properties?.id === desiredId;

      const name = (m?.name || "").toLowerCase();
      const slug = (marketSlug || "").toLowerCase();

      const nameMatch =
        name.includes(slug === "winner" ? "match result" : slug) || name.includes(slug);
      // const winnerMarket = name.includes("match result") || name.includes("winner");
      return (
        idMatch ||
        nameMatch ||
        name.includes("match result") ||
        name.includes("winner") ||
        name.includes("total") ||
        name.includes("handicap")
      );
    }) ??
    // marketsList[0] ??
    ({} as tMarketModel);

  const EmptyMarketPlaceholder = () => (
    <div className={`flex w-full gap-[2px] ${isMobile.value ? "h-full" : "h-[34px]"}`}>
      <div className="flex w-full h-full bg-[var(--sub-element-secondary-dark)] border border-white/5 items-center justify-center rounded-[8px]">
        <span className="text-[var(--text-sub-color)] text-[12px]">
          There are no available markets
        </span>
      </div>
    </div>
  );

  return (
    <div
      className={`flex flex-col w-full max-w-[300px] text-[var(--text-basic-color-dark)] bg-[var(--sub-element-color-dark)] p-3 rounded-[8px] h-full ${
        eventId && eventId === match?.id?.toString()
          ? "border-l-[4px] border-[var(--primary-color)]"
          : ""
      }`}
    >
      <div className="flex flex-col w-full h-full p-1 pb-2 gap-1">
        {/* (Optional) keep the keyframes once; not a leak, but avoids repeated <style> nodes */}
        <style>{`
          @keyframes flow {
            0% { background-position: -300% 0; }
            100% { background-position: 300% 0; }
          }
        `}</style>

        <div
          onClick={(e) => {
            e.stopPropagation();
            linkButtonOnClick(
              e,
              `/event-view/${
                match?.status === "Not started yet" ? "pre-match" : "live"
              }/${match?.sport}/${match?.region}/${match?.league}/${match?.id}`,
              setLocation,
            );
          }}
          className="flex w-full h-full cursor-pointer"
        >
          <div className="flex flex-col w-full items-start justify-center h-full overflow-hidden">
            <span className="pb-3">{liveSeconds != null ? formatMMSS(liveSeconds) : "00:00"}</span>
            <span className="text-[12px] text-white/90 min-w-0 text-ellipsis overflow-hidden truncate">
              {homeTeam}
            </span>
            <span className="text-[12px] text-white/90 min-w-0 text-ellipsis overflow-hidden truncate">
              {awayTeam}
            </span>
          </div>

          <div className="flex flex-col items-end justify-center h-full relative">
            {loading ? (
              <>
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.08) 25%, rgba(255, 255, 255, 0.12) 50%, rgba(255, 255, 255, 0.08) 75%, transparent 100%)",
                    backgroundSize: "300% 100%",
                    animation: "flow 5s linear infinite",
                  }}
                />
                <div className="h-3 bg-white/5 rounded w-4 relative z-0" />
                <div className="h-3 bg-white/5 rounded w-4 relative z-0" />
                <div className="flex gap-1 items-center justify-end relative z-0">
                  <div className="w-[14px] h-[14px] bg-white/5 rounded" />
                  <div className="h-3 bg-white/5 rounded w-8" />
                  <div className="w-[14px] h-[14px] bg-white/5 rounded" />
                </div>
                <div className="h-3 bg-white/5 rounded w-10 relative z-0" />
              </>
            ) : (
              <>
                <div className="flex gap-1 items-center pb-3 justify-end">
                  <img
                    src={`${BASE_ASSET_PUBLIC_URL}/icons/stream.png`}
                    alt="Statistics"
                    className="w-[14px] h-[14px]"
                  />
                </div>
                <span className="text-[12px]">{homeGoals}</span>
                <span className="text-[12px]">{awayGoals}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex w-full h-full gap-[2px]">
          {loading ? (
            <>
              {[1, 2, 3].map((_, i) => (
                <div
                  key={i}
                  className={`flex w-full h-full bg-white/15 px-2 py-1 justify-between items-center relative overflow-hidden ${
                    i === 0 ? "rounded-l-[4px]" : ""
                  } ${i === 2 ? "rounded-r-[4px]" : ""}`}
                >
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        "linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.08) 25%, rgba(255, 255, 255, 0.12) 50%, rgba(255, 255, 255, 0.08) 75%, transparent 100%)",
                      backgroundSize: "300% 100%",
                      animation: "flow 5s linear infinite",
                    }}
                  />
                  <div className="h-3 bg-white/5 rounded w-6 relative z-0" />
                  <div className="h-3 bg-white/5 rounded w-8 relative z-0" />
                </div>
              ))}
            </>
          ) : selectedMarket ? (
            <MarketComponent
              key={match?.id}
              marketId={selectedMarket.id}
              single={true}
              eventId={match?.id}
              theme="dark"
            />
          ) : (
            <EmptyMarketPlaceholder />
          )}
        </div>
      </div>
    </div>
  );
};
