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

// export type LiveMatchType = {
//   eventId: number;
//   sportSlug?: string;
//   sport?: Sport;
//   regionSlug?: string;
//   region?: Region;
//   leagueSlug?: string;
//   league?: Competition;
//   participants: Participant[];
//   liveScore?: {
//     eventId: number;
//     createdAt: number;
//     live: Live;
//     updatedAt: number;
//   };
//   markets?: {
//     market: Market;
//     eventId: number;
//     slug?: string;
//     status?: string;
//   }[];
//   status?: string;
//   startDate?: number;
//   marketTotalCount?: number;
// };

export type MatchesResponse = {
  data: tEvent[];
};

export const apiGetMatches = async (eventIds: number[]) => {
  const query = new URLSearchParams();
  query.append("ids", eventIds.join(","));

  const response = await instance.get<MatchesResponse>(
    `/cybet/matches/Matches?${query.toString()}`,
  );
  return response.data.data;
};
