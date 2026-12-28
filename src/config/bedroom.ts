/** Where the Blender export lives. Replace the file, keep the path. */
export const BEDROOM_MODEL_URL = "/models/bedroom/bedroom_diorama.glb";

/**
 * Node names in the GLB that Stage 4 will treat as interactive groups.
 * They are read from the file, not invented here.
 */
export const BEDROOM_INTERACTIVE_ROOTS = {
  pc: "INTERACT_PC",
  scriptDesk: "INTERACT_SCRIPT",
  studyTable: "INTERACT_STUDY",
  wardrobe: "INTERACT_WARDROBE",
} as const;

/**
 * The Blender file contains an isometric camera. Only its direction is used
 * (as the opening view); the website camera is perspective.
 */
export const BEDROOM_SOURCE_CAMERA = "CAM_ISO_MAIN";

/** Used only if the source camera is missing from the file. */
export const BEDROOM_FALLBACK_VIEW_DIRECTION: [number, number, number] = [-1, 1.1, 1];

const deg = (d: number) => (d * Math.PI) / 180;

export const BEDROOM_CAMERA = {
  fov: 30,
  near: 0.1,
  far: 80,
  /**
   * Opening view: share of the viewport the room's real outline should fill.
   * Whichever of height/width reaches its limit first decides the distance,
   * so the whole room is always visible and centred.
   */
  fillHeight: 0.85,
  fillWidth: 0.94,
  /**
   * On landscape and square screens the room is kept narrower than this share
   * of the width, leaving gutters for the floating screen and notepad beside
   * it. Portrait screens (below `fillWidthFromAspect`) keep the full
   * `fillWidth`, because their screen and notepad sit above and below the room.
   * Blends between the two aspects (width / height).
   */
  fillWidthLandscape: 0.58,
  fillWidthFromAspect: 0.72,
  fillWidthToAspect: 0.8,
  /** How much narrower the room is on short portrait phones (aspect about 0.5 to 0.68). */
  fillWidthShortPhoneCut: 0.09,
  /**
   * Wide screens leave empty space left and right of a roughly square room.
   * From `landscapeAspectFrom` to `landscapeAspectTo` (width / height) the
   * opening camera eases from the Blender camera's elevation down to this
   * polar angle (measured from straight up), which makes the room wider and
   * shorter on screen so it can be shown larger. Portrait keeps the original.
   */
  landscapePolar: deg(62),
  landscapeAspectFrom: 1.3,
  landscapeAspectTo: 1.7,
  /** Zoom limits, as multiples of the opening distance. */
  minDistanceFactor: 0.52,
  maxDistanceFactor: 1.4,
  /** Fully zoomed out, the room must fit this much of the viewport from every allowed angle. */
  safeFill: 0.96,
  /** Rotation limits. Azimuth is relative to the opening view; walls sit behind it. */
  azimuthLeft: deg(55),
  azimuthRight: deg(60),
  minPolar: deg(22),
  maxPolar: deg(72),
  rotateSpeed: 0.55,
  zoomSpeed: 0.7,
  dampingFactor: 0.07,
  /** Arrival move: starts closer and slightly rotated, settles into the opening view. */
  intro: {
    duration: 2.4,
    distanceFactor: 0.84,
    azimuth: deg(10),
    polar: deg(-6),
  },
} as const;

export const BEDROOM_LIGHTING = {
  /**
   * glTF lights are exported in photometric units (sun ≈ 2185 lux, lamps
   * ≈ 2500 cd). Three.js lights are not calibrated that way, so they are
   * scaled by the same 683 lm/W the Blender exporter used, times these gains.
   */
  lumensPerWatt: 683,
  sunGain: Math.PI,
  lampGain: Math.PI * 0.9,
  /** Stands in for the two Blender area lights, which glTF cannot export. */
  ambient: { sky: "#a9bbdc", ground: "#6a5441", intensity: 0.75 },
  fill: { color: "#ffe8cf", intensity: 0.7 },
  exposure: 1.18,
} as const;
