/**
 * THE MASCOT: where he stands and how he moves. Positions on screen are
 * shares of the window (0..1, y from the top) and mark the point between his
 * feet; heights are shares of the window's height.
 */
export const MASCOT_MODEL_URL = "/models/mascot/mascot.glb";

export const MASCOT = {
  /** His height in the model, in metres (the bedroom is modelled in metres too). */
  height: 1.756,
  /** Seconds for a jump from one section to the next, and for a hop in the room. */
  jumpSeconds: 1.25,
  hopSeconds: 1.15,

  /** When the scroll sends him on (see JourneyState for the units). */
  leaves: {
    /** Landing exit progress at which he jumps into the room (from here the page finishes the move itself). */
    landing: 0.6,
    /** Seconds into the pull-away at which he leaps out into space. */
    room: 1.1,
    /** Contact progress at which he jumps to the book. */
    universe: 0.06,
  },

  /** Landing: he stands on the spotlight's ring; only his size is set here. */
  landing: { wide: 0.6, tall: 0.355 },
  universe: {
    wide: { x: 0.865, y: 0.93, height: 0.27 },
    /** Phones on their side. */
    short: { x: 0.94, y: 0.84, height: 0.22 },
    tablet: { x: 0.86, y: 0.9, height: 0.17 },
    phone: { x: 0.885, y: 0.887, height: 0.13 },
    /** While a project is open: clear of the panel (beside it, or above it). */
    besidePanel: { x: 0.075, y: 0.95, height: 0.24 },
    abovePanel: { x: 0.11, y: 0.36, height: 0.15 },
  },

  /** In the bedroom, in the room's own metres; yaw 0 faces the front (+z). */
  room: {
    floor: 0.022,
    /** Free floor in front of the rug: hides nothing, faces the opening view. */
    stand: { x: -0.36, z: 1.68, yaw: -0.785 },
    /** On the chair of the PC desk, facing the desk. */
    desk: { x: 1.36, z: 0.735, yaw: 1.7 },
    /** Beside the wardrobe, outside the reach of its doors. */
    wardrobe: { x: -0.54, z: -1.45, yaw: -1.12 },
    /** On the study table's chair, and on the director's chair; both face their table. */
    study: { x: -1.305, z: -0.2, yaw: 3.021 },
    script: { x: -1.355, z: 1.93, yaw: 3.321 },
    /** Beside the wall clock. */
    clock: { x: 2.02, z: 1.6, yaw: -1.45 },
    /** On his back on the bed: his heels, with his head on the right-hand pillow. */
    bed: { x: 0.9, z: -0.57 },
    /** The mattress carries his back at this height. */
    bedHeight: 0.6,
    deskHeight: 0.762,
  },
  /** Seat heights of the three chairs. */
  seats: { desk: 0.57, study: 0.54, script: 0.5 },
  /** What he writes on at each table: the middle of the paper, its height, and which way he reads it. */
  pages: {
    desk: { x: 1.878, y: 0.7745, z: 0.675, yaw: 1.5708 },
    study: { x: -1.28, y: 0.7915, z: -0.67, yaw: 3.1416 },
    script: { x: -1.42, y: 0.7905, z: 1.405, yaw: 3.1416 },
  },

  /** On the PC desk, in the room's metres. The screenplay lies in front of the keyboard. */
  deskProps: {
    screenplay: { x: 1.878, z: 0.675 },
    camera: { x: 1.885, z: 0.945, scale: 0.42 },
    textbook: { x: 1.9, z: 0.425 },
  },
  /** How high he hops, in metres. */
  hopHeight: { stand: 0, desk: 1.05, study: 1.2, script: 1, wardrobe: 0.8, clock: 0.6, bed: 0.95 },
  /** The wardrobe waits this long, so he is there to open it (seconds). */
  wardrobeWait: 1.35,
  /** He starts reading, then lays the book down and writes (seconds at the desk). */
  readSeconds: 5.5,

  /** Limits for looking around, in radians. */
  gaze: { eyeYaw: 0.36, eyePitch: 0.26, headYaw: 0.3, headPitch: 0.16, ease: 7 },
} as const;
