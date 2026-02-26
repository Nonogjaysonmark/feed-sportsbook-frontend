import { instance } from "./instance";
import { tEvent } from "@/types/tEvent";

export const apiGetMatchData = async (eventId: number) => {
  const response = await instance.get<tEvent>(
    `/cybet/matches/MatchDetails?id=${eventId}`,
  );
  return response.data;
};
