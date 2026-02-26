import { Live } from "@/shared/utils/types";

export type tOdd = {
  id: string;
  value: number;
  status: string;
  mv: number;
  name: string;
  properties: {
    e?: string;
    o?: string;
    h?: string;
    uuid: string;
  };
};

export type tMarket = {
  id: string;
  status: string;
  name: string;
  properties: {
    column: number;
    groups: number[];
    id: number;
    name_template: string;
    numbers: number[];
    sort: number;
    uui_name: string;
    category: string;
    betradar_id: number;
  };
  odds: {
    id: string;
    value: number;
    status: string;
    mv: number;
    name: string;
    properties: {
      e?: string;
      o?: string;
      h?: string;
      uuid: string;
    };
  }[];
};

export type tEvent = {
  id: number;
  sport?: string;
  region?: string;
  league?: string;
  providerId: number;
  type: 1 | 2;
  startDate: number;
  status: string;
  participants: tParticipant[];
  sportRadarId: number;
  racing: boolean;
  outright: boolean;
  live?: Live[] | {}[];
  uc: number;
  markets: tMarket[];
  marketTotalCount?: number;
};

export type tParticipant = {
  name: string | null;
  home?: boolean;
};
