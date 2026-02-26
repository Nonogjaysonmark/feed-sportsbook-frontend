import { instance } from "./instance";
import { tEvent } from "@/types/tEvent";

export type tMatchesBoardResponse = tEvent[];

export const apiGetMatchesBoard = async (sport: string, eventIds: number[]) => {
  const data = {
    sport: sport,
    eventIds: eventIds,
  };

  const response = await instance.post<tMatchesBoardResponse>(
    "/bff/event-view/pre-match/sidebar/matches",
    data,
  );
  return response.data;
};
