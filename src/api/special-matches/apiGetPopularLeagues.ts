import { tGetPopularMatchesResponse } from "./apiGetPopularMatches";
import { instance } from "../instance";
import { tPopularLeague } from "@/types/tPopularLeagues";
import { summarySports } from "@/state/summarySports";
import slugify from "slugify";

export const apiGetPopularLeagues = async () => {
  const response = await instance.get<tGetPopularMatchesResponse>(
    `/bff/event-view/pre-match/popular-leagues`,
  );

  return response.data;
};

export const transformPopularLeagues = (
  response: tGetPopularMatchesResponse,
) => {
  const transformedLeagues: tPopularLeague[] = response.flatMap((item) =>
    item.regions.flatMap((region) =>
      region.leagues.flatMap((league) => {
        const matchCount =
          Object.keys(
            summarySports.value.data[item.sport][region.region][league.league],
          )?.length ?? 0;

        if (matchCount <= 0) return [];

        return [
          {
            leagueSlug: league.league ?? "",
            leagueName: league.league ?? "",
            sportSlug: item.sport ?? "",
            sportName:
              Object.keys(summarySports.value.data).find(
                (s) =>
                  slugify(s, { lower: true, strict: true, trim: true }) ===
                  item.sport,
              ) ?? "",
            matchCount: matchCount,
            regionSlug: region.region ?? "",
            regionName: region.region ?? "",
          },
        ];
      }),
    ),
  );

  return transformedLeagues;
};
