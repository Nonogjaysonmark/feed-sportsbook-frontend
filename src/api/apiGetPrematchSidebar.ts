import { instance } from "./instance";
import { apiGetMarketsDetails } from "./apiGetMarketsDetails";
import { tMarket } from "@/types/tMarket";
import { parse } from "path";
import { outRightSummarySports } from "@/state/summarySports";
import { tParticipant } from "@/types/tEvent";
import { isEmpty } from "@/helpers/isEmpty";
import { count } from "console";

export type tSummaryEventResponse = {
  id: number;
  status: string;
  startDate: number;
  type: 1 | 2;
  outright: boolean;
};

export type tSportResponse = {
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

export type tConfigResponse = {
  sport: string;
  order: number;
  regions: {
    region: string;
    order: number;
    leagues: {
      league: string;
      order: number;
    }[];
  }[];
  markets: {
    market: string;
    order: number;
  }[]; // market slugs
}[];

type tSidebarResponse = {
  config: tConfigResponse;
  data: tSportResponse[];
};

export type tPrematchSidebarData = {
  config: {
    sport: string;
    order: number;
    regions: {
      region: string;
      order: number;
      leagues: {
        league: string;
        order: number;
      }[];
    }[];
    markets: {
      market: string;
      order: number;
    }[]; // market slugs
  }[];

  data: {
    [sportName: string]: {
      [regionName: string]: {
        [leagueName: string]: {
          [eventId: number]: {
            id: number;
            status: string;
            participants?: tParticipant[];
            startDate: number;
            outright: boolean;
            type?: 1 | 2;
          };
        };
      };
    };
  };
  counts: tCounts;
  permatchTotalCount: number;
};

export type tCountTree = {
  total: number;
  regions?: {
    [regionName: string]: {
      total: number;
      leagues: {
        [leagueName: string]: number; // match count in that league
      };
    };
  };
};

export type tCounts = {
  [sportName: string]: tCountTree;
};

export const apiGetPrematchSidebar = async () => {
  const response = await instance.get<tSidebarResponse>(`/cybet/matches/PreMatch`);

  const config = [...response.data.config].sort((a, b) => a.order - b.order);
  for (const s of config) {
    s.regions = [...s.regions].sort((a, b) => a.order - b.order);
    for (const r of s.regions) {
      r.leagues = [...r.leagues].sort((a, b) => a.order - b.order);
    }
  }

  const resData = response.data.data[0];
  const outrights: any = {};
  const counts: tCounts = {};

  for (const sport in resData) {
    const sportObj = resData[sport];
    if (!sportObj) {
      delete resData[sport];
      continue;
    }

    let sportTotal = 0;

    for (const region in sportObj) {
      const regionObj = sportObj[region];
      if (!regionObj) {
        delete sportObj[region];
        continue;
      }

      let regionTotal = 0;
      const leagueCounts: Record<string, number> = {};

      for (const league in regionObj) {
        const leagueObj = regionObj[league];
        if (!leagueObj) {
          delete regionObj[league];
          continue;
        }

        // remove outrights (same as you already do)
        for (const eventIdStr in leagueObj) {
          const id = Number(eventIdStr);
          const ev = leagueObj[id];
          if (ev?.outright === true) {
            outrights[sport] ??= {};
            outrights[sport][region] ??= {};
            outrights[sport][region][league] ??= {};
            outrights[sport][region][league][id] = ev;
            delete leagueObj[id];
          }
        }

        if (isEmpty(leagueObj)) {
          delete regionObj[league];
          continue;
        }

        const leagueTotal = Object.keys(leagueObj).length;
        leagueCounts[league] = leagueTotal;
        regionTotal += leagueTotal;
      }

      if (isEmpty(regionObj)) {
        delete sportObj[region];
        continue;
      }

      // write region counts (only if region still exists)
      counts[sport] ??= { total: 0, regions: {} };
      counts[sport].regions![region] = {
        total: regionTotal,
        leagues: leagueCounts,
      };

      sportTotal += regionTotal;
    }

    if (isEmpty(sportObj)) {
      delete resData[sport];
      delete counts[sport];
      continue;
    }

    // write sport total (only if sport still exists)
    counts[sport] ??= { total: 0, regions: {} };
    counts[sport].total = sportTotal;

    // // optional cleanup if sport ended up with no regions in counts
    // if (!counts[sport].regions || Object.keys(counts[sport].regions!).length === 0) {
    //   delete counts[sport];
    // }
  }
  outRightSummarySports.value = outrights;
  outRightSummarySports.value = { ...outRightSummarySports.value };
  return {
    config: config,
    data: resData,
    counts: counts,
    permatchTotalCount: Object.values(counts).reduce((acc, curr) => acc + curr.total, 0),
  };
};
