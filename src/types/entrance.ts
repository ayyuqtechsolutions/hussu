/**
 * Where the bedroom's cinematic arrival is. Shared by the 3D sequence (which
 * drives it) and the DOM around the room (flash, intro box, notepad).
 *
 *   calm     the room has appeared and rests for a moment
 *   build    energy gathers around the whole room
 *   blast    the whole room is thrown outward as one object
 *   settled  the room is (nearly) home; the introduction box emerges
 *   clear    the smoke has gone; nothing of the sequence remains
 */
export type EntrancePhase = "calm" | "build" | "blast" | "settled" | "clear";

/** "full" plays the whole sequence; "quiet" skips straight to the settled room. */
export type EntranceMode = "full" | "quiet";
