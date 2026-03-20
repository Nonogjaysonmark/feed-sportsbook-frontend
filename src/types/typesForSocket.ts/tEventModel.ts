import { League } from "@/shared/utils/summary";
import {
  Competition,
  Live,
  MarketProperties,
  Odd,
  Participant,
  Region,
  Sport,
} from "@/shared/utils/types";
import { OddProperties, OddStatus } from "@/shared/utils/types";
import { tParticipant } from "../tEvent";
import { Signal } from "@preact/signals";

export type tOddsModel = {
  oddIdList: string[]; // List of oddIds for this market, to maintain order of odds as provided by server
  [oddId: string]:
    | Signal<{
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
      }>
    | string[]; // oddId to Odd model mapping, plus the oddIdList
};

export type tOddSignal = Exclude<tOddsModel[string], string[]>;

export type tMarketModel = {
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
  odds: tOddsModel; // oddId to tOddModel
};

export type tEventModel = {
  id: number;
  sport: string;
  region: string;
  league: string;

  participants: tParticipant[];
  type: 1 | 2; // 1 for live, 2 for pre-match
  startDate: number; // timestamp
  status: string;
  sportRadarId: string;
  racing: boolean;
  outright: boolean;
  markets: Record<string, Signal<tMarketModel>>; //marketSlug to marketId (uuid)
  marketTotalCount?: number;
  live?: Live;
};

export type tBetOddsModel = {
  eId: number;
  mId: string;
  status: string;
  value: number;
  mv: number;
};

// export type tBetMarketModel = {
//   mStatus: Signal<string>;
//   [oddId: string]: Signal<tBetOddsModel | string>;
// };

// export type tBetEventModel = {
//   eStatus: Signal<string>;
//   [marketId: string]: Signal<tBetMarketModel | string>;
// };

// export type tOddsStoreModel = {
//   [eventId: number]: Signal<tBetEventModel>;
// };
