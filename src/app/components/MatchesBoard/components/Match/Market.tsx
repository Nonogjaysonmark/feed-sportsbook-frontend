import { FunctionComponent } from "preact";
import { Market as MarketType, Odd, Participant } from "@/shared/utils/types";
import { MarketInfoType } from "@/shared/utils/Market";
import { selectedBetType, selectedOdds } from "@/state/betState";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { isMobile } from "@/state/isMobile";
import { isBuilding } from "@/state/betState";
import { notify } from "@/shared/toast";
import { storeState } from "@/state/storeState";
import { tOdd, tParticipant } from "@/types/tEvent";

interface MarketProps {
  marketId: string;
  single?: boolean;
  marketType?: MarketInfoType;
  isHightFull?: boolean;
  eventId: number;
  theme?: "light" | "dark";
}

export const isSelected = (oddsId: string) => {
  return selectedOdds.value.some((odd) => odd.oddsId === oddsId);
};

export const handleClickOdd = ({
  oddId,
  oddName,
  eventId,
  marketId,
  marketName,
  participants,
  startDate,
  sportSlug,
}: {
  oddId: string;
  oddName: string;
  eventId: number;
  marketId: string;
  marketName: string;
  participants: tParticipant[];
  startDate: number;
  sportSlug: string;
}) => {
  const buildingOdds = selectedOdds.value.filter((odd) => odd.isBuilding);
  if (isBuilding.value) {
    if (buildingOdds.length > 0 && buildingOdds[0]?.eventId !== eventId) {
      notify("cannot be combined", "warning");
      return;
    }
  }

  const handleSelectOdd = (oddId: string, oddName: string) => {
    // when type is single or betbuilder, filter odd has same marketId and eventId
    if (
      selectedBetType.value !== "multi" &&
      selectedBetType.value !== "system" &&
      selectedOdds.value.some(
        (item) => item.marketId === marketId && item.eventId === eventId,
      )
    ) {
      selectedOdds.value = selectedOdds.value.filter(
        (item) => item.marketId !== marketId || item.eventId !== eventId,
      );
    }

    if (
      selectedBetType.value === "system" ||
      selectedBetType.value === "multi"
    ) {
      const nonBuildingOdds = selectedOdds.value.filter(
        (odd) => !odd.isBuilding,
      );
      // filter odd that eventid is same with current odd for system and multi bet type
      if (nonBuildingOdds.some((odd) => odd.eventId === eventId)) {
        const newNonBuildingOdds = nonBuildingOdds.filter(
          (odd) => odd.eventId !== eventId,
        );
        selectedOdds.value = [...buildingOdds, ...newNonBuildingOdds];
      } else if (
        // if bet type is system, can't select more than 2 odd from same sport
        selectedBetType.value === "system" &&
        nonBuildingOdds.filter((odd) => odd.sportSlug === sportSlug).length > 1
      ) {
        notify("same sport bets cannot be combined for systembet", "warning");
        return;
      }
    }
    selectedOdds.value = [
      ...selectedOdds.value,
      {
        oddsId: oddId || "",
        name: oddName,
        marketId: marketId,
        marketName: marketName,
        participants: participants,
        startDate: startDate,
        sportSlug: sportSlug,
        amount: 0,
        eventId: eventId,
        isBuilding: isBuilding.value,
        selectedBank: false,
      },
    ];
  };

  const handleDeselectOdd = (oddsId: string) => {
    selectedOdds.value = selectedOdds.value.filter(
      (odd) => odd.oddsId !== oddsId,
    );
  };

  if (isSelected(oddId)) {
    handleDeselectOdd(oddId || "");
  } else {
    handleSelectOdd(oddId, oddName);
  }
};

export const Market: FunctionComponent<MarketProps> = ({
  marketId,
  single,
  marketType,
  isHightFull = false,
  eventId,
  theme = "light",
}) => {
  const evSig = storeState.value[eventId];
  const event = evSig?.value;

  const market = event?.markets?.[marketId];
  const status = market?.status;
  const name = market?.name;
  const column = market?.properties?.column;
  const oddsIdList = market?.odds?.oddIdList ?? [];
  const odds = market?.odds ?? {};

  // console.log("render market", eventId, marketId, oddsIdList, odds);
  if (status === "deleted") {
    <div
      className={`flex w-full gap-[2px] ${isMobile.value ? "h-full" : "h-[34px]"}`}
    >
      <div className="flex w-full h-full bg-[var(--sub-element-secondary-dark)] border border-white/5 items-center justify-center rounded-[8px]">
        <span className="text-[var(--text-sub-color)] text-[12px]">
          markets not available
        </span>
      </div>
    </div>;
  }

  if (single) {
    return (
      <>
        <div
          className={`flex w-full gap-2 overflow-hidden ${
            isHightFull ? "h-full" : "h-[36px]"
          }`}
        >
          {Array.from({
            length: column === 3 ? 3 : 2,
          }).map((_, index) => {
            const odd = odds[oddsIdList?.[index] || ""] as tOdd | undefined;
            const uuid = odd?.properties?.uuid || "";
            const isSuspended = odd?.status === "suspended";
            const isDeleted = odd?.status === "deleted";

            if (isDeleted) {
              return (
                <div
                  key={index}
                  className={`flex items-center justify-center px-3 w-full rounded-[8px] h-[34px] ${theme === "dark" ? "text-[var(--text-basic-color-dark)] bg-[var(--sub-element-secondary-dark)] border border-[var(--border-color-dark)]" : "text-[var(--text-basic-color-light)] bg-[var(--sub-element-secondary)] border border-[var(--primary-border-color)]"}`}
                >
                  <span className="text-[12px] text-white/90">-</span>
                </div>
              );
            }

            if (isSuspended) {
              return (
                <div
                  key={index}
                  className={`flex items-center justify-center px-3 w-full rounded-[8px] h-[34px] ${theme === "dark" ? "text-[var(--text-basic-color-dark)] bg-[var(--sub-element-secondary-dark)] border border-[var(--border-color-dark)]" : "text-[var(--text-basic-color-light)] bg-[var(--sub-element-secondary)] border border-[var(--primary-border-color)]"}`}
                >
                  <img
                    src={`${BASE_ASSET_PUBLIC_URL}/icons/lock.png`}
                    className="w-[16px] h-[16px] brightness-0 invert"
                    alt="lock"
                  />
                </div>
              );
            }

            return (
              <div
                key={index}
                className={`relative flex-1 min-w-0 px-2 py-3 group rounded-[8px] flex items-center justify-between cursor-pointer ${
                  isMobile.value
                    ? ""
                    : "hover:bg-[var(--primary-color)] hover:text-white"
                } ${index > 0 ? "transition-colors" : ""} ${
                  isSelected(uuid)
                    ? "bg-[var(--primary-color)] text-white"
                    : `${theme === "dark" ? "text-[var(--text-basic-color-dark)] bg-[var(--sub-element-secondary-dark)] border border-[var(--border-color-dark)]" : "text-[var(--text-basic-color-light)] bg-[var(--sub-element-secondary)] border border-[var(--primary-border-color)]"} group-hover:text-white`
                }`}
                onClick={() =>
                  odd &&
                  handleClickOdd({
                    eventId: eventId || 0,
                    marketId: marketId || "",
                    marketName: name,
                    participants: event?.participants,
                    startDate: event?.startDate,
                    oddId: odd.properties.uuid || "",
                    oddName: odd.name || "",
                    sportSlug: event?.sport || "",
                  })
                }
              >
                <span
                  className={`min-w-0 truncate text-ellipsis overflow-hidden  ${
                    isSelected(uuid) ? "text-white" : "  group-hover:text-white"
                  }`}
                >
                  {marketType?.labels?.[index]
                    ? marketType.labels[index]
                    : odd?.name}
                </span>
                <span
                  className={`flex ${
                    isSelected(uuid)
                      ? ""
                      : `group-hover:text-white ${theme === "dark" ? "text-[var(--text-primary-color-dark)] " : ""}`
                  }`}
                >
                  {status !== "suspended" ? (
                    odd?.value || "-"
                  ) : (
                    <img
                      src={`${BASE_ASSET_PUBLIC_URL}/icons/lock.png`}
                      className="w-[16px] h-[16px] brightness-0 invert"
                      alt="lock"
                    />
                  )}
                </span>
                {odd?.mv === 1 && (
                  <span className="absolute odd-move-mark top-1 right-[2px] w-0 h-0 market-indicator-up border-solid border-t-0 border-r-[8px] border-b-[8px] border-l-0 border-t-transparent border-r-[#16C72E] border-b-[#000000] border-l-transparent bg-[linear-gradient(to_top_right,_#000000_0%,_#16C72E_100%)] [clip-path:polygon(0_0,_100%_0,_100%_100%)]" />
                )}
                {odd?.mv === -1 && (
                  <span className="absolute odd-move-mark bottom-1 right-[2px] w-0 h-0 market-indicator-down border-solid border-b-[8px] border-l-[8px] border-t-0 border-r-0 border-b-[#FF3449] border-l-transparent border-t-transparent border-r-[#000000] bg-[linear-gradient(to_top_right,_#000000_0%,_#FF3449_100%)]" />
                )}
              </div>
            );
          })}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="flex w-full text-[11px] gap-[3px] h-full items-center font-bold">
        {column === 2 ? (
          <>
            {Object.values(oddsIdList)
              ?.slice(0, 2)
              ?.map((oddId: string) => {
                const odd = odds[oddId] as tOdd;
                return (
                  <div
                    className={`relative group flex  w-full rounded-[8px] h-[34px] items-center justify-center cursor-pointer ${
                      isMobile.value
                        ? ""
                        : "hover:bg-[var(--primary-color)] hover:text-white transition-colors"
                    } ${
                      isSelected(oddId || "")
                        ? "bg-[var(--primary-color)] text-white"
                        : "bg-[var(--background-element)]"
                    }`}
                    onClick={() =>
                      marketId &&
                      handleClickOdd({
                        eventId: event?.id || 0,
                        marketId: marketId || "",
                        marketName: name,
                        participants: event?.participants,
                        startDate: event?.startDate,
                        oddId: odd.properties.uuid || "",
                        oddName: odd.name || "",
                        sportSlug: event?.sport || "",
                      })
                    }
                  >
                    <span
                      className={`truncate ${
                        isSelected(oddId || "")
                          ? "text-[var(--text-basic-color-dark)]"
                          : "text-[var(--text-primary-color)] group-hover:text-white"
                      }`}
                    >
                      {status !== "suspended" ? (
                        odds[oddId] || "-"
                      ) : (
                        <img
                          src={`${BASE_ASSET_PUBLIC_URL}/icons/lock.png`}
                          className="w-[16px] h-[16px] brightness-0 invert"
                        />
                      )}
                    </span>
                    {odd?.mv === 1 && (
                      <span
                        className="absolute odd-move-mark top-1 right-[2px] w-0 h-0 market-indicator-up"
                        style={{
                          borderStyle: "solid",
                          borderWidth: "0px 8px 8px 0px",
                          borderTopColor: "transparent",
                          borderRightColor: "#16C72E",
                          borderBottomColor: "#000000",
                          borderLeftColor: "transparent",
                          background:
                            "linear-gradient(to top right, #000000 0%, #16C72E 100%)",
                          clipPath: "polygon(0 0, 100% 0, 100% 100%)",
                        }}
                      ></span>
                    )}
                    {odd?.mv === -1 && (
                      <span
                        className="absolute odd-move-mark bottom-1 right-[2px] w-0 h-0 market-indicator-down"
                        style={{
                          borderStyle: "solid",
                          borderWidth: "0px 0px 8px 8px",
                          borderTopColor: "transparent",
                          borderRightColor: "#000000",
                          borderBottomColor: "#FF3449",
                          borderLeftColor: "transparent",
                          background:
                            "linear-gradient(to top right, #000000 0%, #FF3449 100%)",
                        }}
                      ></span>
                    )}
                  </div>
                );
              })}
          </>
        ) : (
          <>
            {Array.from({ length: 3 }).map((_, index) => {
              const oddId = oddsIdList?.[index];
              const odd = oddId ? (odds[oddId] as tOdd) : undefined;
              return (
                <div
                  key={index}
                  className={`relative group flex w-full rounded-[8px] h-[34px] py-3 items-center justify-center cursor-pointer ${
                    isMobile.value
                      ? ""
                      : "hover:bg-[var(--primary-color)] hover:text-white transition-colors"
                  } ${
                    odd && isSelected(odd.properties.uuid || "")
                      ? "bg-[var(--primary-color)] text-white hover:text-white"
                      : "bg-[var(--background-element)]"
                  }`}
                  onClick={() =>
                    odd &&
                    handleClickOdd({
                      eventId: event?.id || 0,
                      marketId: marketId || "",
                      marketName: name,
                      participants: event?.participants,
                      startDate: event?.startDate,
                      oddId: odd.properties.uuid || "",
                      oddName: odd.name || "",
                      sportSlug: event?.sport || "",
                    })
                  }
                >
                  <span
                    className={`truncate ${
                      odd && isSelected(odd.properties.uuid || "")
                        ? ""
                        : `${theme === "dark" ? "text-[var(--text-primary-color-dark)]" : "text-[var(--text-primary-color)]"} group-hover:text-white`
                    }`}
                  >
                    {odd && status !== "suspended" ? (
                      odd.value || "-"
                    ) : odd ? (
                      <img
                        src={`${BASE_ASSET_PUBLIC_URL}/icons/lock.png`}
                        className="w-[16px] h-[16px] brightness-0 invert"
                      />
                    ) : (
                      "-"
                    )}
                  </span>
                  {odd?.mv === 1 && (
                    <span
                      className="absolute odd-move-mark top-1 right-[2px] w-0 h-0 market-indicator-up"
                      style={{
                        borderStyle: "solid",
                        borderWidth: "0px 8px 8px 0px",
                        borderTopColor: "transparent",
                        borderRightColor: "#16C72E",
                        borderBottomColor: "#000000",
                        borderLeftColor: "transparent",
                        background:
                          "linear-gradient(to top right, #000000 0%, #16C72E 100%)",
                        clipPath: "polygon(0 0, 100% 0, 100% 100%)",
                      }}
                    ></span>
                  )}
                  {odd?.mv === -1 && (
                    <span
                      className="absolute odd-move-mark bottom-1 right-[2px] w-0 h-0 market-indicator-down"
                      style={{
                        borderStyle: "solid",
                        borderWidth: "0px 0px 8px 8px",
                        borderTopColor: "transparent",
                        borderRightColor: "#000000",
                        borderBottomColor: "#FF3449",
                        borderLeftColor: "transparent",
                        background:
                          "linear-gradient(to top right, #000000 0%, #FF3449 100%)",
                      }}
                    ></span>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
    </>
  );
};
