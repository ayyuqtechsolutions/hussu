import { prefersReducedMotion } from "@/lib/motion";
import type { EntranceMode } from "@/types/entrance";

/**
 * The full cinematic arrival plays once per visit. Coming back from the
 * universe (or with reduced motion) the room simply settles in quietly.
 */
let played = false;

export function chooseEntranceMode(): EntranceMode {
  return played || prefersReducedMotion() ? "quiet" : "full";
}

/** Called once the blast has happened, so a later return is quiet. */
export function markEntrancePlayed(): void {
  played = true;
}
