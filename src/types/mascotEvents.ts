import type { BedroomObjectId } from "@/types/interaction";

/**
 * What the mascot should be doing. The mascot component (Stage 7)
 * subscribes to these; nothing in the website depends on it being there.
 */
export type MascotEventType =
  | "use-computer"
  | "study"
  | "write-script"
  | "wardrobe"
  | "check-time"
  | "sleep"
  | "idle";

/** Names of GLB nodes the mascot can use to position itself. All exist in the room file. */
export interface MascotAnchors {
  /** The interactive group this event belongs to. */
  root: string;
  /** The chair to sit on, when the activity is seated. */
  seat?: string;
  /** Other named nodes involved in the activity. */
  props?: readonly string[];
}

export interface MascotEvent {
  type: MascotEventType;
  /** Which object triggered it. Absent for "idle". */
  objectId?: BedroomObjectId;
  anchors?: MascotAnchors;
  /** performance.now() at emission; lets consumers ignore stale events. */
  timestamp: number;
}
