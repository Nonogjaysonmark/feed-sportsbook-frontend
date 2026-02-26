import { Live, Odd } from "@/shared/utils/types";
import { storeState } from "@/state/storeState";
import { tEvent } from "@/types/tEvent";
import {
  tEventModel,
  tMarketModel,
  tOddsModel,
} from "@/types/typesForSocket.ts/tEventModel";
import { signal } from "@preact/signals";

export const storeEvent = (event: tEvent) => {
  if (!event) return;
  if (!storeState.value[event.id]) {
    storeState.value[event.id] = signal<tEventModel>({} as tEventModel);
  }
  // console.log("----------Storing event---------", event.id, event);
  const markets: Record<string, tMarketModel> | [] = (
    event.markets ?? []
  ).reduce(
    (acc, market) => {
      const odds: tOddsModel = (market.odds ?? []).reduce(
        (oddAcc, odd) => {
          oddAcc.oddIdList.push(odd.id);
          oddAcc[odd.id] = odd;
          return oddAcc;
        },
        { oddIdList: [] } as tOddsModel,
      );
      acc[market.id] = {
        ...market,
        odds,
      };
      return acc;
    },
    {} as Record<string, tMarketModel>,
  );
  storeState.value[event.id].value = {
    ...event,
    sport: event.sport || "",
    region: event.region || "",
    league: event.league || "",
    participants: event.participants ?? [],
    type: event.type ?? 2,
    startDate: event.startDate ?? 0,
    marketTotalCount: event.marketTotalCount ?? 0,
    markets: {
      ...storeState.value[event.id].value.markets,
      ...markets,
    },
    live: (event.live ?? ({} as Live)) as Live,
  } as unknown as tEventModel;
  storeState.value = { ...storeState.value };
};
