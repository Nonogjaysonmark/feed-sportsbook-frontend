import { tMarket, tParticipant } from "@/types/tEvent";
import { instance } from "../instance";

export type tUpcomingSportResponse = {
  [sportName: string]: {
    [regionName: string]: {
      [leagueName: string]: {
        [eventId: number]: {
          id: number;
          status: string;
          startDate: number;
          participants?: tParticipant[];
          outright: boolean;
          type?: 1 | 2;
        };
      };
    };
  };
};

export type tGetUpcomingEventIdsResponse = {
  out: tUpcomingSportResponse;
};

type tParam = {
  from?: number;
  to?: number;
};

type tFilters = {
  sport?: string[];
  includeLive?: number;
  includeMarket?: number;
  // competition?: string;
};

export const apiGetUpcomingMatches = async (
  {
    from,
    to,
  }: {
    from?: number;
    to?: number;
    sport?: string;
    region?: string;
    competition?: string;
    limit?: number;
    offset?: number;
  },
  filters?: tFilters,
) => {
  const body = {
    ...filters,
  };

  const response = await instance.get<tGetUpcomingEventIdsResponse>(
    `cybet/matches/upcoming-fixtures`,
    {
      params: {
        from: from?.toString() || "",
        to: to?.toString() || "",
      },
    },
  );

  return response.data.out;
};
