import { Live, Participant } from "@/shared/utils/types";
import { instance } from "../instance";
import { tMarket, tParticipant } from "@/types/tEvent";

export type tGetPopularMatchesResponse = {
  sport: string;
  order: number;
  markets: any[];
  regions: {
    region: string;
    order: number;
    translations: Record<string, string>;
    matchCount: number;
    leagues: {
      league: string;
      order: number;
      translations: Record<string, string>;
      matchCount: number;
      matches: {
        eventId: number;
        matchInfo: {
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
            providerId: 196755;
            providerName: string;
          };
          participants: tParticipant[];
          sportRadarId: number;
          startDate: number;
          status: string;
          statsId: string;
          betGeniusId: number | null;
          virtualCourtId: string;
          racing: boolean;
          outright: boolean;
          lastFeedStm: number;
          providerId: number;
          properties: {
            eventName: string;
            eventRound: string;
            eventType: number;
          };
          uc: number;
          createdAt: string;
          updatedAt: string;
        };
        markets: tMarket[];
        backup: {
          eventId: number;
          createdAt: string;
          live: Live;
          updatedAt: string;
        }[];
        marketTotalCount: number;
      }[];
    }[];
  }[];
  translations: Record<string, string>;
  matchCount: number;
}[];

export const apiGetPopularMatches = async () => {
  const response = await instance.get<tGetPopularMatchesResponse>(
    `/bff/event-view/pre-match/popular-matches`,
  );

  return response.data;
};
