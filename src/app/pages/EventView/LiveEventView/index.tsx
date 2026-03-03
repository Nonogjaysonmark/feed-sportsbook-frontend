import { MarketsBoard } from "@/app/components/MarketsBoard";
import { Sidebar } from "@/app/components/Sidebar";
import { useRouteParams } from "@/hooks/useRotueParams";
import { FunctionComponent } from "preact";
import { RightSidebar } from "../../RightSidebar";
import { LiveMatchesPanel } from "@/app/components/Specials/LiveMatchesPanel";
import { isMobile } from "@/state/isMobile";

export const LiveEventView: FunctionComponent = () => {
  const { eventId } = useRouteParams();
  return (
    <div className="flex w-full relative px-2 md:px-0 bg-[var(--background-color-dark)]">
      <div
        className={`flex flex-col`}
        style={{ display: isMobile.value || eventId ? "flex" : "none" }}
      >
        <Sidebar />
      </div>
      <div className="flex w-full h-full overflow-hidden">
        {eventId ? <MarketsBoard /> : <LiveMatchesPanel />}
      </div>
      <div className="hidden md:flex flex-col h-screen shrink-0 w-[480px] mt-2 mx-2 sticky top-0">
        <RightSidebar />
      </div>
    </div>
  );
};
