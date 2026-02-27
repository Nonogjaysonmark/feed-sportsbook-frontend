import { LiveMatchesPanel } from "@/app/components/Specials/LiveMatchesPanel";
import { PopularMatches } from "@/app/components/Specials/PopularMatches";
import { UpcomingMatches } from "@/app/components/Specials/UpcomingMatches";
import { StarPlayers } from "@/app/components/StarPlayers";
import { FunctionComponent } from "preact";

export const HomePage: FunctionComponent = () => {
  return (
    <div className="flex w-full flex-col gap-4">
      <LiveMatchesPanel />
      <PopularMatches />
      {/* <StarPlayers /> */}
      {/* <UpcomingMatches /> */}
    </div>
  );
};
