import { FunctionComponent } from "preact";
import { Match } from "@/app/components/MatchesBoard/components/Match";
import { useState } from "preact/hooks";
import { MarketInfoType } from "@/shared/utils/Market";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";

interface DailyMatchesProps {
  events: number[];
  marketSlug?: string;
  singleColumn?: boolean;
  theme: "dark" | "light";
  allowAutoSelect?: boolean;
  isLive?: boolean;
}

export const MatchesGroup: FunctionComponent<DailyMatchesProps> = ({
  events,
  marketSlug,
  singleColumn,
  theme = "light",
  allowAutoSelect = false,
  isLive = false,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const selectedMarketSlug = marketSlug || "match-result";
  return (
    <div
      className={`flex flex-col mt-[2px] rounded-[8px] overflow-hidden border-[1px] w-full ${theme === "dark" ? "border-white/5 bg-[var(--background-element-dark)]" : "bg-[var(--background-element)] border-black/5"}`}
    >
      {events?.map((eventId) => (
        <Match
          key={eventId}
          eventId={eventId}
          theme={theme || "light"}
          marketSlug={selectedMarketSlug}
          allowAutoSelect={allowAutoSelect}
          isLive={isLive}
        />
      ))}
    </div>
  );
};
