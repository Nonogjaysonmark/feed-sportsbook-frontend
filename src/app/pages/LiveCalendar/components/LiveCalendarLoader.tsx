import { FunctionComponent } from "preact";
import { isMobile } from "@/state/isMobile";

interface LiveCalendarLoaderProps {
  eventsCount?: number;
}

const LiveCalendarEventSkeleton: FunctionComponent = () => {
  return (
    <div className="flex w-full min-h-[56px] bg-white/10 rounded-[4px] overflow-hidden items-center relative">
      {/* Flowing white opacity overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.08) 25%, rgba(255, 255, 255, 0.12) 50%, rgba(255, 255, 255, 0.08) 75%, transparent 100%)',
          backgroundSize: '300% 100%',
          animation: 'flow 5s linear infinite'
        }}
      />
      
      {/* First div: Sport icon and start time (165px width) */}
      <div className="flex items-center gap-2 w-[165px] px-3 h-full border-r border-white/20 relative z-0">
        <div className="w-[16px] h-[16px] bg-white/5 rounded" />
        <div className="flex items-center gap-1">
          <div className="w-[14px] h-[14px] bg-white/5 rounded" />
          <div className="h-3 bg-white/5 rounded w-10" />
        </div>
      </div>

      {/* Second div: Team names, flag, market count, and icons */}
      <div className="flex flex-1 items-center justify-between px-3 h-full min-w-0 relative z-0">
        <div className="flex flex-col flex-1 min-w-0 pr-2 gap-1">
          <div className="h-3 bg-white/5 rounded w-3/4" />
          <div className="h-3 bg-white/5 rounded w-2/3" />
        </div>

        <div className="flex flex-col items-end gap-1 relative z-0">
          <div className="flex items-center gap-1">
            <div className="w-[22px] h-[14px] bg-white/5 rounded" />
            <div className="h-3 bg-white/5 rounded w-8" />
          </div>
          <div className="flex items-center gap-2">
            <div className="w-[11px] h-[11px] bg-white/5 rounded" />
            <div className="w-[11px] h-[11px] bg-white/5 rounded" />
          </div>
        </div>
      </div>

      {/* Third div: Market section (odds) - always 3 columns to match LiveCalendarMarket */}
      <div className="flex min-w-[315px] h-full gap-[2px] relative z-0">
        {[1, 2, 3].map((index) => (
          <div key={index} className="flex w-full h-full items-center justify-center bg-white/10 rounded">
            <div className="h-3 bg-white/5 rounded w-10" />
          </div>
        ))}
      </div>
    </div>
  );
};

const LiveCalendarMobileEventSkeleton: FunctionComponent = () => {
  return (
    <div className="flex w-full min-h-[56px] my-[3px] rounded-[4px] overflow-hidden relative">
      {/* Flowing white opacity overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.08) 25%, rgba(255, 255, 255, 0.12) 50%, rgba(255, 255, 255, 0.08) 75%, transparent 100%)',
          backgroundSize: '300% 100%',
          animation: 'flow 5s linear infinite'
        }}
      />
      
      <div className="flex flex-col items-center gap-[2px] w-full h-full cursor-pointer relative z-0">
        {/* First div: Team names and market odds */}
        <div className="flex items-center bg-white/10 w-full h-full cursor-pointer relative z-0">
          {/* Team names section */}
          <div className="flex flex-col w-full min-w-0 relative z-0">
            <div className="h-3 bg-white/5 rounded w-3/4 mx-2 mt-2" />
            <div className="h-3 bg-white/5 rounded w-2/3 mx-2 mb-2" />
          </div>
          {/* Market odds section */}
          <div className="flex w-full h-full gap-[2px] relative z-0">
            {[1, 2, 3].map((index) => (
              <div key={index} className="flex w-full h-full items-center justify-center bg-white/10 rounded relative z-0">
                <div className="h-3 bg-white/5 rounded w-8" />
              </div>
            ))}
          </div>
        </div>
        
        {/* Second div: Sport icon, time, flag, icons, and market count */}
        <div className="flex items-center w-full bg-white/10 justify-between px-2 h-full min-w-0 relative z-0">
          {/* Left section: Sport icon and time */}
          <div className="flex w-full justify-start items-center gap-2 p-2 px-0 h-full relative z-0">
            <div className="w-[16px] h-[16px] bg-white/5 rounded" />
            <div className="flex items-center gap-1">
              <div className="w-[14px] h-[14px] bg-white/5 rounded" />
              <div className="h-3 bg-white/5 rounded w-10" />
            </div>
          </div>
          
          {/* Right section: Flag, icons, and market count */}
          <div className="flex w-full justify-end items-center gap-[2px] p-2 px-0 h-full relative z-0">
            <div className="flex items-center gap-2">
              <div className="w-[22px] h-[14px] bg-white/5 rounded" />
              <div className="w-[1px] h-[14px] bg-white/60 rounded-full" />
              <div className="w-[11px] h-[11px] bg-white/5 rounded" />
              <div className="w-[1px] h-[14px] bg-white/60 rounded-full" />
              <div className="w-[11px] h-[11px] bg-white/5 rounded" />
              <div className="w-[1px] h-[14px] bg-white/60 rounded-full" />
              <div className="h-3 bg-white/5 rounded w-6" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const LiveCalendarLoader: FunctionComponent<LiveCalendarLoaderProps> = ({
  eventsCount = 4
}) => {
  return (
    <div className="flex flex-col w-full gap-[2px]">
      <style>{`
        @keyframes flow {
          0% {
            background-position: -300% 0;
          }
          100% {
            background-position: 300% 0;
          }
        }
      `}</style>
      {Array.from({ length: eventsCount }).map((_, index) => (
        isMobile.value ? (
          <LiveCalendarMobileEventSkeleton key={index} />
        ) : (
          <LiveCalendarEventSkeleton key={index} />
        )
      ))}
    </div>
  );
};

