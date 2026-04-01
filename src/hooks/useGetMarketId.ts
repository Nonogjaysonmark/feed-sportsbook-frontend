import { storeState } from "@/state/storeState";

export const useGetMarketId = (
  eventId: number,
  marketSlug?: string,
): string | undefined => {
  const event = storeState.value[eventId]?.value;
  const markets = event?.markets || [];
  const marketId =
    Object.values(markets).find((m) => m.value.name === marketSlug)?.value.id ??
    "";
  return marketId ?? undefined;
};
