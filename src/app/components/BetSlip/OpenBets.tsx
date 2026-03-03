import { FunctionComponent } from "preact";
import { BetComponent } from "./BetComponent";
import { apiGetBetHistory } from "@/api/bet/betHistory";
import { useEffect, useState } from "preact/hooks";
import { isMobile } from "@/state/isMobile";
import { useTranslate } from "@/shared/i18n/i18n";
import { getAppConfig } from "@/shared/config/appConfig";
import {
  betHistoryState,
  currentPageState,
  totalPagesState,
} from "@/state/betHistoryState";

export const OpenBets: FunctionComponent = () => {
  const { t: tCommon } = useTranslate("common");
  const { t: tBetslip } = useTranslate("betslip");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState<number>(1);
  const { xUserId } = getAppConfig();
  const [selectedTab, setSelectedTab] = useState<"open" | "settled">("open");

  const fetchPendingBets = async (pageNum: number = 1) => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiGetBetHistory({
        page: pageNum,
        limit: 10,
        status: "pending",
        userId: xUserId || "",
      });

      if (response) {
        betHistoryState.value = response.bets || [];
        totalPagesState.value = response.totalPages || 1;
      } else {
        setError("Failed to fetch pending bets");
        betHistoryState.value = [];
      }
    } catch (err) {
      console.error("Error fetching pending bets:", err);
      setError("An error occurred while fetching pending bets");
      betHistoryState.value = [];
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (
      !xUserId ||
      (betHistoryState.value.length > 0 && currentPageState.value === page)
    ) {
      return; // Don't fetch if we already have data for the current page
    }
    let alive = true;
    const controller = new AbortController();

    (async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await apiGetBetHistory({
          page,
          limit: 10,
          status:
            selectedTab === "open"
              ? ["pending", "partially_cashed_out"].join(",")
              : ["cashed_out"].join(","),
          userId: xUserId,
        });

        if (!alive) return;

        betHistoryState.value = response?.bets || [];
        totalPagesState.value = response?.totalPages || 1;
      } catch (e: any) {
        if (e?.name !== "AbortError") {
          console.error("Error fetching pending bets:", e);
          alive && setError("An error occurred while fetching pending bets");
        }
      } finally {
        alive && setLoading(false);
      }
    })();

    return () => {
      alive = false;
      controller.abort();
    };
  }, [page, xUserId, selectedTab]);

  if (error) {
    return (
      <div className="w-full min-h-[400px] flex flex-col items-center justify-center gap-2">
        <span className="text-red-400 text-[14px]">{error}</span>
        <button
          onClick={() => fetchPendingBets(page)}
          className={`px-4 py-2 bg-white/10 rounded-[4px]  text-[12px] transition-colors ${!isMobile.value ? "hover:bg-white/20" : ""}`}
        >
          Retry
        </button>
      </div>
    );
  }

  // if (pendingBets.length === 0) {
  //   return (
  //     <div className="w-full min-h-[400px] flex items-center justify-center">
  //       <span className="text-[14px]">You have no open bets at the moment</span>
  //     </div>
  //   );
  // }

  const handleCashoutSuccess = () => {
    // Refresh the list after successful cashout
    fetchPendingBets(page);
  };

  return (
    <div className="w-full min-h-[400px] pb-10 md:pb-0 rounded-t-[16px] overflow-y-auto rounded-[4px] flex text-[12px] bg-[var(--background-element)] text-[var(--text-basic-color-dark)] flex-col gap-2 py-2">
      <div className="flex items-center justify-center w-full border-b-[1px] border-[var(--border-color-dark)]  py-4 uppercase">
        {tBetslip("mybets")}
      </div>
      {/* tablist */}
      <div className="w-full flex items-center gap-1">
        <div
          className={`flex w-full items-center justify-center rounded-lg cursor-pointer transition-colors ${!isMobile.value ? "hover:bg-white/20" : ""}`}
          onClick={() => setSelectedTab("open")}
        >
          <span
            className={`text-[12px] p-2 ${selectedTab === "open" ? "border-b-[2px] border-[var(--primary-color)]" : "bg-transparent"}`}
          >
            {tBetslip("Open")}
          </span>
        </div>

        <div
          className={`flex w-full items-center justify-center rounded-lg cursor-pointer transition-colors ${!isMobile.value ? "hover:bg-white/20" : ""}`}
          onClick={() => setSelectedTab("settled")}
        >
          <span
            className={`text-[12px] py-2 px-2 ${selectedTab === "settled" ? "border-b-[2px] border-[var(--primary-color)]" : "bg-transparent"}`}
          >
            {tBetslip("Settled")}
          </span>
        </div>
      </div>
      {loading && (
        <div className="w-full min-h-[400px] flex items-center justify-center">
          <span className="text-[14px]">{tCommon("loadingBets")}</span>
        </div>
      )}

      {!loading && betHistoryState.value.length === 0 ? (
        <div className="w-full min-h-[400px] flex items-center justify-center">
          <span className="text-[14px]">{tBetslip("noOpenBets")}</span>
        </div>
      ) : (
        betHistoryState.value.map((bet) => (
          <div
            key={bet.betId}
            className="w-full flex items-center justify-center px-2"
          >
            <BetComponent bet={bet} onCashoutSuccess={handleCashoutSuccess} />
          </div>
        ))
      )}

      {/* Pagination */}
      {totalPagesState.value > 1 && (
        <div className="w-full flex items-center justify-center gap-2 mt-4">
          <button
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            disabled={page === 1}
            className={`px-4 py-2 rounded-[4px] text-[12px] transition-colors ${
              page === 1
                ? "bg-white/5  cursor-not-allowed"
                : `bg-white/10  ${!isMobile.value ? "hover:bg-white/20" : ""}`
            }`}
          >
            Previous
          </button>
          <span className="text-[12px]">
            Page {page}
            <input
              type="number"
              value={page}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const value = (e.target as HTMLInputElement).value;
                  const numericValue = value === "" ? 1 : Number(value);
                  if (!isNaN(numericValue)) {
                    setPage(numericValue);
                  }
                }
              }}
              className="mx-2 w-12 text-center bg-transparent border-b border-white/30 focus:outline-none"
            />
            of {totalPagesState.value}
          </span>
          <button
            onClick={() =>
              setPage((prev) => Math.min(totalPagesState.value, prev + 1))
            }
            disabled={page === totalPagesState.value}
            className={`px-4 py-2 rounded-[4px] text-[12px] transition-colors ${
              page === totalPagesState.value
                ? "bg-white/5  cursor-not-allowed"
                : `bg-white/10  ${!isMobile.value ? "hover:bg-white/20" : ""}`
            }`}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};
