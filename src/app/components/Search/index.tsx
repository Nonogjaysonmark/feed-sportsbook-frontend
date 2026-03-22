/** @jsxImportSource preact */
import { FunctionComponent } from "preact";
import { useState, useEffect, useRef, useMemo } from "preact/hooks";
import { useLocation } from "wouter-preact";
import { showSearchState } from "@/state/showSearchState";
import {
  searchSummarySports,
  SearchMatchItem,
  SearchSummaryResult,
} from "@/helpers/searchSummarySports";
import {
  baseUrl,
  BASE_ASSET_PUBLIC_URL,
  getAppConfig,
} from "@/shared/config/appConfig";
import { isMobile } from "@/state/isMobile";
import { linkButtonOnClick } from "@/helpers/linkButtonClick";
import "@shoelace-style/shoelace/dist/components/dialog/dialog.js";
import "./style.css";
import { isOpenedMyBet } from "@/state/betState";
import { getTranslate, getTranslatedText } from "@/helpers/getTranslate";
import { PopularMatches } from "../Specials/PopularMatches";
import { isOpenedSidebar } from "@/state/isOpenedSidebar";

const INITIAL_RESULTS_COUNT = 10;
const STEP_VIEW_MORE = 10;

function formatEventDate(ts?: number): string {
  if (ts == null) return "";
  const d = new Date(ts);
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const Search: FunctionComponent = () => {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchResults, setSearchResults] =
    useState<SearchSummaryResult | null>(null);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [visibleCount, setVisibleCount] = useState<number>(
    INITIAL_RESULTS_COUNT,
  );
  const [selectedSport, setSelectedSport] = useState<string>("All");
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<any>(null);
  useEffect(() => {
    if (showSearchState.value) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setSearchQuery("");
      setSearchResults(null);
      setHasSearched(false);
      setVisibleCount(INITIAL_RESULTS_COUNT);
    }
  }, [showSearchState.value]);

  const handleSearch = (query: string) => {
    if (!query.trim()) {
      setSearchResults(null);
      setHasSearched(false);
      return;
    }
    setHasSearched(true);
    const result = searchSummarySports(query);
    setSearchResults(result);
    setVisibleCount(INITIAL_RESULTS_COUNT);
    setSelectedSport("All");
  };

  const handleKeyPress = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch(searchQuery);
    }
  };

  const listMatches = useMemo(() => {
    if (!searchResults) return [];
    if (selectedSport === "All") return searchResults.matches;
    return searchResults.matches.filter((m) => m.sport === selectedSport);
  }, [searchResults, selectedSport]);

  const visibleMatches = useMemo(
    () => listMatches.slice(0, visibleCount),
    [listMatches, visibleCount],
  );
  const hasMore = listMatches.length > visibleCount;
  const sportFilterList = useMemo(() => {
    if (!searchResults?.sports.length) return [];
    return ["All", ...[...searchResults.sports].sort()];
  }, [searchResults]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (showSearchState.value) {
      dialog.show();
    } else {
      dialog.hide();
    }

    const handleRequestClose = () => {
      showSearchState.value = false;
    };

    const handleAfterHide = () => {
      showSearchState.value = false;
    };

    dialog.addEventListener("sl-request-close", handleRequestClose);
    dialog.addEventListener("sl-after-hide", handleAfterHide);

    return () => {
      dialog.removeEventListener("sl-request-close", handleRequestClose);
      dialog.removeEventListener("sl-after-hide", handleAfterHide);
    };
  }, [showSearchState.value]);

  useEffect(() => {
    if (getAppConfig().lang === "en") return;
    if (!listMatches.length && !searchResults?.sports?.length) return;
    const sourceTexts = new Set<string>();
    if (searchResults?.sports?.length) {
      searchResults.sports.forEach((s) => sourceTexts.add(s));
    }
    listMatches.forEach((m) => {
      if (m.sport) sourceTexts.add(m.sport);
      if (m.league) sourceTexts.add(m.league);
      if (m.participants) m.participants.forEach((p) => sourceTexts.add(p));
    });
    if (sourceTexts.size) getTranslate([...sourceTexts]);
  }, [listMatches, searchResults, getTranslate, getAppConfig().lang]);

  return (
    <>
      <sl-dialog
        ref={dialogRef}
        open={showSearchState.value}
        onSlRequestClose={() => (showSearchState.value = false)}
        onSlAfterHide={() => (showSearchState.value = false)}
        onSlClose={() => (showSearchState.value = false)}
        className="searchDialog mx-auto my-auto rounded-[24px] pb-4 flex flex-col"
      >
        <div className="flex flex-col gap-4 flex-1 overflow-hidden text-[var(--text-basic-color-dark)]">
          {/* Search Bar */}
          <div className="flex searchBar items-center w-full gap-2">
            <div className="flex items-center w-full border border-[var(--border-color-dark)] rounded-full py-2 bg-background-element px-4">
              <img
                src={`${baseUrl}/assets/icons/search-small.svg`}
                className="w-4 h-4 mr-2 opacity-50 brightness-0 invert"
                alt="Search"
              />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onInput={(e) =>
                  setSearchQuery((e.target as HTMLInputElement).value)
                }
                onKeyPress={handleKeyPress}
                className="flex-1 w-full border-none text-[var(--text-basic-color-dark)] bg-[var(--background-element)] outline-none text-[14px]"
                placeholder="Search matches, leagues, sports, region..."
              />
            </div>
            {/* <ModalClose /> */}
          </div>

          {/* Sport filter (when searched) */}
          {hasSearched && sportFilterList.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              {sportFilterList.map((sport) => (
                <button
                  key={sport}
                  onClick={() => setSelectedSport(sport)}
                  className={`px-3 py-1.5 rounded-full text-[14px] font-medium transition-all ${
                    selectedSport === sport
                      ? "bg-[var(--highlight-background-dark)] text-[var(--text-basic-color-dark)]"
                      : "bg-[var(--background-element)] text-[var(--text-basic-color-dark)] hover:bg-[var(--highlight-background-dark)]"
                  }`}
                >
                  {getTranslatedText(sport)}
                </button>
              ))}
            </div>
          )}

          <div className="flex-1 overflow-y-auto min-h-0 scrollbar-none">
            {!hasSearched ? (
              // <div className="flex justify-center py-8 text-gray-500 text-[14px]">
              //   {/* Type to search matches, leagues, sports, region */}
              //   <PopularMatches />
              // </div>
              <PopularMatches />
            ) : listMatches.length === 0 ? (
              <div className="flex justify-center py-8 text-center text-gray-500">
                <p className="text-[16px]">No results found</p>
                <p className="text-[14px] mt-2">Try a different search term</p>
              </div>
            ) : (
              <div className="flex w-full flex-col gap-1">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-[16px] font-semibold">
                    Results: {listMatches.length}
                  </h3>
                </div>
                {visibleMatches.map((m: SearchMatchItem) => {
                  return (
                    <button
                      key={`${m.eventId}-${m.sport}-${m.league}`}
                      type="button"
                      onClick={(e) => {
                        linkButtonOnClick(
                          e,
                          `/event-view/pre-match/${m.sport}/${m.region}/${m.league}/${m.eventId}`,
                          setLocation,
                        );
                        showSearchState.value = false;
                        dialogRef.current?.hide();
                        isOpenedMyBet.value = false;
                        isOpenedSidebar.value = false;
                      }}
                      className="flex items-start gap-2 w-full text-left rounded-lg p-3 hover:bg-[var(--highlight-background-dark)] border border-[var(--border-color-dark)] bg-[var(--sub-element-secondary-dark)] transition-colors"
                    >
                      <img
                        src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/sportsicons/${m.sport}.png`}
                        alt=""
                        className="w-5 h-5 object-contain flex-shrink-0 mt-0.5 brightness-0 invert"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-[14px] font-medium text-[var(--text-basic-color-dark)] truncate">
                          {m.participants ? (
                            <>
                              {m.participants
                                .map((p) => getTranslatedText(p))
                                .join(" - ")}{" "}
                              | {getTranslatedText(m.league || "")}
                            </>
                          ) : (
                            getTranslatedText(m.league || "")
                          )}
                        </span>
                        {m.startDate != null && (
                          <span className="text-[12px] text-[var(--text-sub-color-dark)] mt-0.5">
                            {formatEventDate(m.startDate)}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
                {hasMore && (
                  <div className="flex justify-center pt-2 pb-2">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + STEP_VIEW_MORE)}
                      className="text-[14px] font-medium text-[var(--text-basic-color-dark)] hover:text-[var(--text-primary-color-dark)]"
                    >
                      View more...
                    </button>
                    s
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </sl-dialog>
    </>
  );
};
