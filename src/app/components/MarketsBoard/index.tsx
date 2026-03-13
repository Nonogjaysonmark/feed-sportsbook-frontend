import { FunctionComponent } from "preact";
import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from "preact/hooks";
import { MarketComponent } from "@/app/components/MarketsBoard/components/MarketComponent";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { MarketBoardLoader } from "@/app/components/Loading/MarketBoardLoader";
import { stateScoreBoardId, summarySports } from "@/state/summarySports";
import { isMobile } from "@/state/isMobile";
import { StateScoreBoard } from "../StateScoreBoard";
import { isBuilding } from "@/state/betState";
import { useTranslate } from "@/shared/i18n/i18n";
import { useRouteParams } from "@/hooks/useRotueParams";
import { apiGetMatchData } from "@/api/apiGetMatchData";
import { apiGetMarketGroups } from "@/api/apiGetMarketGroups";
import { storeEvent } from "@/helpers/storeEvent";
import { storeState } from "@/state/storeState";
import {
  tEventModel,
  tMarketModel,
} from "@/types/typesForSocket.ts/tEventModel";
import slugify from "slugify";
import {
  formatScore,
  normalizeScoreboardFast,
} from "@/helpers/normalizeScoreboard";
import { useImperativeLiveClock } from "@/hooks/useLiveClock";
import { apiGetTeamLogo } from "@/api/apiGetTeamLogo";

interface markteGroupType {
  id: number;
  name: string;
  sport_id: number;
  sort: number;
}

export const MarketsBoard: FunctionComponent = () => {
  const { t: tMarkets } = useTranslate("markets");
  const { t: tAlt } = useTranslate("alt");
  const { t: tCommon } = useTranslate("common");
  const [allCollapsed, setAllCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [showSearch, setShowSearch] = useState(false);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);
  const tabListRef = useRef<HTMLDivElement>(null);
  const { pageName, sportName, regionName, leagueName, eventId, sportName2 } =
    useRouteParams();
  const [marketGroups, setMarketGroups] = useState<any>(null);
  // const [selectedGroupMarkets, setSelectedGroupMarkets] = useState<
  //   tMarketModel[]
  // >([]); //markets to display
  const [marketsByGroup, setMarketsByGroup] = useState<
    Record<number, tMarketModel[]>
  >({});
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState<boolean>(true);
  const [searchResultMarkets, setSearchResultMarkets] = useState<
    tMarketModel[]
  >([]);
  const inFlight = useRef(false);
  const theme = "dark";
  const clockRef = useRef<HTMLSpanElement>(null);

  const eventData = eventId
    ? storeState.value[parseInt(eventId)]?.value
    : ({} as tEventModel);
  const live = useMemo(() => eventData?.live, [eventData]);

  const markets =
    Object.values(eventData?.markets ?? {}).map((sig) => sig.value) || [];
  const [homeTeamLogo, setHomeTeamLogo] = useState<string | null>(null);
  const [awayTeamLogo, setAwayTeamLogo] = useState<string | null>(null);

  useEffect(() => {
    if (!eventData?.sport) return;
    let cancelled = false;
    (async () => {
      try {
        const [home, away] = await Promise.all([
          apiGetTeamLogo(
            eventData?.sport,
            eventData?.participants?.[0]?.name || "",
          ),
          apiGetTeamLogo(
            eventData?.sport,
            eventData?.participants?.[1]?.name || "",
          ),
        ]);
        if (!cancelled) {
          setHomeTeamLogo(home ?? null);
          setAwayTeamLogo(away ?? null);
        }
      } catch {
        if (!cancelled) {
          setHomeTeamLogo(null);
          setAwayTeamLogo(null);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    eventData?.sport,
    eventData?.participants?.[0]?.name,
    eventData?.participants?.[1]?.name,
  ]);

  const rawTime = useMemo(
    () =>
      (live as any)?.status?.time ??
      (live as any)?.clock?.clock_seconds ??
      (live as any)?.scoreBoard?.time ??
      null,
    [
      (live as any)?.status?.time,
      (live as any)?.clock?.clock_seconds,
      (live as any)?.scoreBoard?.time,
    ],
  );

  const showClock =
    pageName === "live" &&
    eventData?.status === "In progress" &&
    !!eventData &&
    rawTime !== null &&
    live?.clock?.clock_status !== "stopped";
  console.log(
    "-------------pageName",
    pageName,
    "eventData?.status",
    eventData?.status,
    "!!eventData",
    !!eventData,
    "live?.clock?.clock_status",
    live?.clock?.clock_status,
    "rawTime",
    rawTime,
    "showClock",
    showClock,
  );

  useImperativeLiveClock(clockRef, rawTime, showClock);
  const sortMarketsBySort = (
    markets: tMarketModel[] | undefined,
  ): tMarketModel[] =>
    (markets ?? []).sort((a, b) => a.properties?.sort - b.properties?.sort);

  const sortMarketsByGroup = (
    grouped: Record<number, tMarketModel[]> | undefined,
  ): void => {
    if (!grouped) return;
    (Object.values(grouped) as tMarketModel[][]).forEach((arr) =>
      arr.sort((a, b) => a.properties?.sort - b.properties?.sort),
    );
  };

  // const normalizeTeamName = (name: string): string => {
  //   if (!name) return "";
  //   return name
  //     .toLowerCase()
  //     .replace(/[.,'"]/g, "") // Remove punctuation: periods, commas, apostrophes, quotes
  //     .replace(/\s+/g, " ") // Normalize whitespace
  //     .trim();
  // };

  const getEventData = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      if (!eventId) return;
      const res = await apiGetMatchData(parseInt(eventId));
      // const markets =
      //   res.markets?.map((m: any) => {
      //     return {
      //       ...m.market,
      //       isBettable: m.isBettable,
      //     };
      //   }) ?? [];
      // console.log("========Fetched event data:", res);
      storeEvent({
        sport: sportName,
        region: regionName,
        league: leagueName,
        ...res,
      });
      // setEventData(res.match);
      // let newMarkets: tMarketModel[] = [];
      // newMarkets = sortMarketsBySort(
      //   res.markets.map((market: any) => {
      //     return {
      //       ...market.market,
      //     } as tMarketModel;
      //   }),
      // );
      // setMarkets(newMarkets);

      if (pageName === "live") {
        stateScoreBoardId.value = res.sportRadarId?.toString() || "";
      }
    } catch (error) {
      console.error("Error fetching market data:", error);
    } finally {
      inFlight.current = false;
    }
  }, [eventId, sportName, regionName, leagueName]);

  useEffect(() => {
    setLoading(true);
    (async () => {
      try {
        const res: any = await apiGetMarketGroups(
          slugify(
            sportName2 && pageName === "special" ? sportName2 : sportName || "",
            {
              lower: true,
              strict: true,
              trim: true,
            },
          ),
        );
        setMarketGroups(res as markteGroupType[]);
      } catch (error) {
        console.error("Error fetching market data:", error);
      }
    })();

    (async () => {
      setLoading(true);
      await getEventData();
      setLoading(false);
    })();
  }, [sportName, eventId]);

  useEffect(() => {
    const newMarketsByGroup = markets?.reduce(
      (acc: Record<number, tMarketModel[]>, market: tMarketModel) => {
        if (!market) return acc;
        const groupId = market?.properties?.groups?.[0] || 0;
        if (!acc[groupId]) {
          acc[groupId] = [];
        }
        acc[groupId].push(market);
        return acc;
      },
      {} as Record<number, tMarketModel[]>,
    );
    sortMarketsByGroup(newMarketsByGroup);
    setMarketsByGroup(newMarketsByGroup);
  }, [markets.length, marketGroups]);

  const checkScrollPosition = () => {
    if (!tabListRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = tabListRef.current;
    setShowLeftArrow(scrollLeft > 0);
    setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 1);
  };

  useEffect(() => {
    const tabList = tabListRef.current;
    if (tabList) {
      // Hide webkit scrollbar
      const style = document.createElement("style");
      style.textContent = `
        .tablist-scroll::-webkit-scrollbar {
          display: none;
        }
      `;
      document.head.appendChild(style);

      // Check initial scroll position after a brief delay to ensure layout is complete
      setTimeout(() => checkScrollPosition(), 0);
      tabList.addEventListener("scroll", checkScrollPosition);
      const resizeObserver = new ResizeObserver(() => checkScrollPosition());
      resizeObserver.observe(tabList);

      return () => {
        tabList.removeEventListener("scroll", checkScrollPosition);
        resizeObserver.disconnect();
        document.head.removeChild(style);
      };
    }
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filteredMarkets = Object.values(eventData?.markets ?? {})
        .map((sig) => sig.value)
        .filter((market) =>
          market.name.toLowerCase().includes(searchQuery.toLowerCase()),
        );
      setSearchResultMarkets(sortMarketsBySort(filteredMarkets));
    }
  }, [searchQuery]);

  const scrollTabs = (direction: "left" | "right") => {
    if (!tabListRef.current) return;
    const scrollAmount = 200;
    const newScrollLeft =
      tabListRef.current.scrollLeft +
      (direction === "right" ? scrollAmount : -scrollAmount);
    tabListRef.current.scrollTo({ left: newScrollLeft, behavior: "smooth" });
  };

  return (
    <div
      className={`flex flex-col flex-1 min-w-0 text-[var(--text-basic-color${theme === "dark" ? "-dark" : ""})] ${
        isMobile.value ? "w-full" : "w-full"
      } min-h-0 h-full my-2 md:px-2 gap-2 overflow-y-auto overflow-x-hidden`}
    >
      {!loading && (
        <div
          className={`relative w-full flex flex-col items-center rounded-[8px] pb-2 px-1 overflow-hidden flex-shrink-0 border ${theme === "dark" ? "border-[var(--border-color-dark)]" : " border-[var(--border-color)]"}`}
        >
          <div
            className={`flex w-full h-[48px] items-center ${pageName === "live" ? "justify-between" : "bg-[var(--background-element)] max-w-[752px]  justify-center mt-2 rounded-lg"} px-3`}
          >
            <div className="flex items-center gap-2">
              <img
                src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/sportsicons/${eventData?.sport}.png`}
                className={`w-[20px] h-[20px] ${theme === "dark" ? "invert" : ""}`}
              />
              <span className="text-[12px] font-normal">
                {eventData?.region ?? ""} - {eventData?.league || ""}
              </span>
            </div>
          </div>
          <div
            className={`flex flex-col border border-[var(--sub-element-secondary${theme === "dark" ? "-dark" : ""})] items-center w-full max-w-[752px] bg-[var(--background-element${theme === "dark" ? "-dark" : ""})] p-2 rounded-lg gap-2`}
          >
            <div className="flex w-full flex-col justify-center items-center">
              {pageName === "live" && (
                <span className="bg-[var(--sub-element-secondary-dark)] flex w-fit items-center py-[2px] px-[6px] rounded-full text-[11px] leading-[12px] font-bold">
                  {eventData?.status === "Finished" ? (
                    "Finished"
                  ) : eventData?.status === "Coverage lost" || !eventData ? (
                    "This event is no longer available"
                  ) : (
                    <span ref={clockRef}>00:00</span>
                  )}
                </span>
              )}
              <div className="flex w-full justify-center items-center gap-1">
                <span className="flex flex-1 h-full items-center justify-end text-center">
                  {eventData?.participants?.[0]?.name}{" "}
                </span>
                <img
                  src={
                    homeTeamLogo ||
                    `${BASE_ASSET_PUBLIC_URL}/logo/default-logo/default-home.png`
                  }
                  className="w-6 h-6"
                />
                {pageName === "live" ? (
                  <span className="w-[64px] gap-1 height-8 items-center justify-center text-[20px] flex font-bold">
                    {formatScore((live as any)?.scoreBoard).main}
                  </span>
                ) : (
                  <img
                    src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/light.png`}
                    className="w-5 h-5 mx-3 brightness-0 invert"
                  />
                )}
                <img
                  src={
                    awayTeamLogo ||
                    `${BASE_ASSET_PUBLIC_URL}/logo/default-logo/default-away.png`
                  }
                  className="w-6 h-6"
                />
                <span className="flex h-full flex-1 items-center justify-start text-center">
                  {eventData?.participants?.[1]?.name}{" "}
                </span>
              </div>
            </div>
            {pageName === "live" && sportName === "Soccer" ? (
              <>
                <div className="flex w-full bg-[var(--sub-element-secondary-dark)] justify-center h-[1px]" />
                <div className="flex w-[448px] gap-8 items-center justify-center">
                  <div className="flex items-center gap-2">
                    <img
                      src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/yellow-card.png`}
                    />
                    <span className="text-[14px]">
                      {(live?.scoreBoard as any)?.yellows?.h ?? 0} -{" "}
                      {(live?.scoreBoard as any)?.yellows?.g ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <img
                      src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/corner.png`}
                    />
                    <span className="text-[14px]">
                      {(live?.scoreBoard as any)?.corners?.h ?? 0} -{" "}
                      {(live?.scoreBoard as any)?.corners?.g ?? 0}
                    </span>
                  </div>
                </div>
                <span className="text-[12px] text-center">
                  {formatScore((live as any)?.scoreBoard).sub}
                </span>
              </>
            ) : (
              <span className="text-[12px] text-center">
                {formatScore((live as any)?.scoreBoard).sub}
              </span>
            )}
          </div>
        </div>
      )}
      {loading ? (
        <MarketBoardLoader
          marketsCount={4}
          oddsPerMarket={3}
          theme={theme}
          pageName={pageName}
        />
      ) : (
        <>
          {isMobile.value && pageName === "live" && <StateScoreBoard />}
          <div
            className={`flex flex-col gap-[2px] min-w-0 ${theme === "dark" ? "bg-[var(--background-element-dark)]" : "bg-[var(--background-element)]"} rounded-[8px]`}
          >
            {/* Search Bar or Tablist Container */}
            {showSearch ? (
              <div
                className={`flex items-center w-full h-9 pr-[10px] rounded-[4px] ${theme === "dark" ? "bg-[var(--sub-element-secondary-dark)]" : "bg-[var(--sub-element-secondary)]"} gap-2`}
              >
                <button
                  onClick={() => setShowSearch(false)}
                  className={`flex items-center justify-center w-9 h-9 rounded-[4px]  transition-colors shrink-0 ${
                    !isMobile.value ? "hover:bg-white/30" : ""
                  }`}
                >
                  <img
                    src={`${BASE_ASSET_PUBLIC_URL}/icons/close.png`}
                    className="w-[10px]"
                    alt={tAlt("close")}
                  />
                </button>
                <input
                  type="text"
                  placeholder={tMarkets("searchPlaceholder")}
                  className={`flex-1 px-2 bg-transparent outline-none text-[14px] leading-[36px] ${theme === "dark" ? "text-[var(--text-basic-color-dark)]" : "text-[var(--text-basic-color)]"} placeholder-white/60`}
                  autoFocus
                  onChange={(e: any) => setSearchQuery(e.target.value)}
                  value={searchQuery}
                />
              </div>
            ) : (
              <div
                className={`flex items-center gap-0 w-full min-w-0 h-9 rounded-[4px] ${theme === "dark" ? "bg-[var(--background-element-dark)]" : "bg-[var(--background-element)]"} overflow-hidden`}
              >
                {/* Search Icon - Outside tablist */}
                <button
                  onClick={() => setShowSearch(!showSearch)}
                  className={`flex items-center justify-center w-9 h-9 rounded-[4px]  transition-colors shrink-0 ${
                    !isMobile.value ? "hover:bg-white/30" : ""
                  }`}
                >
                  <img
                    src={`${BASE_ASSET_PUBLIC_URL}/icons/search.png`}
                    className={`w-4 h-4 ${theme === "dark" ? "" : "invert"}`}
                    alt={tAlt("search")}
                  />
                </button>

                {/* Left Arrow */}
                {showLeftArrow && (
                  <button
                    onClick={() => scrollTabs("left")}
                    className="flex items-center justify-center w-8 h-9 shrink-0"
                    style={{
                      background:
                        theme === "dark"
                          ? `linear-gradient(to right, var(--background-color-dark), #00000000)`
                          : ``,
                    }}
                  >
                    <img
                      src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
                      className={`w-4 h-4 ${theme === "dark" ? "" : "invert"} rotate-180`}
                      alt={tCommon("scrollLeft")}
                    />
                  </button>
                )}

                {/* Tablist */}
                <div
                  ref={tabListRef}
                  className="flex items-center gap-2 overflow-x-auto flex-1 min-w-0 tablist-scroll"
                  style={{
                    scrollbarWidth: "none",
                    msOverflowStyle: "none",
                  }}
                  onScroll={checkScrollPosition}
                >
                  {/* Tabs */}
                  <button
                    onClick={() => {
                      isBuilding.value = !isBuilding.value;
                    }}
                    className={`flex items-baseline gap-0 px-2 h-9 ml-1 shrink-0 transition-colors relative ${
                      activeTab === -1 &&
                      `${theme === "dark" ? "text-[var(--text-basic-color-dark)]" : "text-[var(--text-basic-color)]"}`
                    } ${
                      isBuilding.value &&
                      " rounded-[4px] border-[1px] border-[var(--primary-color)]"
                    }`}
                  >
                    <span className="text-[14px] leading-[36px]">
                      {tMarkets("betBuilderShort")}
                    </span>
                    {/* {activeTab === -1 && (
                        <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--primary-color)]"></span>
                      )} */}
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab(0);
                      // setSelectedGroupMarkets(sortMarketsBySort(eventData?.markets));
                    }}
                    className={`flex items-baseline gap-0 px-2 h-9 shrink-0 transition-colors relative ${
                      activeTab === 0 &&
                      `${theme === "dark" ? "text-[var(--text-basic-color-dark)]" : "text-[var(--text-basic-color)]"}`
                    }`}
                  >
                    <span className="text-[14px] leading-[36px]">
                      {tMarkets("all")}
                    </span>
                    {activeTab === 0 && (
                      <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--primary-color)]"></span>
                    )}
                  </button>

                  {marketGroups?.map(
                    (tab: markteGroupType) =>
                      marketsByGroup?.[tab.id]?.length > 0 && (
                        <button
                          key={tab.id}
                          onClick={() => {
                            setActiveTab(tab.id);
                            // setSelectedGroupMarkets(marketsByGroup?.[tab.id] || []);
                          }}
                          className={`flex items-baseline gap-0 px-2 h-9 shrink-0 transition-colors relative ${
                            activeTab === tab.id &&
                            `${theme === "dark" ? "text-[var(--text-basic-color-dark)]" : "text-[var(--text-basic-color)]"}`
                          }`}
                        >
                          <span className="text-[14px] leading-[36px]">
                            {tab.name}
                          </span>
                          {marketsByGroup[tab.id]?.length > 0 && (
                            <sup className="text-[9px] text-white/60 ml-0.5 leading-none">
                              {marketsByGroup[tab.id]?.length}
                            </sup>
                          )}
                          {activeTab === tab.id && (
                            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--primary-color)]"></span>
                          )}
                        </button>
                      ),
                  )}
                </div>

                {/* Right Arrow */}
                {showRightArrow && (
                  <button
                    onClick={() => scrollTabs("right")}
                    className="flex items-center justify-center w-8 h-9 shrink-0"
                    style={{
                      background:
                        theme === "dark"
                          ? `linear-gradient(to right, #00000000, var(--background-color-dark))`
                          : ``,
                    }}
                  >
                    <img
                      src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
                      className={`w-4 h-4 ${theme === "dark" ? "" : "brightness-0"} `}
                      alt={tCommon("scrollRight")}
                    />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Markets Section */}
          <button
            onClick={() => setAllCollapsed(!allCollapsed)}
            className={`flex border ${theme === "dark" ? "bg-[var(--sub-element-color-dark)] border-[var(--border-color-dark)]" : "bg-[var(--sub-element-color)] border-[var(--border-color)]"} items-center min-h-9 px-[10px] py-3 mt-1 rounded-[4px]`}
          >
            <span
              className={`flex flex-1 text-[12px] ${theme === "dark" ? "text-[var(--text-basic-color-dark)]" : "text-[var(--text-basic-color)]"}`}
            >
              {tMarkets("markets")}
            </span>
            <img
              src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
              className={`w-4 h-4 transition-transform duration-200 ${theme === "dark" ? "" : "invert"} ${
                allCollapsed ? "rotate-90" : "-rotate-90"
              }`}
              alt={tCommon("expandCollapse")}
            />
          </button>

          <div className="flex flex-col w-full gap-2 pt-1 pb-4">
            {eventData?.status === "Coverage lost" || !eventData ? (
              <div
                className={`flex items-center justify-center w-full py-4 ${theme === "dark" ? "bg-[var(--sub-element-secondary-dark)]" : "bg-[var(--sub-element-secondary)]"} rounded-[4px]`}
              >
                <span
                  className={`text-[14px] w-full text-center ${theme === "dark" ? "text-[var(--text-basic-color-dark)]" : "text-[var(--text-basic-color)]"}`}
                >
                  There is no available market for this event
                </span>
              </div>
            ) : (
              (searchQuery.length > 0
                ? searchResultMarkets
                : activeTab < 1
                  ? sortMarketsBySort(markets)
                  : (marketsByGroup?.[activeTab] ?? [])
              )?.map((market) => (
                <MarketComponent
                  key={market.id}
                  marketId={market.id}
                  eventId={eventId ? parseInt(eventId) : 0}
                  Collapsed={allCollapsed}
                  theme={theme}
                />
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
};
