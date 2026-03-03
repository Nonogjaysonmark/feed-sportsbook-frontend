import { FunctionComponent } from "preact";
import {
  handleClickOdd,
  isSelected,
} from "@/app/components/MatchesBoard/components/Match/Market";
import { isMobile } from "@/state/isMobile";
import { tOdd } from "@/types/tEvent";
import { storeState } from "@/state/storeState";
import { Signal } from "@preact/signals";
import { getOddsValue } from "@/helpers/getOddsValue";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";

interface LiveCalendarMarketProps {
  market: string;
  eventId: number;
}

export const LiveCalendarMarket: FunctionComponent<LiveCalendarMarketProps> = ({
  market,
  eventId,
}) => {
  const event = storeState.value[eventId]?.value;
  const isWinner = market === "winner";
  const MarketData = Object.values(event?.markets || {}).find((m) => {
    const name = (m?.value?.name || "").toLowerCase();
    if (market === "handicap")
      return name.includes("handicap") && !name.includes("3-");
    if (!isWinner) return name.includes(market.toLowerCase());
    return ["winner", "match result"].some((s) => name.includes(s));
  });
  const column = MarketData?.value?.properties?.column || 3;
  const isTwoColumn = column === 2;
  const oddsIdList = MarketData?.value?.odds.oddIdList || [];
  const odd1 = (MarketData?.value?.odds[oddsIdList[0]] as Signal<tOdd>)?.value;
  const odd2 = (MarketData?.value?.odds[oddsIdList[1]] as Signal<tOdd>)?.value;
  const odd3 = (MarketData?.value?.odds[oddsIdList[2]] as Signal<tOdd>)?.value;
  const value1 = getOddsValue(
    event.id,
    MarketData?.value?.id || "",
    oddsIdList[0],
  );
  const value2 = getOddsValue(
    event.id,
    MarketData?.value?.id || "",
    oddsIdList[1],
  );
  const value3 = getOddsValue(
    event.id,
    MarketData?.value?.id || "",
    oddsIdList[2],
  );

  return (
    <div className="flex gap-2 h-[36px] w-full items-center cursor-pointer">
      <div
        className={`flex w-full min-h-full rounded-[8px] border-[1px] border-[var(--border-color-dark)] items-center justify-center group ${!isMobile.value && "hover:bg-[var(--primary-color)] transition-colors"} ${isSelected(odd1?.properties?.uuid || "") ? "bg-[var(--primary-color)]" : "bg-[var(--sub-element-secondary-dark)]"}`}
        onClick={() =>
          value1 !== -1 &&
          value1 !== 0 &&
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
          className={`text-[12px] ${isSelected(odd1?.properties?.uuid || "") ? "text-white" : "text-[var(--primary-color)] group-hover:text-white"}`}
        >
          {value1 === -1 ? (
            "-"
          ) : value1 === 0 ? (
            <img
              src={`${BASE_ASSET_PUBLIC_URL}/icons/lock.png`}
              className="w-[16px] h-[16px] brightness-0 invert"
              alt="lock"
            />
          ) : (
            odd1?.value || "-"
          )}
        </span>
      </div>

      {isWinner &&
        (isTwoColumn ? (
          <div className="flex w-full min-h-full border-[1px] border-[var(--border-color-dark)] rounded-[8px] items-center justify-center bg-[var(--sub-element-secondary-dark)]">
            <span className={`text-[12px] text-[var(--primary-color)]`}>-</span>
          </div>
        ) : (
          <div
            className={`flex w-full min-h-full items-center rounded-[8px] border-[1px] border-[var(--border-color-dark)] justify-center group ${!isMobile.value && "hover:bg-[var(--primary-color)] transition-colors"} ${isSelected(odd2?.properties?.uuid || "") ? "bg-[var(--primary-color)]" : "bg-[var(--sub-element-secondary-dark)]"}`}
            onClick={() => {
              console.log(
                "odd2",
                odd2,
                "value2",
                value2,
                "odd2 status",
                odd2?.status,
              );
              value2 !== -1 &&
                value2 !== 0 &&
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
                });
            }}
          >
            <span
              className={`text-[12px] ${isSelected(odd2?.properties?.uuid || "") ? "text-white" : "text-[var(--primary-color)] group-hover:text-white"}`}
            >
              {value2 === -1 ? (
                "-"
              ) : value2 === 0 ? (
                <img
                  src={`${BASE_ASSET_PUBLIC_URL}/icons/lock.png`}
                  className="w-[16px] h-[16px] brightness-0 invert"
                  alt="lock"
                />
              ) : (
                odd2?.value || "-"
              )}
            </span>
          </div>
        ))}

      {(() => {
        const odd = isTwoColumn ? odd2 : odd3;
        const value = isTwoColumn ? value2 : value3;
        return (
          <div
            className={`flex w-full min-h-full items-center rounded-[8px] border-[1px] border-[var(--border-color-dark)] justify-center group ${!isMobile.value && "hover:bg-[var(--primary-color)] transition-colors"} ${isSelected((isTwoColumn ? odd2 : odd3)?.properties.uuid || "") ? "bg-[var(--primary-color)]" : "bg-[var(--sub-element-secondary-dark)]"}`}
            onClick={() => {
              const odd = isTwoColumn ? odd2 : odd3;
              const value = isTwoColumn ? value2 : value3;
              if (value !== -1 && value !== 0 && odd) {
                handleClickOdd({
                  eventId: event.id,
                  marketId: MarketData?.value?.id || "",
                  marketName: MarketData?.value?.name || "",
                  participants: event.participants || [],
                  startDate: event.startDate || 0,
                  oddId: odd.properties.uuid || "",
                  oddName: odd.name || "",
                  sportSlug: event.sport || "",
                });
              }
            }}
          >
            <span
              className={`text-[12px] ${isSelected(odd?.properties?.uuid || "") ? "text-white" : "text-[var(--primary-color)] group-hover:text-white"}`}
            >
              {value === -1 ? (
                "-"
              ) : value === 0 ? (
                <img
                  src={`${BASE_ASSET_PUBLIC_URL}/icons/lock.png`}
                  className="w-[16px] h-[16px] brightness-0 invert"
                  alt="lock"
                />
              ) : (
                odd?.value || "-"
              )}
            </span>
          </div>
        );
      })()}
    </div>
  );
};
