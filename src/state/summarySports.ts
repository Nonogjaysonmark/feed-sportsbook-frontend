import { signal } from "@preact/signals";
import { BoostedOddsEvent } from "@/shared/utils/summary";
import { tPrematchSidebarData, tSportResponse } from "@/api/apiGetPrematchSidebar";
import { tLiveSidebarData } from "@/api/apiGetLiveSidebar";

interface GroupedData {
  [sportId: number]: {
    [competitionId: number]: BoostedOddsEvent[];
  };
}

export const summarySports = signal<tPrematchSidebarData>({
  config: [],
  data: {},
  counts: {},
  permatchTotalCount: 0,
});
export const outRightSummarySports = signal<tSportResponse>({});

export const summarySportsLive = signal<tLiveSidebarData>({
  config: [],
  data: {},
  counts: {},
  liveTotalCount: 0,
});
export const liveCount = signal<number>(0);
export const prematchCount = signal<number>(0);
export const testData = signal<GroupedData>({});
export const stateScoreBoardId = signal<string>("");
