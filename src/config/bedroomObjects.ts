import type { BedroomObjectId } from "@/types/interaction";
import type { MascotAnchors, MascotEventType } from "@/types/mascotEvents";

/**
 * Everything about the four interactive areas lives here: which node in the
 * GLB it is, the text in its panel, how the camera frames it and which
 * mascot event it fires. Edit the `panel` text freely; it is the only
 * place the copy exists.
 */

export interface BedroomObjectConfig {
  id: BedroomObjectId;
  /** Exact node name in bedroom_diorama.glb. Everything below it belongs to the object. */
  rootName: string;
  /** Name shown in the notepad's numbered guide next to the room. */
  guideLabel: string;
  panel: {
    heading: string;
    /** One paragraph per entry. */
    body: readonly string[];
    /** Optional highlighted line under the text. */
    detail?: { label: string; title: string };
  };
  /** Camera view when selected. Angles in degrees: azimuth 0 = looking from the front, negative = from the left. */
  view: {
    azimuth: number;
    /** Measured from straight up: 0 = top-down, 90 = eye level. */
    polar: number;
    /** How much of the free screen area the object should fill (0-1). */
    fill: number;
    /** Nudge of the look-at point from the object's centre, in metres. */
    targetOffset?: readonly [number, number, number];
  };
  mascot: { event: Exclude<MascotEventType, "idle">; anchors: MascotAnchors };
}

export const BEDROOM_OBJECTS: Record<BedroomObjectId, BedroomObjectConfig> = {
  pc: {
    id: "pc",
    rootName: "INTERACT_PC",
    guideLabel: "PC DESK",
    panel: {
      heading: "Developer",
      body: ["This corner of the room represents me as a software developer."],
    },
    // Seen from his side, so the mascot's book and screenplay show (it was -68, straight from behind the chair).
    view: { azimuth: -28, polar: 60, fill: 0.8 },
    mascot: {
      event: "use-computer",
      anchors: {
        root: "INTERACT_PC",
        seat: "PC_DESK_CHAIR",
        props: ["PC_MONITOR", "PC_KEYBOARD", "PC_MOUSE"],
      },
    },
  },
  study: {
    id: "study",
    rootName: "INTERACT_STUDY",
    guideLabel: "STUDY TABLE",
    panel: {
      heading: "Student",
      body: ["This table represents me as a student."],
    },
    view: { azimuth: -38, polar: 58, fill: 0.8 },
    mascot: {
      event: "study",
      anchors: {
        root: "INTERACT_STUDY",
        seat: "STUDY_CHAIR",
        props: ["STUDY_NOTEBOOK_OPEN", "STUDY_TABLE_LAMP"],
      },
    },
  },
  script: {
    id: "script",
    rootName: "INTERACT_SCRIPT",
    guideLabel: "CREATIVE DESK",
    panel: {
      heading: "Storyteller",
      body: [
        "This table represents my interest in storytelling and filmmaking.",
      ],
      detail: { label: "Short film", title: "TIME HAPPENS" },
    },
    view: { azimuth: -55, polar: 58, fill: 0.8 },
    mascot: {
      event: "write-script",
      anchors: {
        root: "INTERACT_SCRIPT",
        seat: "SCRIPT_DIRECTOR_CHAIR",
        props: ["SCRIPT_SCREENPLAY", "SCRIPT_NOTEBOOK", "SCRIPT_CLAPPERBOARD"],
      },
    },
  },
  wardrobe: {
    id: "wardrobe",
    rootName: "INTERACT_WARDROBE",
    guideLabel: "WARDROBE",
    panel: {
      heading: "Creative Side",
      body: [
        "This wardrobe represents my creative side: my interests in outfits, photoshoots, reels and editing.",
      ],
    },
    view: { azimuth: -12, polar: 68, fill: 0.8 },
    mascot: {
      event: "wardrobe",
      anchors: {
        root: "INTERACT_WARDROBE",
        props: ["WARDROBE_DOOR_L", "WARDROBE_DOOR_R"],
      },
    },
  },
};

export const BEDROOM_OBJECT_IDS = Object.keys(BEDROOM_OBJECTS) as BedroomObjectId[];

/** Wardrobe doors: separate groups in the GLB whose origins sit on the hinges. */
export const WARDROBE_DOORS = {
  left: "WARDROBE_DOOR_L",
  right: "WARDROBE_DOOR_R",
  /** Largest angle that clears every other object (the left door meets the low wall past ~100°). */
  openAngleDeg: 88,
  openSeconds: 1.2,
  closeSeconds: 0.9,
} as const;

/** Behaviour numbers for the interaction layer. */
export const BEDROOM_INTERACTION = {
  /** A pointer that moved more than this between press and release was a drag, not a click. */
  dragPx: { mouse: 6, touch: 12 },
  /** Self-illumination added to an object, as a share of its own colour. */
  highlight: { hover: 0.14, selected: 0.07, seconds: 0.35 },
  flightSeconds: 1.5,
  /** Share of the screen the info panel is assumed to take when choosing the focus distance. */
  panelFraction: { side: 0.34, sheet: 0.42 },
  /** While focused the visitor can still look around a little. */
  focusOrbit: { azimuth: 35, polar: 16, zoomIn: 0.75, zoomOut: 1.35 },
} as const;
