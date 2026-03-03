import { FavoritesBox } from "@/app/components/FavoritesBox";
import { BetSlip } from "@/app/components/BetSlip";
import { StateScoreBoard } from "@/app/components/StateScoreBoard";
import { HandleCashout } from "@/app/components/BetSlip/HandleCashout";
import { selectedCashoutBetId, selectedCashoutOffer } from "@/state/betState";
import { FunctionComponent } from "preact";
import { useRoute } from "wouter-preact";
import { OpenBets } from "../components/BetSlip/OpenBets";
import { isMobile } from "@/state/isMobile";

export const RightSidebar: FunctionComponent = () => {
  const [, params] = useRoute(
    "/event-view/:pageName?/:sportName?/:sportId?/:regionName?/:regionId?/:competitionName?/:competitionId?/:eventId?",
  );
  const { pageName } = params || {};

  return (
    <div className="relative flex flex-col w-full h-full overflow-y-auto ">
      <div className="flex flex-col w-full h-full">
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
    </div>
  );
};
