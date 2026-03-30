/** @jsxImportSource preact */
import { FunctionComponent } from "preact";
import {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "preact/hooks";
import { useLocation } from "wouter-preact";
import debounce from "lodash.debounce";
import { showSearchState } from "@/state/showSearchState";
import {
  baseUrl,
  BASE_ASSET_PUBLIC_URL,
  getAppConfig,
} from "@/shared/config/appConfig";
import { linkButtonOnClick } from "@/helpers/linkButtonClick";
import "@shoelace-style/shoelace/dist/components/dialog/dialog.js";
import "./style.css";
import { isOpenedMyBet } from "@/state/betState";
import { getTranslate, getTranslatedText } from "@/helpers/getTranslate";
import { PopularMatches } from "../Specials/PopularMatches";
import { isOpenedSidebar } from "@/state/isOpenedSidebar";
import { apiSearchEvents, tSearchEvent } from "@/api/apiSearchEvents";

const PAGE_SIZE = 10;

function formatDate(ts: number): string {
  const date = new Date(ts);
  const day = date.getDate().toString().padStart(2, "0");
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

function formatTime(ts: number): string {
  const date = new Date(ts);
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  return `${hours}:${minutes}`;
}

export const Search: FunctionComponent = () => {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchResults, setSearchResults] = useState<tSearchEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [selectedSport, setSelectedSport] = useState<string>("All");
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<any>(null);
  const searchRequestIdRef = useRef(0);

  const debouncedSearchRef = useRef(
    debounce(async (query: string) => {
      const q = query.trim();
      if (q.length <= 2) {
        setSearchResults([]);
        setHasMore(false);
        setLoading(false);
        return;
      }
      const requestId = ++searchRequestIdRef.current;
      setLoading(true);
      try {
        const results = await apiSearchEvents({
          q,
          limit: PAGE_SIZE,
          offset: 0,
        });
        if (requestId !== searchRequestIdRef.current) return;
        setSearchResults(results);
        setHasMore(results.length === PAGE_SIZE);
        setSelectedSport("All");
      } catch (error) {
        if (requestId !== searchRequestIdRef.current) return;
        console.error("Error searching events:", error);
        setSearchResults([]);
        setHasMore(false);
      } finally {
        if (requestId === searchRequestIdRef.current) {
          setLoading(false);
        }
      }
    }, 300),
  );

  useEffect(() => {
    if (showSearchState.value) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setSearchQuery("");
      setSearchResults([]);
      setHasMore(false);
      setLoading(false);
      setSelectedSport("All");
      searchRequestIdRef.current += 1;
      debouncedSearchRef.current.cancel();
    }
  }, [showSearchState.value]);

  useEffect(() => {
    debouncedSearchRef.current(searchQuery);
    return () => {
      debouncedSearchRef.current.cancel();
    };
  }, [searchQuery]);

  const isQueryActive = searchQuery.trim().length > 2;

  const listMatches = useMemo(() => {
    if (!searchResults.length) return [];
    if (selectedSport === "All") return searchResults;
    return searchResults.filter((m) => m.sport?.name === selectedSport);
  }, [searchResults, selectedSport]);

  const sportFilterList = useMemo(() => {
    if (!searchResults.length) return [];
    const sports = new Set<string>();
    searchResults.forEach((r) => {
      if (r.sport?.name) sports.add(r.sport.name);
    });
    return ["All", ...[...sports].sort()];
  }, [searchResults]);

  const handleViewMore = useCallback(async () => {
    const q = searchQuery.trim();
    if (q.length <= 2 || !hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await apiSearchEvents({
        q,
        limit: PAGE_SIZE,
        offset: searchResults.length,
      });
      if (next.length === 0) {
        setHasMore(false);
        return;
      }
      setSearchResults((prev) => [...prev, ...next]);
      setHasMore(next.length === PAGE_SIZE);
    } catch (error) {
      console.error("Error loading more search results:", error);
    } finally {
      setLoadingMore(false);
    }
  }, [searchQuery, hasMore, loadingMore, searchResults.length]);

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
    if (!listMatches.length) return;
    const sourceTexts = new Set<string>();
    listMatches.forEach((m) => {
      if (m.sport?.name) sourceTexts.add(m.sport.name);
      if (m.league?.name) sourceTexts.add(m.league.name);
      m.participants?.forEach((p) => {
        if (p?.name) sourceTexts.add(p.name);
      });
    });
    if (sourceTexts.size) getTranslate([...sourceTexts]);
  }, [listMatches, getAppConfig().lang]);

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
        <div className="flex flex-col gap-4 flex-1 overflow-hidden text-[var(--text-basic-color)]">
          <div className="flex searchBar items-center w-full gap-2">
            <div className="flex items-center w-full border border-[var(--border-color)] rounded-full py-2 bg-[var(--sub-element-color)] px-4">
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
                className="flex-1 w-full border-none text-[var(--text-basic-color)] bg-[var(--sub-element-color)] outline-none text-[14px]"
                placeholder="Search matches, leagues, sports, region..."
              />
            </div>
          </div>

          {isQueryActive && sportFilterList.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              {sportFilterList.map((sport) => (
                <button
                  key={sport}
                  type="button"
                  onClick={() => setSelectedSport(sport)}
                  className={`px-3 py-1.5 rounded-full text-[14px] font-medium transition-all ${
                    selectedSport === sport
                      ? "bg-[var(--highlight-background)] text-[var(--text-basic-color)]"
                      : "bg-[var(--sub-element-color)] text-[var(--text-basic-color)] hover:bg-[var(--highlight-background)]"
                  }`}
                >
                  {getTranslatedText(sport)}
                </button>
              ))}
            </div>
          )}

          <div className="flex-1 overflow-y-auto min-h-0 scrollbar-none">
            {!isQueryActive ? (
              <PopularMatches />
            ) : loading ? (
              <div className="flex justify-center py-8 text-[14px] text-[var(--text-sub-color)]">
                Searching…
              </div>
            ) : listMatches.length === 0 ? (
              <div className="flex justify-center py-8 text-center text-gray-500">
                <p>No results found for "{searchQuery}" &nbsp;</p>
                <p> Try a different search term</p>
              </div>
            ) : (
              <div className="flex w-full flex-col gap-1">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-[16px] font-semibold">
                    Results: {listMatches.length}
                    {selectedSport !== "All" &&
                    searchResults.length !== listMatches.length
                      ? ` (of ${searchResults.length})`
                      : ""}
                  </h3>
                </div>
                {listMatches.map((m) => (
                  <button
                    key={`${m.eventId}-${m.sportSlug}-${m.leagueSlug}`}
                    type="button"
                    onClick={(e) => {
                      linkButtonOnClick(
                        e,
                        `/event-view/pre-match/${m.sportSlug}/${m.regionSlug}/${m.leagueSlug}/${m.eventId}`,
                        setLocation,
                      );
                      showSearchState.value = false;
                      dialogRef.current?.hide();
                      isOpenedMyBet.value = false;
                      isOpenedSidebar.value = false;
                    }}
                    className="flex items-start gap-2 w-full text-left rounded-lg p-3 hover:bg-[var(--highlight-background)] border border-[var(--border-color)] bg-[var(--sub-element-secondary)] transition-colors"
                  >
                    <img
                      src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/sportsicons/${m.sportSlug}.png`}
                      alt=""
                      className="w-5 h-5 object-contain flex-shrink-0 mt-0.5 brightness-0 invert"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="text-[12px] text-[var(--text-sub-color)] truncate">
                        {getTranslatedText(m.league?.name ?? "")}
                      </span>
                      <span className="text-[14px] font-medium text-[var(--text-basic-color)] truncate mt-0.5">
                        {m.participants?.[0] && m.participants?.[1]
                          ? `${getTranslatedText(m.participants[0].name ?? "")} - ${getTranslatedText(m.participants[1].name ?? "")}`
                          : getTranslatedText(m.properties?.eventName ?? "")}
                      </span>
                      <span className="text-[12px] text-[var(--text-sub-color)] mt-0.5">
                        {formatDate(m.startDate)}, {formatTime(m.startDate)}
                      </span>
                    </div>
                  </button>
                ))}
                {hasMore && (
                  <div className="flex justify-center pt-2 pb-2">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() => void handleViewMore()}
                      className="text-[14px] font-medium text-[var(--text-basic-color)] hover:text-[var(--text-primary-color)] disabled:opacity-50"
                    >
                      {loadingMore ? "Loading…" : "View more…"}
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
