import { FunctionComponent } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import { BetItemType } from "@/shared/utils/bet";
import { BASE_ASSET_PUBLIC_URL, getAppConfig } from "@/shared/config/appConfig";
import {
  formatCurrency,
  formatDate,
  formatTime,
} from "@/shared/utils/formatters";
import {
  isRepeatConfirmOpen,
  selectedCashoutBetId,
  selectedCashoutOffer,
  selectedRepeatBet,
} from "@/state/betState";
import { HandleCashout } from "./HandleCashout";
import { isMobile } from "@/state/isMobile";
import { notify } from "@/shared/toast";
import { getCashoutOffer, CashoutOfferResponse } from "@/api/bet/cashout";
import Loader from "../Loading/Loader";
import { useTranslate } from "@/shared/i18n/i18n";
import { cashOutOfferState } from "@/state/betHistoryState";
import { loadedAllMatches } from "@/state/loadedAllMatches";
import { getTranslate, getTranslatedText } from "@/helpers/getTranslate";

interface BetComponentProps {
  bet: BetItemType;
  onCashoutSuccess?: () => void;
  isMyBet?: boolean;
}

export const BetComponent: FunctionComponent<BetComponentProps> = ({
  bet,
  onCashoutSuccess,
  isMyBet,
}) => {
  const { BASE_THEME } = import.meta.env;
  const { t } = useTranslate("betslip");
  const [showCashoutModal, setShowCashoutModal] = useState(false);
  // const [cashoutOffer, setCashoutOffer] = useState<CashoutOfferResponse | null>(
  //   null,
  // );
  const [loading, setLoading] = useState<boolean>(true);
  const [showDetail, setShowDetail] = useState<boolean>(false);

  const selectedOddsByLeg = useMemo(() => {
    return bet.legs.map((leg) => leg.odds.find((o) => o.selected) ?? null);
  }, [bet.legs]);

  const fetchCashoutOffer = async () => {
    try {
      if (cashOutOfferState.value[bet.betId]) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const offer = await getCashoutOffer(bet.betId);
      if (offer) {
        cashOutOfferState.value[bet.betId] = offer;
      } else {
        // notify("Failed to fetch cashout offer", "error", "x-circle", 2500);
      }
    } catch (error) {
      console.error("Error fetching cashout offer:", error);
      // notify("Error fetching cashout offer", "error", "x-circle", 2500);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // if (!loadedAllMatches.value) return;
    fetchCashoutOffer();
  }, [bet.betId, loadedAllMatches.value]);

  useEffect(() => {
    if (getAppConfig().lang === "en") return;
    const sourceTexts = new Set<string>();
    bet.legs?.forEach((leg) => {
      if (leg.league?.name) sourceTexts.add(leg.league.name);
      if (leg.market?.name) sourceTexts.add(leg.market.name);
      leg.participants?.forEach((p) => {
        const n = p?.name || p?.providerName;
        if (n) sourceTexts.add(n);
      });
    });
    selectedOddsByLeg.forEach((o) => {
      if (o?.name) sourceTexts.add(o.name);
    });
    if (sourceTexts.size) getTranslate([...sourceTexts]);
  }, [bet]);

  const handleCashoutClick = () => {
    if (bet.status === "pending" || bet.status === "partially_cashed_out") {
      // Set the selected bet ID in global state to show HandleCashout in sidebar
      selectedCashoutBetId.value = bet.betId;
      selectedCashoutOffer.value = cashOutOfferState.value[bet.betId] ?? null;
      setShowCashoutModal(true);
    }
  };

  const handleCashoutClose = () => {
    setShowCashoutModal(false);
  };

  const handleCashoutSuccess = () => {
    setShowCashoutModal(false);
    onCashoutSuccess?.();
  };

  const handleRepeatBet = async () => {
    selectedRepeatBet.value = bet;
    isRepeatConfirmOpen.value = true;
  };

  const handleEditBet = () => {};

  const handleCopyBetId = async () => {
    try {
      await navigator.clipboard.writeText(bet.betId);
      notify("Bet ID copied to clipboard", "success", "check2-circle", 2000);
      // You can add a toast notification here if needed
    } catch (err) {
      console.error("Failed to copy bet ID:", err);
    }
  };

  const getStatusIcon = () => {
    switch (bet.status) {
      case "won":
        return (
          <img
            src={`${BASE_ASSET_PUBLIC_URL}/icons/won.png`}
            alt="won"
            className="w-4 h-4"
          />
        );
      case "lost":
        return (
          <img
            src={`${BASE_ASSET_PUBLIC_URL}/icons/lost.png`}
            alt="lost"
            className="w-4 h-4"
          />
        );
      case "cashed_out":
      case "partially_cashed_out":
        return (
          <img
            src={`${BASE_ASSET_PUBLIC_URL}/icons/cashed-out.png`}
            alt="cashed_out"
            className="w-4 h-4"
          />
        );
      default:
        return (
          <img
            src={`${BASE_ASSET_PUBLIC_URL}/icons/pending.png`}
            alt="pending"
            className="w-4 h-4"
          />
        );
    }
  };

  const getStatusColor = () => {
    switch (bet.status) {
      case "won":
      case "cashed_out":
      case "partially_cashed_out":
        return "text-green-400";
      case "lost":
        return "text-red-400";
      default:
        return "text-[var(--primary-color)]";
    }
  };

  const getStatusText = () => {
    switch (bet.status) {
      case "won":
        return t("won");
      case "lost":
        return t("lost");
      case "cashed_out":
        return t("cashedOut");
      case "partially_cashed_out":
        return t("partiallyCashedOut");
      case "pending":
        return t("pending");
      default:
        return bet.status.charAt(0).toUpperCase() + bet.status.slice(1);
    }
  };

  const getOutcomeText = () => {
    if (bet.status === "pending" || bet.status === "unsettled") {
      return {
        label: t("possibleWin"),
        amount: bet.amount * bet.startingOdds,
      };
    } else if (bet.status === "won") {
      return {
        label: t("outcome"),
        amount: bet.amount * bet.startingOdds, // or bet.outcomeAmount if available
      };
    } else if (bet.status === "lost") {
      return {
        label: t("outcome"),
        amount: 0,
      };
    } else if (
      bet.status === "cashed_out" ||
      bet.status === "partially_cashed_out"
    ) {
      return {
        label: t("cashedOut"),
        amount: bet.cashoutAmount ?? 0,
      };
    }
    return {
      label: t("outcome"),
      amount: 0,
    };
  };

  const getTypeIcon = () => {
    switch (bet.betType) {
      case "single":
        return 1;
      case "multi":
        return (
          <img
            src={`${BASE_ASSET_PUBLIC_URL}/icons/multi.png`}
            alt="multi"
            className="w-4 h-4"
          />
        );
      case "system":
        return (
          <img
            src={`${BASE_ASSET_PUBLIC_URL}/icons/multi.png`}
            alt="multi"
            className="w-4 h-4"
          />
        );
      case "betbuilder":
        return (
          <img
            src={`${BASE_ASSET_PUBLIC_URL}/icons/multi.png`}
            alt="multi"
            className="w-4 h-4"
          />
        );
      default:
        return 1;
    }
  };

  // if (isMyBet) {
  //   const outcome = getOutcomeText();

  //   return (
  //     <>
  //       <div className={`w-full min-h-[68px] flex items-center bg-[var(--sub-element-color)] rounded-[4px] overflow-hidden gap-[1px]`}>
  //         {/* Date And ID Column */}
  //         <div className="w-[220px] h-full bg-white/15 p-2 flex gap-1">
  //           <div className="flex items-center justify-center">
  //             {getStatusIcon()}
  //           </div>
  //           <div className="flex flex-col gap-1">
  //             <div className="flex items-center gap-1">
  //               <span className="text-[12px] leading-full">
  //                 {formatDate(bet.placedAt)},{" "}
  //                 {formatTime(new Date(bet.placedAt).getTime())}
  //               </span>
  //             </div>
  //             <div className="flex items-center gap-1">
  //               <span className="text-[12px] leading-full">
  //                 ID: {bet.betId}
  //               </span>
  //               <button
  //                 onClick={handleCopyBetId}
  //                 className={`flex items-center justify-center transition-opacity cursor-pointer ${!isMobile.value ? "hover:opacity-80" : ""}`}
  //                 title={t("copyBetId")}
  //               >
  //                 <img
  //                   src={`${BASE_ASSET_PUBLIC_URL}/icons/save.png`}
  //                   alt={t("copy")}
  //                   className="w-3 h-3"
  //                 />
  //               </button>
  //             </div>
  //             <div className="flex items-center gap-1">
  //               <span
  //                 className={`text-[12px] font-medium leading-full uppercase ${getStatusColor()}`}
  //               >
  //                 {getStatusText()}
  //               </span>
  //             </div>
  //           </div>
  //         </div>

  //         {/* Bet Type Column */}
  //         <div
  //           className="w-[120px] h-full bg-white/15 p-2 flex items-center gap-2"
  //           style={{ height: "-webkit-fill-available" }}
  //         >
  //           <span className="w-5 h-5 flex items-center justify-center rounded-full border-[2px] text-[12px] border-white/70">
  //             {getTypeIcon()}
  //           </span>
  //           <span className="text-[12px]">{t(bet.betType)}</span>
  //         </div>

  //         {/* Stake Column */}
  //         <div
  //           className="w-[100px] h-full bg-white/15 items-center justify-center flex p-2"
  //           style={{ height: "-webkit-fill-available" }}
  //         >
  //           <span className="text-[12px]">{formatCurrency(bet.amount)}</span>
  //         </div>

  //         {/* Odds Column */}
  //         <div
  //           className="w-[100px] h-full bg-white/15 p-2 flex flex-col items-center justify-center"
  //           style={{ height: "-webkit-fill-available" }}
  //         >
  //           <span className="text-[10px]">{t("decimal")}</span>
  //           <span className="text-[var(--primary-color)] text-[12px] font-medium">
  //             {Number(bet.startingOdds).toFixed(2)}
  //           </span>
  //         </div>

  //         {/* Outcome Column */}
  //         <div
  //           className="w-[140px] h-full bg-white/15 p-2 flex flex-col items-center justify-center"
  //           style={{ height: "-webkit-fill-available" }}
  //         >
  //           <span className="text-[10px]">{outcome.label}</span>
  //           <span
  //             className={`text-[12px] font-medium ${bet.status === "lost" ? "" : "text-[var(--primary-color)]"}`}
  //           >
  //             {formatCurrency(outcome.amount)}
  //           </span>
  //         </div>

  //         {/* Actions Column */}
  //         <div
  //           className="w-[278px] h-full bg-white/15 p-2 flex items-center justify-center"
  //           style={{ height: "-webkit-fill-available" }}
  //         >
  //           {bet.status === "pending" ||
  //           bet.status === "partially_cashed_out" ? (
  //             <>
  //               {loading && (
  //                 <div className="absolute inset-0 flex items-center justify-center bg-white/5 rounded-[4px] z-10">
  //                   <Loader />
  //                 </div>
  //               )}
  //               <button
  //                 onClick={handleCashoutClick}
  //                 disabled={
  //                   !cashoutOffer?.canCashout ||
  //                   cashoutOffer?.availableCashout === 0 ||
  //                   loading
  //                 }
  //                 className={`flex items-center justify-between gap-2 bg-[var(--primary-color)] text-black px-3 py-1.5 rounded-[4px] transition-opacity cursor-pointer text-[11px] font-medium disabled:opacity-50 disabled:cursor-not-allowed ${!isMobile.value ? "hover:opacity-90" : ""}`}
  //               >
  //                 <span className="uppercase">{t("cashoutUpper")}</span>
  //                 <span className="text-black">
  //                   {formatCurrency(cashoutOffer?.availableCashout || 0)}
  //                 </span>
  //               </button>
  //             </>
  //           ) : (
  //             <div className="text-[11px]">-</div>
  //           )}
  //         </div>

  //         {/* Expander Column */}
  //         <button
  //           className="w-[40px] h-full bg-white/15 p-2 flex items-center justify-center"
  //           style={{ height: "-webkit-fill-available" }}
  //           onClick={() => setShowDetail(!showDetail)}
  //         >
  //           <img
  //             src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
  //             alt="expand"
  //             className={`w-4 h-4 transition-transform duration-300 ${showDetail ? "-rotate-90" : "rotate-90"}`}
  //           />
  //         </button>
  //       </div>
  //       {showDetail &&
  //         bet.legs.map((leg, i) => (
  //           <div className="w-full min-h-[68px] flex items-center justify-between bg-white/10 p-2 mt-[2px] rounded-[4px] overflow-hidden gap-[1px] text-[12px]">
  //             <div className="flex flex-col gap-[2px]">
  //               <span className="flex items-center">
  //                 {formatDate(bet.placedAt)},{" "}
  //                 {formatTime(new Date(bet.placedAt).getTime())}
  //               </span>
  //               <span className="flex items-center">{leg.league.name}</span>
  //               <div className="flex items-center gap-1">
  //                 <img
  //                   src={`${BASE_ASSET_PUBLIC_URL}/sportsicons/${leg.sport.name}.png`}
  //                   alt="sport"
  //                   className="w-4 h-4 brightness-0 invert"
  //                 />
  //                 <span className="flex items-center">
  //                   {leg.participants[0]?.name ||
  //                     leg.participants[0].providerName}{" "}
  //                   - {leg.participants[1]?.name || leg}
  //                 </span>
  //               </div>

  //               <span className="flex items-center text-[var(--primary-color)]">
  //                 {bet.status}
  //               </span>
  //             </div>
  //             <div className="flex flex-col items-end">
  //               <span className="flex ietms-cneter truncate">
  //                 {leg.market.name}
  //               </span>
  //               <span className="flex items-center">
  //                 {selectedOddsByLeg[i]?.name}
  //               </span>
  //               <span className="flex items-center">
  //                 {t("startOdds")}: {selectedOddsByLeg[i]?.value}
  //               </span>
  //               <span className="flex items-center text-[var(--primary-color)]">
  //                 {t("currentOdds")}: {selectedOddsByLeg[i]?.currentValue}
  //               </span>
  //             </div>
  //           </div>
  //         ))}

  //       {/* Cashout Modal */}
  //       {showCashoutModal && (
  //         <div
  //           className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 backdrop-blur-sm"
  //           onClick={(e) => {
  //             if (e.target === e.currentTarget) {
  //               handleCashoutClose();
  //             }
  //           }}
  //         >
  //           <div
  //             className="relative max-h-[90vh] overflow-y-auto"
  //             onClick={(e) => e.stopPropagation()}
  //           >
  //             <HandleCashout
  //               betId={bet.betId}
  //               onClose={handleCashoutClose}
  //               onSuccess={handleCashoutSuccess}
  //               cashoutOffer={cashoutOffer}
  //             />
  //           </div>
  //         </div>
  //       )}
  //     </>
  //   );
  // }

  return (
    <>
      <div
        className={`flex ${isMyBet ? "" : "flex-col"} w-full bg-[var(--sub-element-secondary-dark)] border-[1px] border-[var(--border-color-dark)] min-h-[200px] text-[11px] text-[var(--text-basic-color-dark)] rounded-[8px]  gap-2 p-3 overflow-hidden`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="flex items-center justify-center gap-2">
              <span className="w-5 h-5 flex items-center justify-center rounded-full border-[2px] text-[12px] border-[var(--background-element-light)]">
                {getTypeIcon()}
              </span>
              <div className="flex flex-col text-[11px]">
                <span>{t(bet.betType)}</span>
                <div className="flex items-center gap-1">
                  <span>ID: {bet.betId.split("_")[1] || bet.betId}</span>
                  <img
                    src={`${BASE_ASSET_PUBLIC_URL}/icons/save.png`}
                    alt={t("copy")}
                    className="w-3"
                    onClick={handleCopyBetId}
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col h-full items-end justify-center">
            <span className="text-[var(--primary-color)] uppercase">
              {getStatusText()}
            </span>
            <span>
              {formatDate(bet.placedAt)},{" "}
              {formatTime(new Date(bet.placedAt).getTime())}
            </span>
          </div>
        </div>
        {/* divider */}
        <div className="w-full h-[1px] bg-[var(--border-color-dark)]" />
        {/* bet legs */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span>{t("stakePlaceholder")}</span>
            <span>{formatCurrency(bet.amount)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>{t("oddsDecimal")}</span>
            <span className="text-[var(--primary-color)]">
              {Number(bet.startingOdds).toFixed(2)}
            </span>
          </div>
        </div>
        <div className="w-full h-[1px] bg-[var(--border-color-dark)]" />
        <div className="flex items-center justify-between w-full">
          <span>{t("possibleWin")}</span>
          <span className="text-[var(--primary-color)]">
            {formatCurrency(bet.amount * bet.startingOdds)}
          </span>
        </div>
        {(bet.status === "pending" ||
          bet.status === "partially_cashed_out") && (
          <>
            <button
              onClick={handleCashoutClick}
              disabled={
                loading ||
                !cashOutOfferState.value[bet.betId]?.canCashout ||
                cashOutOfferState.value[bet.betId]?.availableCashout === 0
              }
              className={`relative flex items-center justify-between w-full text-black px-3 py-2 rounded-[4px] transition-opacity cursor-pointer bg-[var(--primary-color)] disabled:opacity-50 disabled:cursor-not-allowed ${!isMobile.value ? "hover:opacity-90" : ""}`}
            >
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/5 rounded-[4px] z-10">
                  <Loader />
                </div>
              )}
              <span className="uppercase">{t("cashout")}</span>
              <span className="text-black">
                {formatCurrency(
                  cashOutOfferState.value[bet.betId]?.availableCashout ?? 0,
                )}
              </span>
            </button>
          </>
        )}
        {bet.status !== "pending" && bet.status !== "partially_cashed_out" && (
          <div className="flex items-center justify-between w-full bg-white/10 px-3 py-2 rounded-[4px]">
            <span className="uppercase">{t("cashout")}</span>
            <span className="">
              {formatCurrency(
                cashOutOfferState.value[bet.betId]?.availableCashout ?? 0,
              )}
            </span>
          </div>
        )}
        <div className="w-full h-[1px] bg-[var(--border-color-dark)]" />
        <button
          className="flex w-full px-3 py-2 pr-2 items-center justify-between rounded-[4px] border-[var(--border-color-dark)] border-[1px] text-[11px] transition-colors cursor-pointer bg-[var(--background-element)]"
          onClick={() => setShowDetail(!showDetail)}
        >
          <span className="uppercase">{t("betDetails")}</span>
          <span className="flex items-center gap-1">
            <span>{bet.legs.length || 1}</span>
            <img
              src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
              alt="arrow-right"
              className={`w-6 transition-transform duration-300 ${showDetail ? "-rotate-90" : "rotate-90"}`}
            />
          </span>
        </button>
        {showDetail &&
          bet.legs.map((leg, i) => (
            <div className="flex items-center bg-[var(--sub-element)] border-[1px] border-[var(--border-color-dark)] p-2 justify-between gap-[2px] w-full">
              <div className="flex flex-col gap-[2px]">
                <span className="flex items-center">
                  {formatDate(bet.placedAt)},{" "}
                  {formatTime(new Date(bet.placedAt).getTime())}
                </span>
                <span className="flex items-center">
                  {getTranslatedText(leg.league.name || "")}
                </span>
                <div className="flex items-center gap-1">
                  <img
                    src={`${BASE_ASSET_PUBLIC_URL}/sportsicons/${leg.sport.name}.png`}
                    alt="sport"
                    className="w-4 h-4 brightness-0 invert"
                  />
                  <span className="flex items-center">
                    {getTranslatedText(
                      leg.participants[0]?.name ||
                        leg.participants[0]?.providerName ||
                        "",
                    )}{" "}
                    -{" "}
                    {getTranslatedText(
                      leg.participants[1]?.name ||
                        leg.participants[1]?.providerName ||
                        "",
                    )}
                  </span>
                </div>

                <span className="flex items-center text-[var(--primary-color)]">
                  {bet.status}
                </span>
              </div>
              <div className="flex flex-col items-end">
                <span className="flex ietms-cneter truncate">
                  {getTranslatedText(leg.market.name || "")}
                </span>
                <span className="flex items-center">
                  {selectedOddsByLeg[i]?.name}
                </span>
                <span className="flex items-center">
                  {t("startOdds")}: {selectedOddsByLeg[i]?.value}
                </span>
                <span className="flex items-center text-[var(--primary-color)]">
                  {t("currentOdds")}: {selectedOddsByLeg[i]?.currentValue}
                </span>
              </div>
            </div>
          ))}
        {/* <div className="w-full h-[1px] bg-[var(--border-color-dark)]" /> */}
        {/* <div className="flex gap-3 items-center w-full">
          <span
            className={`flex items-center justify-center w-6 h-6 rounded-[4px] cursor-pointer bg-white/10 ${!isMobile.value ? "hover:bg-white/20" : ""}`}
            onClick={handleRepeatBet}
          >
            <img
              src={`${BASE_ASSET_PUBLIC_URL}/icons/repeat.png`}
              alt="repeat"
              className="w-4"
            />
          </span>
          <span
            className={`flex items-center justify-center w-6 h-6 rounded-[4px] cursor-pointer bg-white/10 ${!isMobile.value ? "hover:bg-white/20" : ""}`}
            onClick={handleEditBet}
          >
            <img
              src={`${BASE_ASSET_PUBLIC_URL}/icons/edit.png`}
              alt="edit"
              className="w-4"
            />
          </span>
        </div> */}
      </div>
      {/* Cashout Modal */}
      {showCashoutModal && (
        <div
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={(e) => {
            // Close modal when clicking on backdrop
            if (e.target === e.currentTarget) {
              handleCashoutClose();
            }
          }}
        >
          <div
            className={`relative ${isMobile.value ? "w-[100vw] h-[100vh] scrollbar-none" : "max-h-[90vh]"} overflow-y-auto`}
            onClick={(e) => e.stopPropagation()}
          >
            <HandleCashout
              betId={bet.betId}
              onClose={handleCashoutClose}
              onSuccess={handleCashoutSuccess}
              cashoutOffer={cashOutOfferState.value[bet.betId]}
            />
          </div>
        </div>
      )}
    </>
  );
};
