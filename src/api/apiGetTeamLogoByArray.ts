import { getAppConfig } from "@/shared/config/appConfig";
import { instance } from "./instance";

export const apiGetTeamLogoByArray = async (sport: string, teams: string[]) => {
  const response = await instance.post("cybet/matches/redis-logos", {
    sport: sport,
    participants: teams,
  });
  return response.data;
};
