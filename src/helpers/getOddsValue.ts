import { Odd } from "@/shared/utils/types";
import { storeState } from "@/state/storeState";
import { tOdd } from "@/types/tEvent";

export const getOddsValue = (
  eventId: number,
  marketId: string,
  oddId: string,
): number => {
  const odd = storeState.value[eventId]?.value.markets[marketId]?.odds[oddId];
  // Return the value if it exists, or fallback to 0
  return odd ? (odd as tOdd).value || 0 : 0;
};
