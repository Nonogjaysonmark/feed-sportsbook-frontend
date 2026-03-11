import { FavoritesBox } from "@/app/components/FavoritesBox";
import { BetSlip } from "@/app/components/BetSlip";
import { StateScoreBoard } from "@/app/components/StateScoreBoard";
import { HandleCashout } from "@/app/components/BetSlip/HandleCashout";
import { selectedCashoutBetId, selectedCashoutOffer } from "@/state/betState";
import { FunctionComponent } from "preact";
import { useRoute } from "wouter-preact";
import { OpenBets } from "../components/BetSlip/OpenBets";
import { isMobile } from "@/state/isMobile";
import { useEffect, useRef, useState } from "preact/hooks";

export const RightSidebar: FunctionComponent = () => {
  const [, params] = useRoute(
    "/event-view/:pageName?/:sportName?/:sportId?/:regionName?/:regionId?/:competitionName?/:competitionId?/:eventId?",
  );
  const { pageName } = params || {};
  const sidebarRef = useRef<HTMLDivElement>(null);
  const BOTTOM_OFFSET_PX = !isMobile.value ? 0 : 70;
  const [bottom, setBottom] = useState<number>(BOTTOM_OFFSET_PX);

  useEffect(() => {
    const recalculateBottom = () => {
      if (!sidebarRef.current) return;
      const rect = sidebarRef.current.getBoundingClientRect();

      const visibleBottom =
        rect.bottom - Math.min(window.innerHeight, rect.top + rect.height);
      setBottom(visibleBottom + BOTTOM_OFFSET_PX);
    };

    recalculateBottom();
    const el = sidebarRef.current;
    window.addEventListener("scroll", recalculateBottom, { passive: true });
    window.addEventListener("resize", recalculateBottom);
    el?.addEventListener("scroll", recalculateBottom);
    return () => {
      window.removeEventListener("scroll", recalculateBottom);
      window.removeEventListener("resize", recalculateBottom);
      el?.removeEventListener("scroll", recalculateBottom);
    };
  }, []);

  return (
    <div ref={sidebarRef} className="relative flex flex-col w-full h-full">
      <div className="flex flex-col w-full h-full overflow-y-auto">
        {pageName === "live" && !isMobile.value && (
          <div
            className="relative flex flex-col w-full h-[480px]"
            style={{ scrollbarWidth: "none" }}
          >
            <div className="absolute inset-0 w-full h-full bg-black/40" />
            <StateScoreBoard />
          </div>
        )}
        {selectedCashoutBetId.value ? (
          <div className="w-full mb-2">
            <HandleCashout
              betId={selectedCashoutBetId.value}
              onClose={() => {
                selectedCashoutBetId.value = null;
              }}
              onSuccess={() => {
                selectedCashoutBetId.value = null;
              }}
              cashoutOffer={selectedCashoutOffer.value ?? null}
            />
          </div>
        ) : (
          <OpenBets />
        )}
      </div>
      <div
        className="absolute left-0 z-[100] right-0"
        style={{
          bottom: `${bottom}px`,
        }}
      >
        <BetSlip />
      </div>
    </div>
  );
};
