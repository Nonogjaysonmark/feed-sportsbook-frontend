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
import { baseUrl, BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { isMobile } from "@/state/isMobile";
import { linkButtonOnClick } from "@/helpers/linkButtonClick";
import "@shoelace-style/shoelace/dist/components/dialog/dialog.js";
import "./style.css";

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

  return (
    <>
      <sl-dialog
        open={showSearchState.value}
        onSlAfterHide={() => (showSearchState.value = false)}
        className="searchDialog mx-auto my-auto rounded-[24px] py-4 flex flex-col"
      >
        <div className="flex flex-col gap-4 flex-1 overflow-hidden pt-6">
          {/* Search Bar */}
          <div className="flex searchBar items-center w-full gap-2">
            <div className="flex items-center w-full border border-gray-300 rounded-full py-2 bg-white px-4">
              <img
                src={`${baseUrl}/assets/icons/search-small.svg`}
                className="w-4 h-4 mr-2 opacity-50 brightness-0"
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
                className="flex-1 w-full border-none outline-none text-[14px]"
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
                      ? "bg-blue-500 text-white"
                      : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                  }`}
                >
                  {sport}
                </button>
              ))}
            </div>
          )}

          <div className="flex-1 overflow-y-auto min-h-0">
            {!hasSearched ? (
              <div className="flex justify-center py-8 text-gray-500 text-[14px]">
                Type to search matches, leagues, sports, region
              </div>
            ) : listMatches.length === 0 ? (
              <div className="flex justify-center py-8 text-center text-gray-500">
                <p className="text-[16px]">No results found</p>
                <p className="text-[14px] mt-2">Try a different search term</p>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-[16px] font-semibold">
                    Results: {listMatches.length}
                  </h3>
                </div>
                {visibleMatches.map((m: SearchMatchItem) => {
                  const label = m.participantNames
                    ? `${m.participantNames} | ${m.league}`
                    : m.league;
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
                        if (isMobile.value) showSearchState.value = false;
                      }}
                      className="flex items-start gap-2 w-full text-left rounded-lg p-3 hover:bg-gray-100 border border-gray-200 bg-white transition-colors"
                    >
                      <img
                        src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/sportsicons/${m.sport}.png`}
                        alt=""
                        className="w-5 h-5 object-contain flex-shrink-0 mt-0.5"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-[14px] font-medium text-gray-900 truncate">
                          {label}
                        </span>
                        {m.startDate != null && (
                          <span className="text-[12px] text-gray-500 mt-0.5">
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
                      className="text-[14px] font-medium text-blue-500 hover:text-blue-600 hover:underline"
                    >
                      View more...
                    </button>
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
