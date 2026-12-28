"use client";

import { useSyncExternalStore } from "react";
import {
  getLastMascotEvent,
  subscribeMascotEvents,
} from "@/lib/mascot/mascotEvents";
import type { MascotEvent } from "@/types/mascotEvents";

/** Latest mascot event. Re-renders the caller whenever a new one is emitted. */
export function useMascotEvent(): MascotEvent {
  return useSyncExternalStore(
    subscribeMascotEvents,
    getLastMascotEvent,
    getLastMascotEvent,
  );
}
