import { FunctionComponent } from "preact";
import { configState, outRightSummarySports } from "@/state/summarySports";
import { useEffect, useMemo, useState } from "preact/hooks";
import { storeEvent } from "@/helpers/storeEvent";
import { apiGetMatches } from "@/api/apiGetMatches";
import { BASE_ASSET_PUBLIC_URL, getAppConfig } from "@/shared/config/appConfig";
import { SportsList } from "../SportsList";
import { storeState } from "@/state/storeState";
import { MarketComponent } from "../MarketsBoard/components/MarketComponent";
import { UpcomingMatchesLoader } from "../Loading";
import { getTranslate, getTranslatedText } from "@/helpers/getTranslate";

export const OutrightMatches: FunctionComponent = () => {
  const [selectedSport, setSelectedSport] = useState<string>("Soccer");
  const [loading, setLoading] = useState<boolean>(true);
  const { baseTheme } = getAppConfig();
  const sportsWithCount = useMemo<
    { count: number; name: string; slug: string }[]
  >(() => {
    const result: { count: number; name: string; slug: string }[] = [];
    Object.keys(outRightSummarySports.value).forEach((sport) => {
      result.push({
        count: Object.keys(outRightSummarySports.value[sport]).reduce(
          (regionAcc, region) => {
            return (
              regionAcc +
              Object.keys(outRightSummarySports.value[sport][region]).reduce(
                (leagueAcc, league) => {
                  return (
                    leagueAcc +
                    Object.keys(
                      outRightSummarySports.value[sport][region][league],
                    ).length
                  );
                },
                0,
              )
            );
          },
          0,
        ),
        name: sport,
        slug: sport,
      });
    });
    return result;
  }, [outRightSummarySports.value]);

  useEffect(() => {
    (async () => {
      const lang = getAppConfig().lang;
      if (lang === "en") return;
      const data = outRightSummarySports.value;
      if (!data || !Object.keys(data).length) return;
      const sourceTexts: string[] = [];
      for (const sport of Object.keys(data)) {
        sourceTexts.push(sport);
        for (const region of Object.keys(data[sport] ?? {})) {
          sourceTexts.push(region);
          for (const league of Object.keys(data[sport][region] ?? {})) {
            sourceTexts.push(league);
          }
        }
      }
      await getTranslate([...new Set(sourceTexts)]);
    })();
  }, [outRightSummarySports.value]);

  useEffect(() => {
    (async () => {
      const eventsTemp: Record<number, { region: string; league: string }> = {};
      try {
        const promises = Object.keys(
          outRightSummarySports.value?.[selectedSport] || {},
        ).flatMap((r) => {
          const eventIds = Object.keys(
            outRightSummarySports.value?.[selectedSport]?.[r] || {},
          )?.flatMap(
            (l) =>
              Object.keys(
                (outRightSummarySports.value?.[selectedSport]?.[r] as any)?.[
                  l
                ] || {},
              ).map((m) => {
                eventsTemp[parseInt(m)] = {
                  region: r,
                  league: l,
                };
                return parseInt(m);
              }) || [],
          );
          if (eventIds.length === 0) return [];
          // pendingDeleteRef.current.push(...eventIds);
          return apiGetMatches(eventIds || []).then((res) => ({
            events: res,
          }));
        });
        const results = await Promise.all(promises);
        // if (cancelled) return;
        results.forEach(({ events }) => {
          events.forEach((event) => {
            storeEvent({
              ...event,
              ...eventsTemp[event.id],
              sport: selectedSport,
            });
          });
        });
      } catch (error) {
        console.error("Error fetching outright matches:", error);
      } finally {
        setLoading(false);
      }
    })();
  }, [outRightSummarySports.value, selectedSport]);

  return (
    <div
      className={`flex flex-col w-full md:p-2 min-h-0 ${baseTheme === "dark" ? "text-[var(--text-basic-color-dark)]" : "text-[var(--text-basic-color)]"} rounded-[4px]`}
    >
      <div className="flex flex-col w-full gap-[10px]">
        <div className="flex flex-1 items-center gap-2">
          <img
            src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/live.png`}
            className="w-[24px] h-[24px] object-contain"
          />
          <span className="text-[20px] font-bold">outright-winners</span>
        </div>

        <div className="flex w-full pb-[10px]">
          <SportsList
            sportsData={sportsWithCount}
            selectedSport={
              selectedSport || sportsWithCount[0]?.slug || "Soccer"
            }
            onSelectSport={setSelectedSport}
            theme="dark"
            loading={loading}
          />
        </div>
      </div>
      {loading ? (
        <UpcomingMatchesLoader matchesCount={4} />
      ) : (
        <div className="flex flex-col w-full">
          {Object.keys(outRightSummarySports.value[selectedSport] || {}).map(
            (region) => {
              // const r = summarySports.value.config
              //   .find(
              //     (s) =>
              //       s.sport ===
              //       slugify(selectedSport, {
              //         lower: true,
              //         strict: true,
              //         trim: true,
              //       }),
              //   )
              //   ?.regions.find(
              //     (r) =>
              //       r.region ===
              //       slugify(region, { lower: true, strict: true, trim: true }),
              //   );
              return (
                <div
                  key={region}
                  className="flex flex-col w-full"
                  style={{
                    order:
                      configState.value[selectedSport]?.regions?.[region]
                        ?.order ?? 999,
                  }}
                >
                  {Object.keys(
                    outRightSummarySports.value[selectedSport][region] || {},
                  ).map((league) => {
                    // const l = r?.leagues.find(
                    //   (l) =>
                    //     l.league ===
                    //     slugify(league, {
                    //       lower: true,
                    //       strict: true,
                    //       trim: true,
                    //     }),
                    // );
                    return (
                      <details
                        key={league}
                        className="flex flex-col w-full gap-2 group/l"
                        style={{
                          order:
                            configState.value[selectedSport]?.regions?.[region]
                              ?.leagues?.[league]?.order ?? 999,
                        }}
                      >
                        <summary className="flex w-full justify-between items-center gap-2 py-2 px-3 rounded-lg bg-[var(--background-element)] cursor-pointer">
                          <span className="text-[16px] font-bold">
                            {getTranslatedText(region)} -{" "}
                            {getTranslatedText(league)}
                          </span>
                          <sl-icon
                            name="chevron-down"
                            className="w-4 h-4 opacity-60 chevron-down-icon ml-1 transition-transform duration-200 ease-out group-open/l:rotate-180"
                          />
                        </summary>
                        <div className="flex flex-col w-full gap-1 pb-2">
                          {Object.values(
                            outRightSummarySports.value[selectedSport][region][
                              league
                            ] || {},
                          ).map((match) => {
                            const markets =
                              storeState.value?.[match.id]?.value.markets;
                            if (!markets)
                              return (
                                <span className="flex items-center justify-center w-full py-4 text-[12px]">
                                  There is no available market
                                </span>
                              );
                            return (
                              <details
                                key={match}
                                open={true}
                                className="flex flex-col w-full gap-1 bg-[var(--sub-element-color-dark)] text-[var(--text-basic-color-dark)] rounded-lg border border-[var(--border-color-dark)] group p-2 group/e"
                              >
                                <summary className="flex w-full items-center gap-2 cursor-pointer justify-between">
                                  <span className="text-[14px]">
                                    {getTranslatedText(
                                      match.participants?.[0]?.name || "",
                                    )}
                                  </span>
                                  <sl-icon
                                    name="chevron-down"
                                    className="w-4 h-4 opacity-60 chevron-down-icon ml-1 transition-transform duration-200 ease-out group-open/e:rotate-180"
                                  />
                                </summary>
                                <div className="flex flex-col w-full rounded-[8px] gap-2 p-2">
                                  {Object.values(markets || {}).map(
                                    (marketSig) => (
                                      <MarketComponent
                                        key={marketSig.value.id}
                                        marketId={marketSig.value.id}
                                        eventId={match.id}
                                        theme="dark"
                                      />
                                    ),
                                  )}
                                </div>
                              </details>
                            );
                          })}
                        </div>
                      </details>
                    );
                  })}
                </div>
              );
            },
          )}
        </div>
      )}
    </div>
  );
};
