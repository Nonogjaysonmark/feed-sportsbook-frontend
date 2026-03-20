/** @jsxImportSource preact */
import { FunctionComponent } from "preact";
import { useEffect, useRef, useState, useCallback } from "preact/hooks";
import "@shoelace-style/shoelace/dist/components/dialog/dialog.js";
import "./cashout-dialog.css";
import {
  cashoutDialogOnSuccess,
  isOpenedCashoutDialog,
} from "@/state/isOpenedCashoutDialog";
import { selectedCashoutBetId, selectedCashoutOffer } from "@/state/betState";
import { cashOutOfferState } from "@/state/betHistoryState";
import { fullCashout, type CashoutOfferResponse } from "@/api/bet/cashout";
import { formatCurrency } from "@/shared/utils/formatters";
import { notify } from "@/shared/toast";
import { useTranslate } from "@/shared/i18n/i18n";

export const CashoutDialog: FunctionComponent = () => {
  const { t } = useTranslate("betslip");
  const { t: tCommon } = useTranslate("common");
  const dialogRef = useRef<any>(null);
  const [processing, setProcessing] = useState(false);

  const betId = selectedCashoutBetId.value;
  const offer: CashoutOfferResponse | null = betId
    ? (cashOutOfferState.value[betId] ?? selectedCashoutOffer.value)
    : null;

  const canAct = Boolean(offer?.canCashout);
  const available = offer?.availableCashout ?? 0;

  const resetDialogState = useCallback(() => {
    isOpenedCashoutDialog.value = false;
    selectedCashoutBetId.value = null;
    selectedCashoutOffer.value = null;
    cashoutDialogOnSuccess.value = null;
  }, []);

  const handleManualCashout = async () => {
    if (!betId || !offer || !offer.canCashout) {
      notify(
        "Cashout is not available for this bet",
        "error",
        "x-circle",
        2500,
      );
      return;
    }

    setProcessing(true);
    try {
      const response = await fullCashout(betId);
      if (response) {
        notify(
          `Cashout successful! Amount: ${formatCurrency(response.cashoutAmount)}`,
          "success",
          "check2-circle",
          3000,
        );
        cashoutDialogOnSuccess.value?.();
        resetDialogState();
        dialogRef.current?.hide();
      } else {
        notify("Cashout failed. Please try again.", "error", "x-circle", 2500);
      }
    } catch (error) {
      console.error("Error performing cashout:", error);
      notify("Error performing cashout", "error", "x-circle", 2500);
    } finally {
      setProcessing(false);
    }
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpenedCashoutDialog.value && betId) {
      dialog.show();
    } else {
      dialog.hide();
    }
  }, [isOpenedCashoutDialog.value, betId]);

  return (
    <sl-dialog
      ref={dialogRef}
      open={isOpenedCashoutDialog.value && !!betId}
      label={t("cashoutUpper")}
      className="cashoutDialog mx-auto my-auto text-[var(--text-basic-color-dark)]"
      onSlRequestClose={() => resetDialogState()}
      onSlAfterHide={() => resetDialogState()}
    >
      {!offer || !canAct ? (
        <div className="flex flex-col items-center gap-4 py-6 px-2 text-center">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--border-color-dark)] bg-[var(--sub-element-secondary-dark)] text-2xl opacity-90"
            aria-hidden
          >
            —
          </div>
          <p className="text-[15px] leading-snug text-[var(--text-sub-color-dark)]">
            {t("cashoutNotAvailable")}
          </p>
          <button
            type="button"
            className="mt-2 w-full max-w-[240px] rounded-xl border border-[var(--border-color-dark)] py-3 text-[14px] font-medium transition-colors hover:bg-white/5"
            onClick={() => {
              resetDialogState();
              dialogRef.current?.hide();
            }}
          >
            {tCommon("close")}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-6 pt-2">
          <div className="rounded-2xl border border-[var(--primary-border-color)] bg-black/20 px-5 py-6 text-center">
            <p className="text-[12px] uppercase tracking-wide text-[var(--text-sub-color-dark)]">
              {t("fullCashOut")}
            </p>
            <p className="mt-2 text-[32px] font-semibold tabular-nums text-[var(--text-basic-color-dark)]">
              {formatCurrency(available)}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="order-2 w-full rounded-xl border border-[var(--border-color-dark)] py-3.5 text-[14px] font-medium transition-colors hover:bg-white/5 sm:order-1 sm:w-auto sm:min-w-[120px]"
              disabled={processing}
              onClick={() => {
                resetDialogState();
                dialogRef.current?.hide();
              }}
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              className="order-1 w-full rounded-xl bg-[var(--primary-color)] py-3.5 text-[14px] font-semibold text-[var(--on-primary-color,#fff)] shadow-lg transition-opacity disabled:opacity-50 sm:order-2 sm:w-auto sm:min-w-[160px]"
              disabled={processing}
              onClick={handleManualCashout}
            >
              {processing ? t("processing") : t("cashoutUpper")}
            </button>
          </div>
        </div>
      )}
    </sl-dialog>
  );
};
