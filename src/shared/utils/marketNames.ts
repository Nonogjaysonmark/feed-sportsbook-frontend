export const MARKET_NAMES: string[] = [
  "Winner",
  "Total",
  "Double Chance",
  "Both Teams to Score",
  "Half Time Over/Under",
  "Corners",
  "Handicap",
];

export type MarketName = (typeof MARKET_NAMES)[number];

export type MarketNavOption = {
  label: string;
  value: string;
};

export const MARKET_NAV_OPTIONS: string[] = MARKET_NAMES.map((name) => name);

export const POPULAR_MARKET_NAV_OPTIONS: MarketNavOption[] = [
  { label: "Winner", value: "winner" },
  { label: "Total", value: "total" },
  { label: "Handicap", value: "handicap" },
];
