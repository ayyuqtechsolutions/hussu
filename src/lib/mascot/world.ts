import type { Object3D, PerspectiveCamera } from "three";
import type { BedroomObjectRegistry } from "@/types/bedroom";
import type { BedroomObjectId } from "@/types/interaction";

/**
 * What the mascot needs to know about the sections he visits. The sections
 * write it, the mascot reads it each frame; plain data, no React.
 */
export const mascotWorld = {
  /** The bedroom, once loaded: its camera, and the group that holds the model. */
  room: null as null | { camera: PerspectiveCamera; holder: Object3D; registry: BedroomObjectRegistry },
  /** The room has finished its arrival and stands still. */
  roomSettled: false,
  /** The bedroom object that is open. */
  activeObject: null as BedroomObjectId | null,
  /** A project panel is open in the universe. */
  projectOpen: false,
  /** He is on the page (so the wardrobe waits for him to open it). */
  present: false,
  /** What he has picked up; the one lying on that table is hidden meanwhile. */
  holding: { textbook: false, pen: null as null | "desk" | "study" | "script" },
  /** Redraws the bedroom after `holding` changes. */
  redrawRoom: () => {},
};
