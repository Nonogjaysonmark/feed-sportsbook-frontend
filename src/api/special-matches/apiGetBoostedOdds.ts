import { tGetPopularMatchesResponse } from "./apiGetPopularMatches";
import { instance } from "../instance";

export const apiGetBoostedOdds = async () => {
  const response = await instance.get<tGetPopularMatchesResponse>(
    `/bff/event-view/pre-match/boosted-odds`
  );

  return response.data;
};
