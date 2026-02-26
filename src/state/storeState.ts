import { Live, Odd } from "@/shared/utils/types";
import { tEventModel } from "@/types/typesForSocket.ts/tEventModel";
import { signal, computed, batch, Signal } from "@preact/signals";

// Normalized tables as signals
// export const StoreState = signal({});
export const storeState = signal<Record<number, Signal<tEventModel>>>({});
export const willBeDeletedEventIds = signal<number>(); // To track events that are marked for deletion but not yet removed from the store, to prevent processing updates for them
