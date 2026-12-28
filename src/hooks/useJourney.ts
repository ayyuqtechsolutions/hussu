"use client";

import { useSyncExternalStore } from "react";
import type { Journey, JourneyState } from "@/lib/journey/journey";

/**
 * Reads one coarse fact from the journey ("is the landing page gone?").
 * Return a primitive: the component re-renders only when it changes, not on
 * every scrolled pixel.
 */
export function useJourney<T extends string | number | boolean>(
  journey: Journey,
  select: (s: JourneyState) => T,
): T {
  const get = () => select(journey.getState());
  return useSyncExternalStore(journey.subscribe, get, get);
}
