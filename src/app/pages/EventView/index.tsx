import { FunctionComponent } from "preact";
import { Sidebar } from "@/app/components/Sidebar";
import { MarketsBoard } from "@/app/components/MarketsBoard";
import { isMobile } from "@/state/isMobile";
import { EventviewForMobile } from "./EventviewForMobile";
import { RightSidebar } from "../RightSidebar";
import { useRouteParams } from "@/hooks/useRotueParams";
import { SwitchMachesBoard } from "./SwitchMachesBoard";
import { panelCompactState } from "@/state/panelCompactState";
import { EmblaBanner } from "@/app/components/Banner";
import { BetSlip } from "@/app/components/BetSlip";
import { LiveMatchesPanel } from "@/app/components/Specials/LiveMatchesPanel";
import { LiveEventView } from "./LiveEventView";

export const EventView: FunctionComponent = () => {
  const { pageName } = useRouteParams();

  // if (isMobile.value) {
  //   return <EventviewForMobile />;
  // }

  return (
    <div className="flex flex-col md:flex-row w-full h-full bg-[var(--background-color)]">
      {pageName === "live" ? null : <Sidebar />}
      <div className="flex w-full min-w-0 h-full">
        {pageName === "live" ? (
          <div className="flex w-full min-w-0 min-h-0">
            <LiveEventView />
          </div>
        ) : (
          <>
            <div className="flex flex-col w-full min-w-0 h-full transition-all duration-300 ease-in-out">
              {!pageName && <EmblaBanner />}
              <div className="flex flex-col md:flex-row p-2 w-full min-w-0 h-full">
                <div className="flex w-full md:max-w-[calc(100%-320px)] h-full shrink-0">
                  <SwitchMachesBoard />
                </div>
                <div className="hidden md:flex flex-col h-screen shrink-0 w-[320px] mt-2 mx-2 sticky top-0">
                  <RightSidebar />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      <div className="fixed bottom-[70px] md:bottom-0 left-1 md:left-auto z-[30] right-1 md:w-full md:max-w-[360px]">
        <BetSlip />
      </div>
    </div>
  );
};
