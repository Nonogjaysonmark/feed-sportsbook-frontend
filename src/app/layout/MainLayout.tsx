import { isMobile } from "@/state/isMobile";
import { FunctionComponent, JSX } from "preact";
import { useEffect } from "preact/hooks";
import { TabList } from "../components/TabList";
import { BonusInfoDialog } from "@/app/components/BonusInfoDialog";
import { MyBet } from "@/app/components/BetSlip/MyBet";
import { useMediaQuery } from "usehooks-ts";
import {
  accessToken,
  selectedOdds,
  selectedBetType,
  multipleBetAmount,
  myBetsState,
  buildingBetAmount,
} from "@/state/betState";
import { betSlipExpanded } from "@/shared/utils/BetSlipExpanded";
// import { RepeatConfirmDialog } from "@/app/components/BetSlip/RepeatConfirmDialog";
import { bottomLayoutHeight } from "@/state/bottomLayoutHeight";
import { apiGetAccessToken } from "@/api/apiGetAccessToken";
import { favoriteMatches } from "@/state/Favorite";
import { useRouteParams } from "@/hooks/useRotueParams";
import useSocketEvent from "@/hooks/useSocketEvent";
import { useSocket, useSocketStatus } from "@/context/SocketContext";
import { storeState, willBeDeletedEventIds } from "@/state/storeState";
import { MarketStatus, OddStatus } from "@/shared/utils/types";
import { summarySports, summarySportsLive } from "@/state/summarySports";

interface MainLayoutProps {
  children: JSX.Element | JSX.Element[];
}

export const MainLayout: FunctionComponent<MainLayoutProps> = ({
  children,
}) => {
  const { pageName, eventId } = useRouteParams();
  const socket = useSocket();
  const socketConnected = useSocketStatus();

  const getAccessToken = async () => {
    const response = await apiGetAccessToken();
    accessToken.value = response?.access_token || "";
  };

  useEffect(() => {
    if (selectedOdds.value.length === 0) {
      window.localStorage.removeItem("selectedBets");
      return;
    }
    const selectedBetsData = {
      selectedOdds: selectedOdds.value,
      selectedBetType: selectedBetType.value,
      multipleBetAmount: multipleBetAmount.value,
      buildingBetAmount: buildingBetAmount.value,
    };
    window.localStorage.setItem(
      "selectedBets",
      JSON.stringify(selectedBetsData),
    );
  }, [
    selectedOdds.value,
    selectedBetType.value,
    multipleBetAmount.value,
    buildingBetAmount.value,
  ]);

  const getSBetsData = () => {
    const selectedBetsData = window.localStorage.getItem("selectedBets");
    const myBetsData = window.localStorage.getItem("my_bets");
    if (selectedBetsData) {
      const selectedBetsDataObj = JSON.parse(selectedBetsData);
      selectedOdds.value = selectedBetsDataObj.selectedOdds;
      selectedBetType.value = selectedBetsDataObj.selectedBetType;
      multipleBetAmount.value = selectedBetsDataObj.multipleBetAmount;
      buildingBetAmount.value = selectedBetsDataObj.buildingBetAmount;
    }
    const myBetsDataObj = JSON.parse(myBetsData || "[]");
    myBetsState.value = myBetsDataObj;
  };

  useEffect(() => {
    getAccessToken();
    getSBetsData();
    const favoriteMatchesData = window.localStorage.getItem("favoriteMatches");
    if (favoriteMatchesData) {
      favoriteMatches.value = JSON.parse(favoriteMatchesData);
    }
  }, []);

  const isMobileHook = useMediaQuery("(max-width: 768px)");

  isMobile.value = isMobileHook;
  useEffect(() => {
    betSlipExpanded.value = !isMobile.value;
  }, [isMobile.value]);

  useEffect(() => {
    console.log("Socket connected:", socketConnected);
    console.log("Socket instance:", socket);
  }, [socketConnected, socket]);

  useSocketEvent(
    "f",
    (data: { i: number; s: string; sd: number; t: 1 | 2 }) => {
      const evSig = storeState.value[data.i];
      if (!evSig) return;
      const prev = evSig.value;

      prev.status = data.s;
      prev.startDate = data.sd;
      prev.type = data.t;
      evSig.value = { ...prev };
      if (
        data.s === "Finished" ||
        data.s === "Coverage lost" ||
        data.s === "PreFinished"
      ) {
        if (eventId && parseInt(eventId) === data.i) {
          willBeDeletedEventIds.value = data.i;
          delete summarySports.value.data[prev.sport]?.[prev.region]?.[
            prev.league
          ]?.[data.i];
          delete summarySportsLive.value.data[prev.sport]?.[prev.region]?.[
            prev.league
          ]?.[data.i];
          return;
        }
        delete storeState.value[data.i];
        return;
      }
      return;
    },
  );

  useSocketEvent("m", ({ e, i, s }) => {
    const evSig = storeState.value[e];
    if (!evSig) return;

    const ev = evSig.value;
    const market = ev.markets?.[i];
    if (!market) return;

    market.status = s;
    evSig.value = { ...ev };
    return;
  });

  useSocketEvent("o", (data) => {
    const evSig = storeState.value[data.e];
    if (!evSig) return;

    const ev = evSig.value;
    const market = ev.markets?.[data.m];
    const odds = market?.odds;
    if (!odds) return;
    const prevodd = odds[data.i] ?? {};
    market.odds[data.i] = {
      ...prevodd,
      value: data.v,
      status: data.s,
      mv: data.mv,
    };
    evSig.value = { ...ev };
    return;
  });

  useEffect(() => {
    if (willBeDeletedEventIds.value)
      delete storeState.value[willBeDeletedEventIds.value];
  }, [eventId]);

  return (
    <div
      className={`${pageName === "live" ? "bg-[var(--background-color-dark)]" : "bg-[var(--background-color)]"}  flex w-full h-full max-w-full body-content flex-col relative`}
      style={{
        paddingBottom: bottomLayoutHeight.value + 50 + "px",
      }}
    >
      <TabList />
      {children}
      <BonusInfoDialog />
      <MyBet />
      {/* <RepeatConfirmDialog /> */}
    </div>
  );
};
