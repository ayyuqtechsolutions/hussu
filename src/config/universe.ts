import type { DecorativeStar } from "@/types/universe";

/** All words in the Project Universe */
export const UNIVERSE_COPY = {
  sectionLabel: "Project Universe",
  /** Title and subtitle at the top centre of the universe. */
  title: "Explore my projects",
  subtitle: "Click on any star to see my projects",
  hint: "Select a star",
  backToUniverse: "Back to the universe",
  projectWord: "Project",
  statusLabel: "Status",
  roleLabel: "Role",
  linkLabel: "View project",
  /** Caption above a project's website link in its panel. */
  siteLabel: "Visit website",
  /** The little rocket's message. */
  rocket: "Click on any star to see my project",
  placeholderCaption: "Placeholder artwork",
} as const;

/** Camera and layout. Distances are in scene units. */
export const UNIVERSE_CAMERA = {
  fov: 50,
  near: 0.1,
  far: 400,
  /** Distance of the plane the project stars are laid out on. */
  refDistance: 22,
  /** How far `depth: ±1` moves a star from that plane. */
  depthSpread: 7,
  /** Share of the visible width / height the -1..1 star positions span. */
  fillX: 0.78,
  fillY: 0.7,
  /** Slow idle drift and pointer parallax of the camera. */
  driftAmplitude: 0.45,
  driftSeconds: 52,
  pointerParallax: 1.1,
  /** Selecting a star: the camera moves this share of the way toward it. */
  focusZoom: 0.5,
  focusSeconds: 1.8,
  /** Arrival: the camera starts this far forward and settles at 0 (moving backwards). */
  arrivalBack: -6,
} as const;

export const UNIVERSE_STARFIELD = {
  countDesktop: 950,
  countMobile: 560,
  /** Fixed seed: the same sky every visit, and after every resize. */
  seed: 1987,
} as const;

/** Drifting, twinkling background stars (decoration only, never clickable). */
export const UNIVERSE_DRIFT = {
  countDesktop: 260,
  countMobile: 140,
  /** Distance range, in scene units (project stars sit around 15 to 29). */
  near: 12,
  far: 75,
  /** Sideways drift speed, scene units per second (nearer stars drift faster). */
  speed: 0.06,
  /** Opacity range: kept low so they stay atmospheric. */
  alpha: [0.14, 0.5] as const,
  seed: 4242,
} as const;

/** The little guide rocket in the universe (see GuideRocket). */
export const UNIVERSE_ROCKET = {
  /** How far in front of the camera it flies (nearer than every star). */
  distance: 9,
  /** Where it sits relative to the mouse, so it never covers what is pointed at. */
  offsetPx: { x: 46, y: 44 },
  /** Room kept free to its right for the caption, in px. */
  captionRoomPx: 300,
  /** Easing toward the pointer (higher = snappier). */
  ease: 3.2,
  /** On-screen height of the rocket, in px. */
  minPx: 54,
  maxPx: 82,
} as const;

/** The bedroom pulling away, and the universe appearing behind it (seconds). */
export const UNIVERSE_TRANSITION = {
  departSeconds: 4.4,
  /** The camera ends this many times farther from the room than it started. */
  dollyFactor: 14,
  orbitDegrees: 9,
  /** When the room itself starts to fade, and how long that takes. */
  roomFadeDelay: 2.7,
  roomFadeSeconds: 1.6,
  /** Reveal of the new sky, counted from the start of the departure. */
  starsDelay: 1.1,
  starsSeconds: 3.4,
  projectDelay: 2.8,
  projectSeconds: 2.2,
} as const;

/** Small quiet stars that are only decoration. Not projects. */
export const DECORATIVE_STARS: readonly DecorativeStar[] = [
  { x: -0.62, y: 0.42, depth: 0.6, size: 0.55, brightness: 0.7, color: "#cfdcff" },
  { x: -0.3, y: -0.38, depth: -0.2, size: 0.42, brightness: 0.55, color: "#ffe9cc" },
  { x: 0.7, y: -0.5, depth: 0.8, size: 0.5, brightness: 0.6, color: "#cfdcff" },
  { x: -0.82, y: -0.12, depth: 0.2, size: 0.36, brightness: 0.5 },
  { x: 0.05, y: 0.62, depth: 0.9, size: 0.4, brightness: 0.55, color: "#ffe9cc" },
  { x: 0.52, y: 0.5, depth: 0.4, size: 0.32, brightness: 0.45 },
];
