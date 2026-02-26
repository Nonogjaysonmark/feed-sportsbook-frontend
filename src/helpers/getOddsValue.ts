import { storeState } from "@/state/storeState";
import { Signal } from "@preact/signals";

export const getOddsValue = (
  eventId: number,
  marketId: string,
  oddId: string,
): number => {
  const marketSig = storeState.value[eventId]?.value?.markets?.[marketId];
  const odds = marketSig?.value?.odds;
  const oddSig = odds?.[oddId];
  if (oddSig && typeof oddSig === "object" && "value" in oddSig) {
    return (oddSig as Signal<{ value: number }>).value?.value ?? 1;
  }
  return 1;
};
