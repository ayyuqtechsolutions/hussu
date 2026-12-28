"use client";

import { useSyncExternalStore } from "react";
import type { InteractionStore } from "@/lib/bedroom/interactionStore";
import type { InteractionState } from "@/types/interaction";

/** Subscribes to one slice of the interaction store (selector must return a stable value). */
export function useInteraction<T>(
  store: InteractionStore,
  selector: (state: InteractionState) => T,
): T {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.getState()),
    () => selector(store.getState()),
  );
}
