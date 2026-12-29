import { UNIVERSE_TRANSITION as T } from "@/config/universe";

/**
 * The whole site is one vertical scroll. Positions are in screen heights,
 * measured from the top of the landing page.
 *
 *   0.0  landing page
 *   0.0 - 1.1  landing exit (the visitor steps through the light)
 *   1.1 - 2.1  the bedroom, at rest: look around, rotate, zoom, open objects
 *   2.1 - 4.3  the camera pulls back from the room, the universe appears
 *   4.3 - 5.0  the Project Universe, at rest
 *   5.0 - 9.0  the stars clear, the contact book arrives and opens
 *
 * Raise the numbers to give a part more scrolling, lower them for less.
 */
export const JOURNEY = {
  exit: [0, 1.1],
  depart: [2.1, 4.3],
  contact: [5, 9],
  /** Where the universe rests; selecting a star returns here. */
  universeRest: 4.55,
  /** Higher = follows the wheel more tightly; lower = silkier. */
  smoothing: 6.5,
  /** The bedroom starts its arrival when the landing exit is this far along. */
  bedroomBeginsAt: 0.92,
  /** Scrolling this far (screens) while a panel is open closes it and moves on. */
  closePanelAfter: 0.18,
  /**
   * Stopping most of the way through a transition finishes it: the page glides
   * on to the next section by itself, so nobody is left looking at a section
   * that is not usable yet. Works in both directions, never against the visitor.
   */
  settle: {
    /**
     * Going on: past this share (0..1) of a transition it finishes by itself.
     * Set just before the next section starts to show. Lower = glides sooner.
     */
    onwards: { exit: 0.6, depart: 0.5, contact: 0.75 },
    /** Going back: below this share it returns to the previous section. */
    backwards: { exit: 0.6, depart: 0.3, contact: 0.3 },
    /** How long the scroll must be still first (ms). */
    wait: 180,
    /** Seconds per screen of distance, and the shortest and longest glide. */
    pace: 1.1,
    seconds: [0.6, 1.3],
    /** Where each transition ends: going back, going on (screens). */
    ends: { exit: [0, 1.25], depart: [1.95, 4.55], contact: [4.75, 9] },
  },
  /** Idle time on the landing page before the bedroom is prepared behind it (ms). */
  prepareRoomAfter: 4500,
} as const;

/**
 * The room-to-universe transition keeps its original timing, in seconds; the
 * scroll moves through those seconds instead of a clock.
 */
export const DEPART_SECONDS = {
  total: T.starsDelay + T.starsSeconds + 1,
  roomGone: T.departSeconds,
  universeLive: T.projectDelay + T.projectSeconds,
} as const;
