import { PreMatchPanel } from "@/app/components/Specials/preMatchPanel";
import { PopularMatches } from "@/app/components/Specials/PopularMatches";
import { UpcomingMatches } from "@/app/components/Specials/UpcomingMatches";
import { StarPlayers } from "@/app/components/StarPlayers";
import { FunctionComponent } from "preact";

export const HomePage: FunctionComponent = () => {
  return (
    <div className="flex w-full flex-col gap-4">
      <PreMatchPanel />
      {/* <PopularMatches /> */}
      {/* <StarPlayers /> */}
      {/* <UpcomingMatches /> */}
    </div>
  );
};
