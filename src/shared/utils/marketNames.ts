export const MARKET_NAMES = [
  "Winner",
  "Total",
  "Double Chance",
  "Both Teams to Score",
  "Half Time Over/Under",
  "Corners",
  "Handicap",
] as const;

export type MarketName = (typeof MARKET_NAMES)[number];

export type MarketNavOption = {
  label: string;
  value: string;
};

export const MARKET_NAV_OPTIONS: MarketNavOption[] = MARKET_NAMES.map(
  (name) => ({
    label: name,
    value: name,
  }),
);

export const POPULAR_MARKET_NAV_OPTIONS: MarketNavOption[] = [
  { label: "Winner", value: "winner" },
  { label: "Total", value: "total" },
  { label: "Handicap", value: "handicap" },
];
