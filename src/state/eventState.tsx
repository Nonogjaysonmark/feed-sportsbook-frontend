import { tEvent } from "@/types/tEvent";
import { signal } from "@preact/signals";

export const popularMatchesState = signal<tEvent[]>([]);
