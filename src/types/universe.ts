/** A small star that is only decoration. It cannot be selected. */
export interface DecorativeStar {
  x: number;
  y: number;
  depth?: number;
  size: number;
  brightness: number;
  color?: string;
}

/**
 * Animated numbers shared by the universe's 3D parts. They live in one mutable
 * object (not React state) because they change every frame.
 */
export interface UniverseMotion {
  /** 0..1 reveal of the background stars during the arrival. */
  stars: number;
  /** 0..1 reveal of the project stars (they appear last). */
  project: number;
  /** Camera z during the arrival: moves from negative to 0, i.e. backwards. */
  back: number;
  /** 0..1 how much the camera is locked onto the selected star. */
  focus: number;
  fx: number;
  fy: number;
  fz: number;
  /** Pixel shift of the view, keeps the selected star clear of the panel. */
  ox: number;
  oy: number;
  /** Brightness of everything that is not selected. */
  dim: number;
  /** 0..1 smoothed scroll progress from the stars to the contact book. */
  contact: number;
  /** 0..1 how far the stars have cleared (part of `contact`). */
  clear: number;
}

export interface PanelInset {
  edge: "right" | "bottom";
  size: number;
}
