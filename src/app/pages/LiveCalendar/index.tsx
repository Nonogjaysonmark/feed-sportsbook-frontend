/** @jsxImportSource preact */
import { FunctionComponent } from "preact";
import { useState, useRef, useEffect } from "preact/hooks";
import { sidebarItemsCybet } from "@/shared/utils/Sports";
import { BetSlip } from "@/app/components/BetSlip";
import { FavoritesBox } from "@/app/components/FavoritesBox";
import { SelectItem } from "@/app/components/Select";
import { Select } from "@/app/components/Select";
import { DateSelector } from "@/app/pages/LiveCalendar/components/DateSelector";
import { LiveCalendarEventComponent } from "@/app/pages/LiveCalendar/components/LiveCalendarEventComponent";
import { LiveCalendarLoader } from "@/app/pages/LiveCalendar/components/LiveCalendarLoader";
import { isMobile } from "@/state/isMobile";
import { useTranslate } from "@/shared/i18n/i18n";
import {
  apiGetUpcomingMatches,
  tGetUpcomingEventIdsResponse,
} from "@/api/special-matches/apiGetUpcomingMatches";
import { tBasicEvent } from "@/types/tBasicEvent";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { apiGetSports } from "@/api/entities/apiGetSports";
import { tSport } from "@/api/entities/apiGetSports";
import { getAppConfig } from "@/shared/config/appConfig";

export const LiveCalendar: FunctionComponent = () => {
  const { t } = useTranslate("liveCalendar");
  const [selectedSports, setSelectedSports] = useState<string[]>(["soccer"]); // Football by default (committed when dropdown closes)
  const [draftSports, setDraftSports] = useState<string[]>(["soccer"]); // In-progress selection while dropdown is open
  const [isSportSelectOpen, setIsSportSelectOpen] = useState(false);
  const [showSportDropdown, setShowSportDropdown] = useState(false);
  const sportDropdownRef = useRef<HTMLDivElement>(null);
  const [sportsList, setSportsList] = useState<tSport[]>([]);
  const [selectedMarket, setSelectedMarket] = useState<string>("winner");

  const [selectedTimeStamp, setSelectedTimeStamp] = useState<number>();
  const [liveCalendarEvents, setLiveCalendarEvents] = useState<tBasicEvent[]>();
  const [loading, setLoading] = useState<boolean>(true);
  const { lang } = getAppConfig();
  const marketLabels = {
    winner: ["W1", "X", "W2"],
    total: ["OVER", "UNDER"],
    handicap: ["HOME", "AWAY"],
  };

  useEffect(() => {
    (async () => {
      const res = await apiGetSports();
      setSportsList([
        { slug: "all", providerId: 0, translations: { en: "All" } },
        ...res,
      ]);
    })();
  }, []);

  // Apply selection only when dropdown closes (commit)
  const handleSportSelectClose = (open: boolean) => {
    setIsSportSelectOpen(open);
    if (open) {
      setDraftSports(selectedSports);
    } else {
      setSelectedSports(draftSports);
    }
  };

  // Update draft while dropdown is open (same logic as before, but for draft)
  const handleDraftSports = (key: any) => {
    const draftAll = draftSports.includes(sportsList[0]?.slug ?? "all");
    if (draftAll) {
      if (!key.includes(sportsList[0].slug)) {
        setDraftSports([]);
        return;
      }
      setDraftSports(
        key.filter((sport: string) => sport !== sportsList[0].slug),
      );
      return;
    }
    if (key.includes(sportsList[0].slug)) {
      const allSports = sportsList.map((sport) => sport.slug) as string[];
      setDraftSports(allSports);
      return;
    }
    setDraftSports(key);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!showSportDropdown) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        sportDropdownRef.current &&
        !sportDropdownRef.current.contains(target)
      ) {
        setShowSportDropdown(false);
      }
    };

    const timeoutId = setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside);
    }, 10);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showSportDropdown]);

  useEffect(() => {
    const fetchEvents = async () => {
      if (!selectedTimeStamp) setSelectedTimeStamp(new Date().getTime());
      if (selectedSports.length === 0 || loading) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const timeStamp = new Date().getTime();
        let startTime = timeStamp;
        if (selectedTimeStamp && selectedTimeStamp > timeStamp)
          startTime = selectedTimeStamp;
        const sports = selectedSports.includes("all")
          ? (sportsList.map((sport) => sport.slug) as string[])
          : selectedSports;

        const res = await apiGetUpcomingMatches(
          {
            from: startTime,
            to: selectedTimeStamp
              ? selectedTimeStamp + 1000 * 60 * 60 * 24
              : timeStamp + 1000 * 60 * 60 * 24,
          },
          {
            sport: sports,
            includeMarket: 1,
          },
        );

        const newEvents: tBasicEvent[] = [];
        // res.forEach((sport) => {
        //   sport.regions.forEach((region) => {
        //     region.leagues.forEach((league) => {
        //       league.matches.forEach((match) => {
        //         newEvents.push({
        //           eventId: match.eventId,
        //           sportSlug: sport.sportSlug,
        //           sportName: sport.sport.name,
        //           regionSlug: region.regionSlug,
        //           regionName: region.region?.name,
        //           leagueSlug: league.leagueSlug,
        //           leagueName: league.league?.name,
        //           startDate: match.startDate,
        //           status: match.status,
        //           markets: match.markets,
        //           marketCount: match.marketTotalCount,
        //           participants: match.participants,
        //         });
        //       });
        //     });
        //   });
        // });

        setLiveCalendarEvents(
          newEvents.sort((a, b) => a.startDate - b.startDate),
        );
      } catch (error) {
        console.error("Error fetching live calendar events:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, [selectedTimeStamp, selectedSports]);

  return (
    <div className="flex w-full h-full overflow-hidden">
      <div className="flex flex-col w-full h-full p-2 gap-2">
        <div
          className={`flex w-full items-center gap-[10px] pb-[10px] ${isMobile.value ? "flex-col" : ""}`}
        >
          {/* Left side: sport dropdown */}
          <Select
            onSelect={(key: any) => {
              handleDraftSports(key);
            }}
            onOpenChange={handleSportSelectClose}
            label={t("sports")}
            placeholder={t("selectSports")}
            value={isSportSelectOpen ? draftSports : selectedSports}
            className={`${isMobile.value ? "w-full" : "w-[420px]"}`}
            classNames={{
              trigger: "bg-white/10 text-[14px]",
              panel:
                "bg-[var(--background-color)] rounded-4px max-h-[245px] overflow-y-auto gap-[2px] scrollbar-none",
              item: "bg-white/10",
            }}
            showCheckbox={true}
          >
            {sportsList.map((sport) => (
              <SelectItem
                key={sport.slug}
                value={sport.slug}
                className={`rounded-[4px] ${(isSportSelectOpen ? draftSports : selectedSports).includes(sport.slug) ? "bg-white/20" : ""}`}
              >
                <div className="flex items-center gap-2">
                  <img
                    src={`${BASE_ASSET_PUBLIC_URL}/sportsicons/${sport.translations["en"]}.png`}
                    alt={sport.slug}
                    onError={(e) => {
                      e.currentTarget.src = `${BASE_ASSET_PUBLIC_URL}/icons/all-sports.png`;
                    }}
                    className="w-[13px] h-[13px]"
                  />
                  <span className="text-[12px]">
                    {sport.translations[lang]}
                  </span>
                </div>
              </SelectItem>
            ))}
          </Select>

          {/* Right side: pill/date tabs */}
          <DateSelector
            selectDate={(timeStamp: number) => {
              setSelectedTimeStamp(timeStamp);
            }}
          />
        </div>
        <div className="flex flex-col gap-2 w-full overflow-y-auto">
          <div className="w-full gap-2">
            <div className="flex w-full rounded-[4px] h-[28px] gap-[2px] items-center">
              <Select
                onSelect={(key: any) => {
                  setSelectedMarket(key);
                }}
                value={selectedMarket}
                className={`${isMobile.value ? "w-[calc(50%)]" : ""}`}
                classNames={{
                  trigger:
                    "bg-white/15 h-[28px] text-[12px]  rounded-l-[4px] rounded-r-none uppercase py-[2px] px-3",
                  panel:
                    "rounded-4px max-h-[245px] overflow-y-auto gap-[2px] bg-[var(--background-color)]",
                  item: "bg-white/15",
                }}
                defaultSelected="winner"
              >
                <SelectItem
                  value="winner"
                  className={`rounded-[4px] py-1 bg-white/15 ${selectedMarket === "winner" ? "bg-white/25" : ""}`}
                >
                  {t("winner")}
                </SelectItem>
                <SelectItem
                  value="total"
                  className={`rounded-[4px] py-1 bg-white/15 ${selectedMarket === "total" ? "bg-white/25" : ""}`}
                >
                  {t("total")}
                </SelectItem>
                <SelectItem
                  value="handicap"
                  className={`rounded-[4px] py-1 bg-white/15 ${selectedMarket === "handicap" ? "bg-white/25" : ""}`}
                >
                  {t("handicap")}
                </SelectItem>
              </Select>
              <div
                className={`flex ${isMobile.value ? "w-[calc(50%)]" : "w-full"} rounded-r-[4px] overflow-hidden h-full bg-white/15 gap-[2px] items-center justify-end`}
              >
                <div
                  className={`flex ${isMobile.value ? "w-full" : "w-[315px]"} h-full gap-[1px]`}
                >
                  {marketLabels[
                    selectedMarket as keyof typeof marketLabels
                  ].map((label: string) => (
                    <div
                      key={label}
                      className="flex text-[11px] w-full h-full bg-white/20 items-center justify-center"
                    >
                      {label}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col w-full gap-[2px]">
            {loading ? (
              <LiveCalendarLoader eventsCount={4} />
            ) : (
              liveCalendarEvents
                ?.filter((event) => event.regionSlug !== undefined)
                .map((event) => (
                  <div
                    className="flex w-full h-full"
                    style={{ height: "-webkit-fill-available" }}
                  >
                    <LiveCalendarEventComponent
                      key={event.eventId}
                      event={event}
                      selectedMarket={selectedMarket}
                    />
                  </div>
                ))
            )}
          </div>
        </div>
      </div>

      <div
        className={`${isMobile.value ? "fixed bottom-[64px] bg-[var(--background-color)] w-full p-1 scrollbar-hide" : "flex flex-col shrink-0 min-y-0 w-[320px]"} overflow-y-auto scrollbar-none mt-2 mr-2`}
        style={{ maxHeight: "-webkit-fill-available" }}
      >
        {!isMobile.value && <FavoritesBox />}
        <BetSlip />
      </div>
    </div>
  );
};
