import { Market as MarketType, Odd } from "@/shared/utils/types";
import { FunctionComponent } from "preact";
import {
  handleClickOdd,
  isSelected,
} from "@/app/components/MatchesBoard/components/Match/Market";
import { isMobile } from "@/state/isMobile";
import { tEvent, tOdd } from "@/types/tEvent";
import { storeState } from "@/state/storeState";
import { Signal } from "@preact/signals";

interface LiveCalendarMarketProps {
  market: string;
  eventId: number;
}

export const LiveCalendarMarket: FunctionComponent<LiveCalendarMarketProps> = ({
  market,
  eventId,
}) => {
  console.log("eventId", eventId, market);
  const event = storeState.value[eventId]?.value;
  const isWinner = market === "winner";
  const MarketData = Object.values(event?.markets || {}).find((m) => {
    const name = (m?.value?.name || "").toLowerCase();
    // console.log("name", name, market);
    if (market === "handicap")
      return name.includes("handicap") && !name.includes("3-");
    if (!isWinner) return name.includes(market.toLowerCase());
    return ["winner", "match result"].some((s) => name.includes(s));
  });
  console.log("MarketData", MarketData?.value?.name);
  const column = MarketData?.value?.properties?.column || 3;
  const isTwoColumn = column === 2;
  const oddsIdList = MarketData?.value?.odds.oddIdList || [];
  const odd1 = (MarketData?.value?.odds[oddsIdList[0]] as Signal<tOdd>)?.value;
  const odd2 = (MarketData?.value?.odds[oddsIdList[1]] as Signal<tOdd>)?.value;
  const odd3 = (MarketData?.value?.odds[oddsIdList[2]] as Signal<tOdd>)?.value;

  return (
    <div className="flex gap-2 h-[36px] w-full items-center cursor-pointer">
      <div
        className={`flex w-full min-h-full rounded-[8px] border-[1px] border-[var(--border-color-dark)] items-center justify-center group ${!isMobile.value && "hover:bg-black/10 transition-colors"} ${isSelected(odd1?.properties?.uuid || "") ? "bg-[var(--primary-color)]" : "bg-[var(--sub-element-secondary-dark)]"}`}
        onClick={() =>
          odd1 &&
          handleClickOdd({
            eventId: event.id,
            marketId: MarketData?.value?.id || "",
            marketName: MarketData?.value?.name || "",
            participants: event.participants || [],
            startDate: event.startDate || 0,
            oddId: odd1?.properties?.uuid || "",
            oddName: odd1?.name || "",
            sportSlug: event.sport || "",
          })
        }
      >
        <span
          className={`text-[12px] ${isSelected(odd1?.properties?.uuid || "") ? "text-white" : "text-[var(--primary-color)]"}`}
        >
          {odd1?.value || "-"}
        </span>
      </div>

      {isWinner &&
        (isTwoColumn ? (
          <div className="flex w-full min-h-full items-center justify-center bg-[var(--sub-element-secondary-dark)]">
            <span className={`text-[12px] text-[var(--primary-color)]`}>-</span>
          </div>
        ) : (
          <div
            className={`flex w-full min-h-full items-center rounded-[8px] border-[1px] border-[var(--border-color-dark)] justify-center group ${!isMobile.value && "hover:bg-black/10 transition-colors"} ${isSelected(odd2?.properties?.uuid || "") ? "bg-[var(--primary-color)]" : "bg-[var(--sub-element-secondary-dark)]"}`}
            onClick={() =>
              odd2 &&
              handleClickOdd({
                eventId: event.id,
                marketId: MarketData?.value?.id || "",
                marketName: MarketData?.value?.name || "",
                participants: event.participants || [],
                startDate: event.startDate || 0,
                oddId: odd2.properties.uuid,
                oddName: odd2?.name || "",
                sportSlug: event.sport || "",
              })
            }
          >
            <span
              className={`text-[12px] ${isSelected(odd2?.properties?.uuid || "") ? "text-white" : "text-[var(--primary-color)]"}`}
            >
              {odd2?.value || "-"}
            </span>
          </div>
        ))}

      <div
        className={`flex w-full min-h-full items-center rounded-[8px] border-[1px] border-[var(--border-color-dark)] justify-center group ${!isMobile.value && "hover:bg-black/10 transition-colors"} ${isSelected((isTwoColumn ? odd2 : odd3)?.properties.uuid || "") ? "bg-[var(--primary-color)]" : "bg-[var(--sub-element-secondary-dark)]"}`}
        onClick={() =>
          (isTwoColumn ? odd2 : odd3) &&
          handleClickOdd({
            eventId: event.id,
            marketId: MarketData?.value?.id || "",
            marketName: MarketData?.value?.name || "",
            participants: event.participants || [],
            startDate: event.startDate || 0,
            oddId: (isTwoColumn ? odd2 : odd3)?.properties.uuid || "",
            oddName: (isTwoColumn ? odd2 : odd3)?.name || "",
            sportSlug: event.sport || "",
          })
        }
      >
        <span
          className={`text-[12px] ${isSelected((isTwoColumn ? odd2 : odd3)?.properties?.uuid || "") ? "text-white" : "text-[var(--primary-color)]"}`}
        >
          {(isTwoColumn ? odd2 : odd3)?.value || "-"}
        </span>
      </div>
    </div>
  );
};
