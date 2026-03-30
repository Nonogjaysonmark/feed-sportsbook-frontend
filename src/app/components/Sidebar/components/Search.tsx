import { FunctionComponent } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import debounce from "lodash.debounce";
import { SearchResultPanel } from "./SearchResultPanel";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { useTranslate } from "@/shared/i18n/i18n";
import { apiSearchEvents, tSearchEvent } from "@/api/apiSearchEvents";

export const Search: FunctionComponent = () => {
  const { t } = useTranslate("sidebar");

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchResultsPanelRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchResults, setSearchResults] = useState<tSearchEvent[]>([]);
  const [showSearchResults, setShowSearchResults] = useState<boolean>(false);

  // Create debounced search function
  const debouncedSearchRef = useRef(
    debounce(async (query: string) => {
      if (query.length > 2) {
        const results = await apiSearchEvents({
          q: query,
          limit: 10,
          offset: 0,
        });
        setSearchResults(results);
        setShowSearchResults(results.length > 0);
      } else {
        setSearchResults([]);
        setShowSearchResults(false);
      }
    }, 300),
  );

  // Handle search query changes with debounce
  useEffect(() => {
    debouncedSearchRef.current(searchQuery);

    // Cleanup: cancel pending debounced calls on unmount
    return () => {
      debouncedSearchRef.current.cancel();
    };
  }, [searchQuery]);

  // Handle click outside to close search results
  useEffect(() => {
    if (!showSearchResults) return;

    const handlePointerDown = (event: PointerEvent) => {
      const container = searchContainerRef.current;
      const panel = searchResultsPanelRef.current;

      // If refs aren't ready yet, don't close.
      if (!container || !panel) return;

      const path = (event.composedPath?.() ?? []) as EventTarget[];

      console.log("composed path", path);

      const clickedInside = path.includes(container) || path.includes(panel);

      if (!clickedInside) {
        setShowSearchResults(false);
      }
    };

    // Pointer events are usually best for this
    document.addEventListener("pointerdown", handlePointerDown, true);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
    };
  }, [showSearchResults]);

  const handleCloseSearch = () => {
    setSearchQuery("");
    setSearchResults([]);
    setShowSearchResults(false);
    if (searchInputRef.current) {
      searchInputRef.current.value = "";
    }
  };

  return (
    <div
      className="flex items-center justify-center w-full rounded-[4px]"
      ref={searchContainerRef}
    >
      <div className="w-full h-full bg-[var(--background-color)] rounded-[4px] border-[1px] border-white/15 pr-9 relative">
        <input
          ref={searchInputRef}
          type="text"
          placeholder={t("searchPlaceholder")}
          value={searchQuery}
          onChange={(e) => setSearchQuery((e.target as HTMLInputElement).value)}
          className="flex items-center justify-center w-full h-full bg-transparent border-none outline-none placeholder: px-2 py-2"
        />
        <img
          src={`${BASE_ASSET_PUBLIC_URL}/icons/search.png`}
          className="w-5 h-5 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
        />
      </div>
      {showSearchResults && (
        <SearchResultPanel
          results={searchResults}
          onClose={handleCloseSearch}
          panelRef={searchResultsPanelRef}
        />
      )}
    </div>
  );
};
