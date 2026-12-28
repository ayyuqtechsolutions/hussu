/**
 * Choreography of the cinematic arrival in the bedroom (see
 * components/bedroom/entrance/). The whole GLB moves as ONE rigid object:
 * every value below is applied to a single wrapper around the untouched model.
 *
 * Times are seconds from the moment the room has loaded. Distances are shares
 * of the room's own size, so the motion scales with the model.
 */
export const BEDROOM_ENTRANCE = {
  /** Phase 1: the room appears and simply sits there for a breath. */
  calmUntil: 1.1,
  /** Phase 2: energy gathers around the room. */
  buildSeconds: 2.2,
  /** Phase 3: the blast. How long the room takes to travel out to its furthest point. */
  burstSeconds: 0.7,
  /** It hangs there, still drifting a little, so the peak gets some screen time. */
  peakHoldSeconds: 0.45,
  /** ...then glides back to exactly where it belongs. */
  settleSeconds: 2.6,
  /** Phase 4: how long the smoke and dust take to clear after the blast. */
  smokeSeconds: 6.4,
  /** Phase 5: the introduction box starts to emerge this long after the blast. */
  introAfterBlast: 2.75,
  /** How long the afterglow (exposure, lens, halo, floor ring) takes to fade. */
  afterglowSeconds: 2.4,

  /** Wind-up before the blast: the room draws in and turns slightly against the spin. */
  windup: {
    scale: 0.955,
    spinDeg: -3.2,
    sink: 0.018,
    /** Tremor at the peak of the build-up (share of room size). */
    tremor: 0.0035,
  },
  /** Furthest point of the blast. */
  burst: {
    scale: 1.12,
    /** Towards the camera. */
    push: 0.15,
    lift: 0.06,
    spinDeg: 7,
    tiltDeg: -2.8,
    /** Short, decaying shake right after the blast (share of room size). */
    shake: 0.008,
  },
  /** Camera response: field of view widens for a moment at the blast (degrees). */
  fovKick: 2.2,

  /** Tone-mapping exposure: dims while energy gathers, flashes at the blast. */
  exposure: { build: 0.9, flash: 1.62 },

  /** Effect budgets, kept small for integrated graphics. */
  smokePuffs: 30,
  dustMotes: 150,

  colors: {
    /** Gathering energy and the shockwave. Warm, from the room's own palette. */
    energy: "#ffc533",
    energyEdge: "#e5332a",
    /** Smoke: soft charcoal into warm ash. */
    smokeDark: "#3b332b",
    smokeLight: "#d3c8b6",
    dust: "#fff1cf",
  },
} as const;
