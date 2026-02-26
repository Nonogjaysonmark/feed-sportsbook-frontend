import { FunctionComponent } from "preact";
import { useState, useEffect, useRef } from "preact/hooks";
import { LiveSportsNavigation } from "@/app/components/Sidebar/components/LiveSportsNavigation";

export const LiveSidebar: FunctionComponent = () => {
  const [groupByRegions, setGroupByRegions] = useState<boolean>(false);
  const [isTimeFilterOpen, setIsTimeFilterOpen] = useState<boolean>(false);
  const timeFilterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        timeFilterRef.current &&
        !timeFilterRef.current.contains(event.target as Node)
      ) {
        setIsTimeFilterOpen(false);
      }
    };

    if (isTimeFilterOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isTimeFilterOpen]);

  return (
    <div className="flex flex-col min-h-0 w-full bg-[var(--background-element-dark)]">
      {/* Controls */}

      <div
        className="flex flex-col w-full flex-1 min-h-0 pr-[2px] rounded-[4px] gap-[2px] overflow-y-auto"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {/* {favoriteMatches.value.length > 0 && <FavoriteMatches />} */}

        <LiveSportsNavigation groupByRegions={groupByRegions} />
      </div>
    </div>
  );
};
