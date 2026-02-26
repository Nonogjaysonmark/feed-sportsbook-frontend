import { isEmpty } from "@/helpers/isEmpty";
import { instance } from "./instance";

export type tSummaryEventResponse = {
  id: number;
  status: string;
  startDate: number;
  type: 1 | 2;
  outright: boolean;
};

export type tLiveSportResponse = {
  [sportName: string]: {
    [regionName: string]: {
      [leagueName: string]: {
        [eventId: number]: {
          id: number;
          status: string;
          startDate: number;
          type: 1 | 2;
          outright: boolean;
        };
      };
    };
  };
};

export type tLiveConfigResponse = {
  sportSlug: string;
  order: number;
  regions: {
    regionSlug: string;
    order: number;
    leagues: {
      leagueSlug: string;
      order: number;
    }[];
  }[];
  selectedMarkets: string[]; // market slugs
}[];

type tLiveSidebarResponse = {
  config: tLiveConfigResponse;
  data: tLiveSportResponse[];
};

export type tLiveSidebarData = {
  config: {
    sportSlug: string;
    order: number;
    regions: {
      regionSlug: string;
      order: number;
      leagues: {
        leagueSlug: string;
        order: number;
      }[];
    }[];
    selectedMarkets: string[]; // market slugs
  }[];

  data: {
    [sportName: string]: {
      [regionName: string]: {
        [leagueName: string]: {
          [eventId: number]: {
            id: number;
            status: string;
            startDate: number;
            type: 1 | 2;
            outright: boolean;
          };
        };
      };
    };
  };
};

export const apiGetLiveSidebar = async () => {
  const response = await instance.get<tLiveSidebarResponse>(`/cybet/matches/InPlay`);

  const config = [...response.data.config].sort((a, b) => a.order - b.order);
  for (const s of config) {
    s.regions = [...s.regions].sort((a, b) => a.order - b.order);
    for (const r of s.regions) {
      r.leagues = [...r.leagues].sort((a, b) => a.order - b.order);
    }
  }

  const resData = response.data.data[0];
  for (const sport in resData) {
    const SportObj = resData[sport];
    if (!SportObj) {
      delete resData[sport];
      continue;
    }
    for (const region in SportObj) {
      const regionObj = SportObj[region];
      if (region === "Esoccer" || !region) {
        delete SportObj[region];
        continue;
      }
      for (const league in regionObj) {
        const leagueObj = regionObj[league];
        if (!leagueObj) {
          delete regionObj[league];
          continue;
        }
        if (isEmpty(leagueObj)) {
          delete regionObj[league];
        }
      }

      if (isEmpty(regionObj)) {
        delete SportObj[region];
      }
    }

    if (isEmpty(SportObj)) {
      delete resData[sport];
    }
  }

  return {
    config: config,
    data: resData,
  };
};
