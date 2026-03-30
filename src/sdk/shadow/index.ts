import {
  initSportsbookApp,
  SportsbookInitOptions,
  SportsbookInstance,
} from "@/core/sportsbookInit";

declare global {
  interface Window {
    SportsbookOdds88?: {
      init: (options: SportsbookInitOptions) => SportsbookInstance;
    };
  }
}

if (typeof window !== "undefined") {
  window.SportsbookOdds88 = {
    init: initSportsbookApp,
  };
}

export { initSportsbookApp };
export type { SportsbookInitOptions, SportsbookInstance };
