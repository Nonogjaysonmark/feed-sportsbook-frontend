import { FunctionComponent } from "preact";
import { isMobile } from "@/state/isMobile";
import { LiveSidebar } from "@/app/components/Sidebar/liveSidebar";
import { PrematchSportsNavigation } from "./components/PrematchSportsNavigation";
import { summarySports, summarySportsLive } from "@/state/summarySports";
import { SpecialNavigation } from "@/app/components/Sidebar/components/SpecialNavigation";
import { useRouteParams } from "@/hooks/useRotueParams";
import { prematchMarkets } from "@/state/prematchMarkets";
import { apiGetPrematchSidebar } from "@/api/apiGetPrematchSidebar";
import { useEffect, useRef, useState } from "preact/hooks";
import { PrematchLoader } from "../Loading/PrematchLoader";
import { apiGetLiveSidebar } from "@/api/apiGetLiveSidebar";
import { liveMarkets } from "@/state/liveMarkets";
import { ComponentLoader } from "../Loading/ComponentLoader";
import { apiGetMarketsDetails } from "@/api/apiGetMarketsDetails";
import { tMarket } from "@/types/tMarket";
import { loadedSidebarState } from "@/state/loadedSidebarState";
import { MiniMatchLoader } from "../Loading";
import { isOpenedSidebar } from "@/state/isOpenedSidebar";
import { loadedAllMatches } from "@/state/loadedAllMatches";

export const Sidebar: FunctionComponent = () => {
  const [loading, setLoading] = useState<boolean>(false);
  const { pageName } = useRouteParams();

  // // fetch sports summary data
  // const fetchSportsSummary = useCallback(() => {
  //   if (inFlight.current) return;
  //   inFlight.current = true;
  //   (async () => {
  //     try {
  //       if (pageName === "live") {
  //         const res2 = await apiGetLiveSidebar();
  //         summarySportsLive.value = res2;
  //         liveCount.value = res2.reduce(
  //           (acc, curr) => acc + curr.matchCount,
  //           0,
  //         );
  //       } else {
  //         const res1 = await apiGetPrematchSidebar();
  //         summarySports.value = res1;
  //         prematchCount.value = res1.reduce(
  //           (acc, curr) => acc + curr.matchCount,
  //           0,
  //         );
  //       }
  //     } catch (error) {
  //       console.error("Error fetching summary or oders:", error);
  //     } finally {
  //       inFlight.current = false;
  //     }
  //   })();
  // }, [pageName]);

  useEffect(() => {
    (async () => {
      if (
        summarySports.value.config.length > 0 ||
        summarySportsLive.value.config.length > 0 ||
        Object.keys(summarySports.value.data).length > 0 ||
        Object.keys(summarySportsLive.value.data).length > 0
      )
        return;
      try {
        setLoading(true);
        const [res1, res2] = await Promise.all([
          apiGetPrematchSidebar(),
          apiGetLiveSidebar(),
        ]);
        summarySports.value = res1;
        summarySportsLive.value = res2;

        // prematchCount.value = res1.reduce(
        //   (acc, curr) => acc + curr.matchCount,
        //   0,
        // );
        // liveCount.value = res2.reduce((acc, curr) => acc + curr.matchCount, 0);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching summary or oders:", error);
        setLoading(false);
      } finally {
        setLoading(false);
        loadedSidebarState.value = true;
      }
    })();
  }, []);

  useEffect(() => {
    const hasSummaries =
      Object.keys(summarySports.value.config).length > 0 ||
      Object.keys(summarySportsLive.value.config).length > 0;

    const hasPrematchMarkets = Object.keys(prematchMarkets.value).length > 0;
    const hasLiveMarkets = Object.keys(liveMarkets.value).length > 0;

    if (!hasSummaries || hasPrematchMarkets || hasLiveMarkets || loading)
      return;

    (async () => {
      const prematchMarketSlugs = summarySports.value.config.flatMap((sport) =>
        sport.markets.map((m) => m.market).filter((s): s is string => !!s),
      );
      const liveMarketSlugs = summarySportsLive.value.config.flatMap((sport) =>
        sport.selectedMarkets.filter((s): s is string => !!s),
      );

      const uniquePrematch = Array.from(new Set(prematchMarketSlugs));
      const uniqueLive = Array.from(new Set(liveMarketSlugs));

      const [res1, res2] = await Promise.all([
        apiGetMarketsDetails("preGame", uniquePrematch),
        apiGetMarketsDetails("inPlay", uniqueLive),
      ]);

      prematchMarkets.value = Object.fromEntries(
        res1.map((m) => [m.marketSlug, m]),
      ) as Record<string, tMarket>;

      liveMarkets.value = Object.fromEntries(
        res2.map((m) => [m.marketSlug, m]),
      ) as Record<string, tMarket>;
      loadedAllMatches.value = true;
    })();
  }, [loading]);

  if (isMobile.value && !isOpenedSidebar.value) return null;

  return (
    <div
      className={`flex flex-col min-h-0 p-2 pr-1 z-[100] absolute right-0 left-0 h-full md:sticky md:top-0 text-[var(--text-basic-color)] ${pageName === "live" && !isMobile.value ? "bg-[var(--background-element-dark)]" : "bg-[var(--background-element)]"}  self-start md:h-screen ${
        isMobile.value
          ? "text-[14px] w-full"
          : `text-[12px] shrink-0 ${pageName === "live" ? "w-[320px]" : "w-[200px]"}`
      }`}
    >
      {pageName === "live" && !isMobile.value ? (
        loading ? (
          <div className="flex flex-col w-full gap-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <MiniMatchLoader key={index} />
            ))}
          </div>
        ) : (
          <LiveSidebar />
        )
      ) : (
        <>
          {/* Navigation Items */}
          <div className="flex flex-col w-full flex-1 min-h-0 pr-[2px] rounded-[4px] gap-[2px] overflow-y-auto scrollbar-none">
            {/* {favoriteMatches.value.length > 0 && <FavoriteMatches />} */}

            <SpecialNavigation />
            {loading ? (
              <PrematchLoader
                sportsCount={3}
                regionsPerSport={5}
                competitionsPerRegion={2}
              />
            ) : (
              <>
                <PrematchSportsNavigation />
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
};
