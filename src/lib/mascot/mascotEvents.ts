import type { MascotEvent } from "@/types/mascotEvents";

/**
 * Tiny typed event channel between the bedroom and the mascot.
 *
 * The bedroom emits; the mascot subscribes. If nothing listens,
 * nothing happens, so the website works fully without the mascot.
 *
 *   const event = useMascotEvent();           // React: latest event
 *   subscribeMascotEvents((e) => play(e));    // plain: every event
 */
type Listener = (event: MascotEvent) => void;

let last: MascotEvent = { type: "idle", timestamp: 0 };
const listeners = new Set<Listener>();

export function emitMascotEvent(event: Omit<MascotEvent, "timestamp">): void {
  last = { ...event, timestamp: performance.now() };
  listeners.forEach((listener) => listener(last));
}

export function subscribeMascotEvents(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Most recent event, so a mascot that loads late still knows what to do. */
export function getLastMascotEvent(): MascotEvent {
  return last;
}
