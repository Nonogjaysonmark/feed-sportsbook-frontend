import { summarySports } from "@/state/summarySports";
import { orderConfigState } from "@/state/orderConfigState";
import { FunctionComponent } from "preact";
import { useState, useEffect } from "preact/hooks";
import { useLocation } from "wouter-preact";
import { BASE_ASSET_PUBLIC_URL, getAppConfig } from "@/shared/config/appConfig";
import { isMobile } from "@/state/isMobile";
import { linkButtonOnClick } from "@/helpers/linkButtonClick";
import { useRouteParams } from "@/hooks/useRotueParams";
import { getFlagIconFromregionName } from "@/helpers/getFlagIconFromregionName";
import { useTranslate } from "@/shared/i18n/i18n";
import slugify from "slugify";
import { translationState } from "@/state/translationState";
import { baseColorTheme } from "@/state/baseColorTheme";
import { popularLeaguesState } from "@/state/popularLeaguesState";

export const PrematchSportsNavigation: FunctionComponent = () => {
  const { t: tCommon } = useTranslate("common");
  const { t: tAlt } = useTranslate("alt");
  const [expandedSports, setExpandedSports] = useState<Set<string>>(
    new Set(["soccer"]),
  );
  const [expandedregions, setExpandedregions] = useState<Set<string>>(
    new Set(),
  );
  const [, setLocation] = useLocation();
  const { pageName, sportName, regionName, leagueName } = useRouteParams();
  const [isNavExpanded, setIsNavExpanded] = useState<boolean>(true);
  const baseTheme = baseColorTheme.value;

  useEffect(() => {
    setExpandedSports((prev) => {
      const newSet = new Set(prev);
      newSet.add(sportName || "");
      return newSet;
    });

    setExpandedregions((prev) => {
      const newSet = new Set(prev);
      newSet.add(sportName + "." + regionName || "");
      return newSet;
    });
  }, [sportName, regionName]);

  // Optimized toggle functions
  const toggleSport = (sportName: string | null) => {
    if (sportName === null) return;
    setExpandedSports((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(sportName)) {
        newSet.delete(sportName);
      } else {
        newSet.add(sportName);
      }
      return newSet;
    });
  };

  const toggleRegion = (regionName: string) => {
    setExpandedregions((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(regionName)) {
        newSet.delete(regionName);
      } else {
        newSet.add(regionName);
      }
      return newSet;
    });
  };

  return (
    <div className="flex flex-col w-full gap-2 md:gap-[2px] text-[var(--text-basic-color)] rounded-[4px]">
      <div className="w-full h-px bg-[#DBE5F5]" />
      <button
        className="text-[14px] uppercase font-bold py-2 pl-1 rounded-[4px] md:hover:bg-white/10 items-center flex justify-between"
        onClick={() => setIsNavExpanded((prev) => !prev)}
      >
        <span>{tCommon("sports")}</span>
        <img
          src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
          className={`w-[26px] inline-block ml-1 transition-all duration-300 ${isNavExpanded ? "-rotate-90" : "rotate-90"}`}
        />
      </button>
      {isNavExpanded &&
        Object.keys(summarySports.value?.data).map((sport) => {
          const isExpanded = expandedSports.has(sport);
          if (summarySports.value.counts[sport]?.total === 0) return null;
          return (
            <div
              key={sport}
              className={`flex flex-col overflow-hidden rounded-[4px]`}
              style={{
                order: orderConfigState.value[sport]?.order || 999,
                display:
                  orderConfigState.value[sport]?.enabled === false
                    ? "none"
                    : "flex",
                // summarySports.value.config.find(
                //   (item) =>
                //     item.sport ===
                //     slugify(sport, { lower: true, strict: true, trim: true }),
                // )?.order ?? 999,
              }}
            >
              {/* Sport Item */}
              <button
                onClick={() => toggleSport(sport)}
                className={`flex items-center justify-between py-2 pl-1 font-medium transition-colors md:hover:bg-white/10`}
              >
                <div className="flex items-center gap-[10px] flex-1">
                  <div className="w-[24px] h-full">
                    <img
                      src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/sportsicons/${sport}.png`}
                      onError={(e) => {
                        e.currentTarget.src = `${BASE_ASSET_PUBLIC_URL}/icons/all-sports.png`;
                      }}
                      // alt={sport.sport?.name}
                      className={`w-[24px] h-[24px] ${baseTheme === "dark" ? "brightness-0 invert" : "brightness-0"}`}
                    />
                  </div>
                  <span className="flex-1 text-[14px] text-left">
                    {translationState.value.translations[sport] || sport}
                  </span>
                </div>
                <img
                  className={`w-[24px] rounded-[4px] h-[24px] transition-all ${
                    isExpanded ? "-rotate-90" : "rotate-90"
                  } ${baseTheme === "dark" ? "brightness-0 invert" : "brightness-0"}`}
                  src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
                  alt={tAlt("arrowRight")}
                />
              </button>

              {/* regions List */}
              <div
                className={`overflow-hidden gap-0 transition-all duration-300 ease-in-out ${
                  isExpanded
                    ? "max-h-[5000px] opacity-100"
                    : "max-h-0 opacity-0"
                }`}
              >
                {Object.entries(
                  popularLeaguesState.value?.[sport] ?? {},
                ).flatMap(([region, leagues]) =>
                  (leagues ?? []).map((league) => (
                    <button
                      key={`${sport}.${region}.${league}`}
                      onClick={(e) => {
                        if (
                          sportName === sport &&
                          regionName === region &&
                          leagueName === league
                        )
                          return;
                        linkButtonOnClick(
                          e,
                          `/event-view/pre-match/${sport}/${region}/${league}`,
                          setLocation,
                        );
                      }}
                      className={`flex items-center p-2 px-4 cursor-pointer justify-between transition-colors w-full ${isMobile.value ? "text-[14px] text-[var(--text-primary-color)]" : "text-[12px] md:hover:text-[var(--text-primary-color)] md:hover:bg-[#0000000a]"} transition-colors`}
                      style={{
                        order: 0,
                      }}
                    >
                      <div className={`flex w-full flex-col text-left `}>
                        <span className="flex-1 text-left">
                          {translationState.value.translations[league] ||
                            league}
                        </span>
                        <span className="text-[10px]">
                          {translationState.value.translations[region] ||
                            region}
                        </span>
                      </div>
                    </button>
                  )),
                )}
                <div className="flex flex-col rounded-md bg-white/5 gap-2 md:gap-0">
                  {Object.keys(summarySports.value.data[sport]).length === 0 ? (
                    <div className="py-2">{tCommon("noDataAvailable")}</div>
                  ) : (
                    Object.keys(summarySports.value.data[sport])?.map(
                      (region) => {
                        if (
                          summarySports.value.counts[sport]?.regions?.[region]
                            ?.total === 0
                        )
                          return null;
                        const mergedRegionKey = sport + "." + region;
                        const isRegionExpanded =
                          expandedregions.has(mergedRegionKey);
                        // const { leagues } = region;
                        return (
                          <div
                            key={mergedRegionKey}
                            className={`flex flex-col ${isRegionExpanded ? "pb-[5px]" : ""}`}
                            style={{
                              order:
                                orderConfigState.value[sport]?.regions?.[region]
                                  ?.order || 999,
                              display:
                                orderConfigState.value[sport]?.regions?.[region]
                                  ?.enabled === false
                                  ? "none"
                                  : "flex",
                            }}
                          >
                            <button
                              className={`flex items-center font-bold h-[34px] pl-[10px] pr-[5px] cursor-pointer justify-between py-2 rounded-[4px] transition-colors w-full md:hover:bg-white/5`}
                            >
                              <div className="flex items-center gap-2 flex-1">
                                <span
                                  className="flex-1 text-left"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    linkButtonOnClick(
                                      e,
                                      `/event-view/pre-match/${sport}/${region}`,
                                      setLocation,
                                    );
                                    toggleRegion(mergedRegionKey);
                                  }}
                                >
                                  {/* <LangBlock text={region || ""} /> */}
                                  {translationState.value.translations[
                                    region
                                  ] || region}
                                </span>
                                {/* <span className="pr-[10px]">
                                  {region.matchCount}
                                </span> */}
                              </div>
                              <img
                                src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
                                alt={tAlt("arrowRight")}
                                className={`w-[24px] rounded-[4px] h-[24px] transition-all duration-300 ${
                                  isRegionExpanded ? "-rotate-90" : "rotate-90"
                                } ${baseTheme === "dark" ? "brightness-0 invert" : "brightness-0"}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleRegion(mergedRegionKey);
                                }}
                              />
                            </button>

                            {isRegionExpanded &&
                              Object.keys(
                                summarySports.value.data[sport][region],
                              ).map((league) => {
                                if (
                                  summarySports.value.counts[sport]?.regions?.[
                                    region
                                  ]?.leagues?.[league] === 0
                                )
                                  return null;
                                return (
                                  <button
                                    key={league}
                                    onClick={(e) => {
                                      if (
                                        sportName === sport &&
                                        regionName === region &&
                                        leagueName === league
                                      )
                                        return;
                                      linkButtonOnClick(
                                        e,
                                        `/event-view/pre-match/${sport}/${region}/${league}`,
                                        setLocation,
                                      );
                                    }}
                                    className={`flex items-center p-2 px-4 cursor-pointer justify-between transition-colors w-full ${isMobile.value ? "text-[14px] text-[var(--text-primary-color)]" : "text-[12px] md:hover:text-[var(--text-primary-color)] md:hover:bg-[#0000000a]"} transition-colors`}
                                    // style={{
                                    //   maxHeight: isRegionExpanded
                                    //     ? `${leagues.length * 34 + 2}px`
                                    //     : "0px",
                                    // }}
                                    style={{
                                      order:
                                        orderConfigState.value[sport]
                                          ?.regions?.[region]?.leagues?.[league]
                                          ?.order || 999,
                                      display:
                                        orderConfigState.value[sport]
                                          ?.regions?.[region]?.leagues?.[league]
                                          ?.enabled === false
                                          ? "none"
                                          : "flex",
                                      // summarySports.value.config
                                      //   .find(
                                      //     (item) =>
                                      //       item.sport ===
                                      //       slugify(sport, {
                                      //         lower: true,
                                      //         strict: true,
                                      //         trim: true,
                                      //       }),
                                      //   )
                                      //   ?.regions.find(
                                      //     (r) =>
                                      //       r.region ===
                                      //       slugify(region, {
                                      //         lower: true,
                                      //         strict: true,
                                      //         trim: true,
                                      //       }),
                                      //   )
                                      //   ?.leagues.find(
                                      //     (l) =>
                                      //       l.league ===
                                      //       slugify(league, {
                                      //         lower: true,
                                      //         strict: true,
                                      //         trim: true,
                                      //       }),
                                      //   )?.order ?? 9999,
                                    }}
                                  >
                                    <div
                                      className={`flex w-full flex-col text-left `}
                                    >
                                      <span className="flex-1 text-left">
                                        {/* <LangBlock text={league} /> */}
                                        {translationState.value.translations[
                                          league
                                        ] || league}
                                      </span>
                                      <span className="text-[10px]">
                                        {/* <LangBlock text={region} /> */}
                                        {translationState.value.translations[
                                          region
                                        ] || region}
                                      </span>
                                    </div>
                                  </button>
                                );
                              })}
                          </div>
                        );
                      },
                    )
                  )}
                </div>
              </div>
            </div>
          );
        })}
    </div>
  );
};
