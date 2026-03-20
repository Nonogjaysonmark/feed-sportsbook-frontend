import { FunctionComponent } from "preact";
import { isMobile } from "@/state/isMobile";
import { LiveSidebar } from "@/app/components/Sidebar/liveSidebar";
import { PrematchSportsNavigation } from "./components/PrematchSportsNavigation";
import { summarySports, summarySportsLive } from "@/state/summarySports";
import { SpecialNavigation } from "@/app/components/Sidebar/components/SpecialNavigation";
import { useRouteParams } from "@/hooks/useRotueParams";
import { apiGetPrematchSidebar } from "@/api/sidebar/apiGetPrematchSidebar";
import { useCallback, useEffect, useState } from "preact/hooks";
import { PrematchLoader } from "../Loading/PrematchLoader";
import { apiGetLiveSidebar } from "@/api/sidebar/apiGetLiveSidebar";
import { loadedSidebarState } from "@/state/loadedSidebarState";
import { MiniMatchLoader } from "../Loading";
import { isOpenedSidebar } from "@/state/isOpenedSidebar";
import { apiGetOrderConfigration } from "@/api/sidebar/apiGetOrderConfigration";
import { configState } from "@/state/summarySports";
import { loadedAllMatches } from "@/state/loadedAllMatches";
import { apiGetTranslationByArray } from "@/api/apiGetTranslationByArray";
import { translationState } from "@/state/translationState";
import { getAppConfig } from "@/shared/config/appConfig";
import { getTranslate } from "@/helpers/getTranslate";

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
        Object.keys(summarySports.value.data).length > 0 ||
        Object.keys(summarySportsLive.value.data).length > 0
      )
        return;
      try {
        setLoading(true);
        const [res1, res2, configRes] = await Promise.all([
          apiGetPrematchSidebar(),
          apiGetLiveSidebar(),
          apiGetOrderConfigration(),
        ]);
        summarySports.value = res1;
        summarySports.value = { ...summarySports.value };
        summarySportsLive.value = res2;
        summarySportsLive.value = { ...summarySportsLive.value };
        configState.value = configRes;
        setLoading(false);
        // const timeOut = setTimeout(() => {
        //   loadedAllMatches.value = true;
        // }, 1 * 1000);
        // return () => clearTimeout(timeOut);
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
    (async () => {
      const lang = getAppConfig().lang;
      if (lang === "en") return;
      const sourceTexts = [
        ...Object.keys(summarySports.value.data),
        ...Object.values(summarySports.value.data).flatMap((sport) =>
          Object.keys(sport),
        ),
        ...Object.values(summarySports.value.data).flatMap((sport) =>
          Object.values(sport).flatMap((region) => Object.keys(region)),
        ),
      ];
      await getTranslate(sourceTexts);
    })();
  }, [summarySports.value]);
  useEffect(() => {
    (async () => {
      const lang = getAppConfig().lang;
      if (lang === "en") return;
      const sourceTexts = [
        ...Object.keys(summarySportsLive.value.data),
        ...Object.values(summarySportsLive.value.data).flatMap((sport) =>
          Object.keys(sport),
        ),
        ...Object.values(summarySportsLive.value.data).flatMap((sport) =>
          Object.values(sport).flatMap((region) => Object.keys(region)),
        ),
      ];
      await getTranslate(sourceTexts);
    })();
  }, [summarySportsLive.value]);

  const fetchSidebar = useCallback(async () => {
    if (loading) return;
    try {
      const [res1, res2] = await Promise.all([
        apiGetPrematchSidebar(),
        apiGetLiveSidebar(),
      ]);
      summarySports.value = res1;
      summarySports.value = { ...summarySports.value };
      summarySportsLive.value = res2;
      summarySportsLive.value = { ...summarySportsLive.value };
    } catch (error) {
      console.error("Error fetching summary or oders:", error);
    } finally {
      setLoading(false);
    }
  }, [loading]);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchSidebar();
    }, 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchSidebar]);

  if (isMobile.value && !isOpenedSidebar.value) return null;

  return (
    <div
      className={`flex flex-col min-h-0 px-1 md:px-0 m-1 md:m-2 md:mr-1 z-[25] absolute right-0 left-0 h-full md:sticky md:top-0 text-[var(--text-basic-color)] ${pageName === "live" && !isMobile.value ? "bg-[var(--background-element-dark)]" : "bg-[var(--background-element)]"}  self-start md:h-screen ${
        isMobile.value
          ? "text-[14px]"
          : `text-[12px] shrink-0 ${pageName === "live" ? "w-[320px]" : "w-[210px]"}`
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
