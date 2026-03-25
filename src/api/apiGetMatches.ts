import {
  Sport,
  Region,
  Competition,
  Participant,
  Live,
  Market,
} from "@/shared/utils/types";
import { instance } from "./instance";
import qs from "qs";
import { tEvent } from "@/types/tEvent";

export type MatchesResponse = {
  data: tEvent[];
};

export const apiGetMatches = async (eventIds: number[]) => {
  const ids = [...new Set(eventIds)]
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id) && id > 0);
  if (ids.length === 0) {
    return [];
  }

  const query = new URLSearchParams();
  query.append("ids", ids.join(","));

  const response = await instance.get<MatchesResponse>(
    // `/cybet/matches/Matches?${query.toString()}`,
    `/cybet/matches/MatchesMarkets?${query.toString()}`,
  );
  return response.data.data;
};
