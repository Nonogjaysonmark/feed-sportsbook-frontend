import { apiGetTeamLogoByArray } from "@/api/apiGetTeamLogoByArray";
import { teamlogosState } from "@/state/teamlogosState";

export const getTeamlogo = (sport: string, team: string) => {
  return teamlogosState.value[sport]?.[team] ?? null;
};

/** Fetch logos only for teams not already cached for this sport; merges into teamlogosState. */
export const getTeamlogosByArray = async (
  sport: string,
  teams: string[],
): Promise<void> => {
  const teamArray = teams?.filter(
    (team) => team && !teamlogosState.value[sport]?.[team],
  );
  if (teamArray.length === 0) return;

  const logos = await apiGetTeamLogoByArray(sport, teamArray);
  teamlogosState.value[sport] = { ...teamlogosState.value[sport], ...logos };
  teamlogosState.value = { ...teamlogosState.value };
};
