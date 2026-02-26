/** @jsxImportSource preact */
import { useCallback, useEffect, useRef } from "preact/hooks";
import EmblaCarousel, { EmblaCarouselType } from "embla-carousel";
import "./style.scss";
import { popularMatchesState } from "@/state/eventState";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import "@shoelace-style/shoelace/dist/components/icon/icon.js";
import "@shoelace-style/shoelace/dist/themes/light.css";
import { MarketType } from "@/shared/utils/Market";
import { prematchMarkets } from "@/state/prematchMarkets";
import { liveMarkets } from "@/state/liveMarkets";
import { Market } from "../MatchesBoard/components/Match/Market";
import { tEvent } from "@/types/tEvent";

const slides = [
  {
    id: "1",
    image: `${BASE_ASSET_PUBLIC_URL}/images/stoiximan/banner-1.webp`,
    title: "100% Welcome Bonus",
    overImg: `${BASE_ASSET_PUBLIC_URL}/images/stoiximan/banner-background.webp`,
  },
  {
    id: "2",
    image: `${BASE_ASSET_PUBLIC_URL}/images/stoiximan/banner-2.webp`,
    overImg: `${BASE_ASSET_PUBLIC_URL}/images/stoiximan/banner-background.webp`,
  },
  {
    id: "5",
    overImg: `${BASE_ASSET_PUBLIC_URL}/images/stoiximan/banner-5.webp`,
  },
  {
    id: "3",
    image: `${BASE_ASSET_PUBLIC_URL}/images/stoiximan/banner-3.webp`,
    overImg: `${BASE_ASSET_PUBLIC_URL}/images/stoiximan/banner-background.webp`,
  },
  {
    id: "4",
    image: `${BASE_ASSET_PUBLIC_URL}/images/stoiximan/banner-4.webp`,
    overImg: `${BASE_ASSET_PUBLIC_URL}/images/stoiximan/banner-background.webp`,
  },
];

const formatEventTime = (event: tEvent | undefined): string => {
  if (!event?.startDate) return "22:00";
  const d = new Date(event.startDate);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
};

// return 'today' if the event is today (local), otherwise return M/D (e.g. 2/17)
const formatEventDate = (event: tEvent | undefined): string => {
  if (!event?.startDate) return "";
  const d = new Date(event.startDate);
  const now = new Date();
  if (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  ) {
    return "Today";
  }
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

export const EmblaBanner = () => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const emblaApiRef = useRef<EmblaCarouselType | null>(null);

  useEffect(() => {
    if (!viewportRef.current) return;

    const api = EmblaCarousel(viewportRef.current, {
      loop: true,
      align: "start",
      containScroll: "trimSnaps",
      dragFree: false,
    });

    emblaApiRef.current = api;

    const onResize = () => api.reInit();
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      api.destroy();
    };
  }, []);

  const scrollPrev = useCallback(() => emblaApiRef.current?.scrollPrev(), []);
  const scrollNext = useCallback(() => emblaApiRef.current?.scrollNext(), []);

  // helper to normalize different market wrappers to the raw market object
  const normalizeMarket = (m: any) =>
    (m && (m.market || m.marketInfo || m)) || undefined;

  const getSelectedMarket = (
    event: tEvent,
    marketSlug: string,
  ): MarketType | undefined => {
    // normalize market list from event
    const markets: any[] = (event.markets || [])
      .map(normalizeMarket)
      .filter(Boolean);
    if (!Array.isArray(markets) || markets.length === 0) return undefined;

    if (event.status === "Not started yet") {
      return markets.find((m) => {
        const prematchId = prematchMarkets.value?.[marketSlug]?.marketInfo?.id;
        const propsId =
          (m as any)?.properties?.id ??
          (m as any)?.id ??
          (m as any)?.marketInfo?.id;
        const name = ((m as any)?.name || "").toLocaleLowerCase();
        return (
          (prematchId != null && propsId === prematchId) ||
          name.includes("match result") ||
          name.includes("winner") ||
          (marketSlug && name.includes(marketSlug.toLocaleLowerCase()))
        );
      });
    } else {
      return markets.find((m) => {
        const liveId = liveMarkets.value?.[marketSlug]?.marketInfo?.id;
        const propsId =
          (m as any)?.properties?.id ??
          (m as any)?.id ??
          (m as any)?.marketInfo?.id;
        const name = ((m as any)?.name || "").toLocaleLowerCase();
        return (
          (liveId != null && propsId === liveId) ||
          name.includes("match result") ||
          name.includes("winner") ||
          (marketSlug && name.includes(marketSlug.toLocaleLowerCase()))
        );
      });
    }
  };

  // Get winner market (usually the first market)

  // If events list can be empty, protect modulo
  const events = popularMatchesState.value.filter(
    (event) => event.markets?.length && event.markets?.length > 0,
  );

  return (
    <div class="embla">
      <div class="embla__viewport" ref={viewportRef}>
        <div class="embla__container">
          {slides.map((slide, index) => {
            const event = events.length
              ? events[index % events.length]
              : undefined;
            const homeTeam = event?.participants?.[0]?.name || "Home";
            const awayTeam = event?.participants?.[1]?.name || "Away";
            const eventTime = formatEventTime(event);
            const eventDateLabel = formatEventDate(event);

            const selectedMarket = event
              ? getSelectedMarket(event, "winner") ||
                normalizeMarket(event.markets?.[0])
              : undefined;

            return (
              <div key={slide.id} class="embla__slide">
                <img src={slide.image} alt={slide.title || "Banner"} />
                {slide.overImg && (
                  <img src={slide.overImg} class="banner-overlay-image" />
                )}

                {event && (
                  <div class="banner-overlay">
                    <div class="banner-top">
                      <div className="flex items-center">
                        {/* <div class="banner-badge">SO</div> */}

                        <div class="banner-time pt-5">
                          {eventDateLabel} | {eventTime}
                        </div>
                      </div>
                    </div>

                    <div class="banner-teams">
                      <div class="banner-team">{homeTeam}</div>
                      <div class="banner-team">{awayTeam}</div>
                    </div>

                    <div className="w-full flex items-center justify-center gap-1 mb-1">
                      {selectedMarket && (
                        <Market
                          eventId={event.id}
                          marketId={selectedMarket.id}
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        class="embla__button embla__button--prev"
        onClick={scrollPrev}
        aria-label="Previous slide"
      >
        <img
          src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
          alt="Previous"
          className="brightness-0 rotate-180"
        />
      </button>

      <button
        type="button"
        class="embla__button embla__button--next"
        onClick={scrollNext}
        aria-label="Next slide"
      >
        <img
          src={`${BASE_ASSET_PUBLIC_URL}/icons/arrow-right.png`}
          alt="Next"
          className="brightness-0"
        />
      </button>
    </div>
  );
};
