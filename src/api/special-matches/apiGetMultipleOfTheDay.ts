import { tGetPopularMatchesResponse } from "./apiGetPopularMatches";
import { instance } from "../instance";

export const apiGetMultipleOfTheDay = async () => {
  const response = await instance.get<tGetPopularMatchesResponse>(
    `/bff/event-view/pre-match/multiple-of-the-day`
  );

  return response.data;
};
