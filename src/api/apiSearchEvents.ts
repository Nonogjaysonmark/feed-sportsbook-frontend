import { tParticipant } from "@/types/tEvent";
import { instance } from "./instance";
import qs from "qs";

export type tSearchEvent = {
  eventId: number;
  sportSlug: string;
  regionSlug: string;
  leagueSlug: string;
  sport: {
    name: string;
    id: number;
  };
  region: {
    seqId: number;
    id: number;
    name: string;
    providerId: number;
    providerName: string;
  };
  league: {
    seqId: number;
    id: number;
    name: string;
    providerId: number;
    providerName: string;
  };
  participants: tParticipant[];
  sportRadarId: number;
  startDate: number;
  status: string;
  properties: {
    eventName: string;
    eventRound: string;
    eventType: number;
  };
};

type tSearchEventResponse = tSearchEvent[];

type tParam = {
  q?: string;
  limit?: number;
  offset?: number;
};

export const apiSearchEvents = async (params: tParam) => {
  const response = await instance.get<tSearchEventResponse>(
    `/cybet/matches/search-keyword?${qs.stringify(params)}`,
  );
  return response.data;
};
