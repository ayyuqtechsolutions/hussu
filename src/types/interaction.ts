/** The interactive areas of the bedroom. */
export type BedroomObjectId = "pc" | "study" | "script" | "wardrobe" | "clock" | "bed";

/** Space the info panel takes up, so the camera can keep the object clear of it. */
export interface PanelInset {
  edge: "right" | "bottom";
  /** Pixels from that screen edge to the far side of the panel, including its gap. */
  size: number;
}

export interface InteractionState {
  /** False until the arrival move has finished; nothing can be selected before. */
  enabled: boolean;
  hoveredId: BedroomObjectId | null;
  activeId: BedroomObjectId | null;
  panelInset: PanelInset | null;
}
