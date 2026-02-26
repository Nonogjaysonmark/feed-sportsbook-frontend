import {tPopularLeague} from "@/types/tPopularLeagues";
import { signal } from "@preact/signals";

export const popularLeaguesState = signal<tPopularLeague[]>([]);