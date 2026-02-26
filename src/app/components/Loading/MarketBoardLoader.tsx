import { FunctionComponent } from "preact";

const shimmerStyle = {
  background:
    "linear-gradient(90deg, transparent 0%, var(--highlight-background-dark) 25%, var(--highlight-background) 50%, var(--highlight-background-dark) 75%, transparent 100%)",
  backgroundSize: "300% 100%",
  animation: "flow 5s linear infinite",
};

interface MarketBoardLoaderProps {
  marketsCount?: number;
  oddsPerMarket?: number;
  theme?: "dark" | "light";
}

const MarketSkeleton: FunctionComponent<{
  oddsCount?: number;
  theme?: "dark" | "light";
}> = ({ oddsCount = 3, theme = "light" }) => {
  const isDark = theme === "dark";
  const bg = isDark
    ? "bg-[var(--sub-element-color-dark)]"
    : "bg-[var(--sub-element-color)]";
  const border = isDark
    ? "border-[var(--border-color-dark)]"
    : "border-[var(--border-color)]";
  const placeholder = "bg-[var(--highlight-background-dark)]";

  return (
    <div
      className={`flex flex-col w-full rounded-[12px] border ${border} ${bg} relative overflow-hidden`}
    >
      <div className="flex flex-col w-full rounded-[8px] gap-2 p-3">
        <div
          className={`flex items-center justify-between w-full gap-1 rounded-[8px] overflow-hidden border-b-[1px] ${border} p-2 relative`}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={shimmerStyle}
          />
          <div className="flex items-center gap-2 relative z-0">
            <div className={`w-[14px] h-[14px] ${placeholder} rounded`} />
            <div className={`h-3 ${placeholder} rounded w-24`} />
          </div>
          <div className="flex items-center gap-2 relative z-0">
            <div className={`w-[14px] h-[14px] ${placeholder} rounded`} />
            <div className={`w-[14px] h-[14px] ${placeholder} rounded`} />
            <div className={`w-[14px] h-[14px] ${placeholder} rounded`} />
          </div>
        </div>
        <div className="flex w-full gap-[1px] relative z-0">
          {Array.from({ length: oddsCount }).map((_, index) => (
            <div
              key={`odd-${index}`}
              className="flex-1 flex flex-col gap-[1px]"
            >
              <div
                className={`flex items-center justify-center min-h-9 ${placeholder} rounded-[4px]`}
              >
                <div className={`h-3 ${placeholder} rounded w-12`} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const MarketBoardLoader: FunctionComponent<MarketBoardLoaderProps> = ({
  marketsCount = 4,
  oddsPerMarket = 3,
  theme = "light",
}) => {
  const isDark = theme === "dark";
  const tabBg = isDark
    ? "bg-[var(--background-element-dark)]"
    : "bg-[var(--background-element)]";
  const marketsBtnBg = isDark
    ? "bg-[var(--sub-element-color-dark)]"
    : "bg-[var(--sub-element-color)]";
  const marketsBtnBorder = isDark
    ? "border-[var(--border-color-dark)]"
    : "border-[var(--border-color)]";
  const placeholder = "bg-[var(--highlight-background-dark)]";

  return (
    <>
      {/* Tablist skeleton - matches MarketsBoard search + tabs row */}
      <div className="flex flex-col gap-[2px] min-w-0">
        <div
          className={`flex items-center gap-0 w-full h-9 rounded-[4px] ${tabBg} overflow-hidden relative`}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={shimmerStyle}
          />
          <div className="flex items-center justify-center w-9 h-9 shrink-0 relative z-0">
            <div className={`w-4 h-4 ${placeholder} rounded`} />
          </div>
          <div className="flex items-center gap-2 flex-1 px-2 relative z-0">
            {[1, 2, 3, 4].map((index) => (
              <div
                key={`tab-${index}`}
                className={`h-6 ${placeholder} rounded w-14 shrink-0`}
              />
            ))}
          </div>
          <div className="flex items-center justify-center w-8 h-9 shrink-0 relative z-0">
            <div className={`w-4 h-4 ${placeholder} rounded`} />
          </div>
        </div>
      </div>

      {/* Markets header button skeleton */}
      <div
        className={`flex ${marketsBtnBg} border ${marketsBtnBorder} items-center min-h-9 px-[10px] py-1 mt-1 rounded-[4px] relative overflow-hidden`}
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={shimmerStyle}
        />
        <div
          className={`flex flex-1 h-3 ${placeholder} rounded w-20 relative z-0`}
        />
        <div className={`w-4 h-4 ${placeholder} rounded relative z-0 ml-2`} />
      </div>

      {/* Market skeletons */}
      <div className="flex flex-col w-full gap-2 pt-1 pb-4">
        {Array.from({ length: marketsCount }).map((_, index) => (
          <MarketSkeleton
            key={`market-${index}`}
            oddsCount={oddsPerMarket}
            theme={theme}
          />
        ))}
      </div>
    </>
  );
};
