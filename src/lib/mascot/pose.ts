/**
 * A body pose, described by where the hands and feet are rather than by joint
 * angles; the rig works out elbows and knees (see rig.ts). Units are metres in
 * the mascot's own space: x to his left, y up, z forward, feet at the origin.
 */
export interface Pose {
  hip: number[];
  hipR: number[];
  spine: number[];
  chest: number[];
  head: number[];
  /** Wrist position, elbow direction, finger direction, palm direction. */
  handL: number[];
  elbowL: number[];
  fingersL: number[];
  palmL: number[];
  handR: number[];
  elbowR: number[];
  fingersR: number[];
  palmR: number[];
  /** Ankle position, knee direction, and foot pitch (radians, + points down). */
  footL: number[];
  kneeL: number[];
  footR: number[];
  kneeR: number[];
  /** Foot pitch left/right, finger curl left/right, body stretch. */
  extra: number[];
}

const KEYS: (keyof Pose)[] = [
  "hip", "hipR", "spine", "chest", "head", "handL", "elbowL", "fingersL", "palmL",
  "handR", "elbowR", "fingersR", "palmR", "footL", "kneeL", "footR", "kneeR", "extra",
];

/** Mirrors a left-side vector to the right side. */
const m = (v: number[]) => [-v[0], v[1], v[2]];

const both = (
  arm: { hand: number[]; elbow: number[]; fingers: number[]; palm: number[] },
  leg: { foot: number[]; knee: number[] },
  body: Pick<Pose, "hip" | "hipR" | "spine" | "chest" | "head">,
  extra: number[],
): Pose => ({
  ...body,
  handL: arm.hand, elbowL: arm.elbow, fingersL: arm.fingers, palmL: arm.palm,
  handR: m(arm.hand), elbowR: m(arm.elbow), fingersR: m(arm.fingers), palmR: m(arm.palm),
  footL: leg.foot, kneeL: leg.knee, footR: m(leg.foot), kneeR: m(leg.knee),
  extra,
});

const FEET = { foot: [0.125, 0.08, -0.025], knee: [0.12, 0, 1] };

export const STAND = both(
  { hand: [0.262, 0.85, 0.035], elbow: [0.35, 0, -1], fingers: [0.04, -1, 0.1], palm: [-1, 0, 0.12] },
  FEET,
  { hip: [0, 0.826, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0] },
  [0, 0, 0.25, 0.25, 1],
);
/** Floating in space: loose arms and legs. */
export const FLOAT: Pose = {
  ...STAND,
  handL: [0.36, 0.98, 0.1], fingersL: [0.35, -0.9, 0.2], palmL: [-0.8, -0.4, 0.2],
  handR: [-0.33, 0.93, 0.12], fingersR: [-0.3, -0.9, 0.25], palmR: [0.8, -0.4, 0.2],
  footL: [0.13, 0.1, -0.06], footR: [-0.12, 0.17, -0.17],
  extra: [0.35, 0.6, 0.3, 0.3, 1],
};
const CROUCH = both(
  { hand: [0.33, 0.78, -0.24], elbow: [0.5, 0.2, -1], fingers: [0.2, -0.75, -0.6], palm: [-1, 0, 0] },
  FEET,
  { hip: [0, 0.66, -0.08], hipR: [0.22, 0, 0], spine: [0.16, 0, 0], chest: [0.12, 0, 0], head: [-0.3, 0, 0] },
  [0, 0, 0.6, 0.6, 0.97],
);
const LAUNCH = both(
  { hand: [0.33, 1.52, 0.2], elbow: [1, -0.1, 0.1], fingers: [0.25, 0.95, 0.1], palm: [-0.5, 0, 1] },
  { foot: [0.11, 0.05, -0.09], knee: [0.12, 0, 1] },
  { hip: [0, 0.83, 0.02], hipR: [-0.04, 0, 0], spine: [-0.06, 0, 0], chest: [-0.08, 0, 0], head: [-0.08, 0, 0] },
  [0.9, 0.9, 0.1, 0.1, 1.035],
);
const AIR: Pose = {
  ...LAUNCH,
  hipR: [0.08, 0, 0], spine: [0.05, 0, 0], chest: [0, 0, 0], head: [0, 0, 0],
  handL: [0.55, 1.42, 0.1], fingersL: [0.85, 0.5, 0.1], palmL: [0.4, -0.9, 0.3],
  handR: [-0.55, 1.36, 0.1], fingersR: [-0.85, 0.4, 0.1], palmR: [-0.4, -0.9, 0.3],
  footL: [0.13, 0.33, -0.05], kneeL: [0.35, 0, 1], footR: [-0.13, 0.2, -0.24], kneeR: [-0.25, 0, 1],
  extra: [0.5, 0.8, 0.1, 0.1, 1],
};
const REACH = both(
  { hand: [0.52, 1.22, 0.14], elbow: [0.8, 0, -0.6], fingers: [0.9, -0.1, 0.3], palm: [0, -1, 0.2] },
  { foot: [0.14, 0.06, 0.04], knee: [0.15, 0, 1] },
  { hip: [0, 0.82, -0.03], hipR: [0.05, 0, 0], spine: [0.05, 0, 0], chest: [0, 0, 0], head: [0.08, 0, 0] },
  [0.35, 0.35, 0.1, 0.1, 1.02],
);
const LANDED = both(
  { hand: [0.44, 0.92, 0.2], elbow: [0.8, 0.1, -0.7], fingers: [0.75, -0.55, 0.35], palm: [-0.1, -1, 0] },
  FEET,
  { hip: [0, 0.68, -0.07], hipR: [0.2, 0, 0], spine: [0.14, 0, 0], chest: [0.06, 0, 0], head: [-0.2, 0, 0] },
  [0, 0, 0.2, 0.2, 0.965],
);

/** Seated on the PC chair; feet hang because the chair is a little tall for him. */
const SEAT = 0.57 - 0.022;
const seated = (kick: number): Pick<Pose, "footL" | "kneeL" | "footR" | "kneeR"> => ({
  footL: [0.12, 0.175 + Math.max(0, kick) * 0.03, 0.27 + kick * 0.06], kneeL: [0.12, 0.6, 1],
  footR: [-0.12, 0.175 + Math.max(0, -kick) * 0.03, 0.27 - kick * 0.06], kneeR: [-0.12, 0.6, 1],
});
export const SIT: Pose = {
  ...STAND,
  hip: [0, SEAT + 0.135, 0], hipR: [0, 0, 0], spine: [0.08, 0, 0], chest: [0.06, 0, 0],
  handL: [0.2, 0.75, 0.24], elbowL: [0.7, 0, -1], fingersL: [0, -0.35, 1], palmL: [0, -1, -0.3],
  handR: [-0.2, 0.75, 0.24], elbowR: [-0.7, 0, -1], fingersR: [0, -0.35, 1], palmR: [0, -1, -0.3],
  ...seated(0),
  extra: [0.35, 0.35, 0.3, 0.3, 1],
};
/** Flat on his back, arms beside him, toes up; drawn standing, the bed lays him down. */
export const LIE = both(
  { hand: [0.285, 0.85, -0.045], elbow: [1, 0, -0.35], fingers: [0.03, -1, 0.03], palm: [-0.9, 0, -0.35] },
  { foot: [0.1, 0.075, -0.02], knee: [0.12, 0, 1] },
  { hip: [0, 0.826, 0], hipR: [0, 0, 0], spine: [0.05, 0, 0], chest: [0.05, 0, 0], head: [0.1, 0, 0] },
  [0.22, 0.22, 0.35, 0.35, 1],
);
/** Beside the wall clock, showing it. */
export const showClockPose = (t: number): Pose => ({
  ...STAND,
  spine: [0, 0, -0.03], chest: [0, 0.05, -0.03], head: [0, 0, 0.05],
  handL: [0.41, 1.34 + Math.sin(t * 1.6) * 0.012, 0.12], elbowL: [0.5, -1, -0.2], fingersL: [0.35, 0.95, 0], palmL: [0.1, 0, 1],
  extra: [0, 0, 0.08, 0.25, 1],
});

/** Holding the open textbook up in both hands. */
export const readPose = (t: number): Pose => ({
  ...SIT,
  ...seated(Math.sin(t * 2.1)),
  spine: [0.05 + Math.sin(t * 1.3) * 0.01, 0, 0], chest: [0.04, 0, 0],
  head: [0.24 + Math.sin(t * 0.8) * 0.02, Math.sin(t * 0.55) * 0.09, 0],
  handL: [0.165, 0.895, 0.285], elbowL: [0.9, -0.5, -0.4], fingersL: [-0.35, 0.35, 1], palmL: [-0.5, 0.75, -0.4],
  handR: [-0.165, 0.895, 0.285], elbowR: [-0.9, -0.5, -0.4], fingersR: [0.35, 0.35, 1], palmR: [0.5, 0.75, -0.4],
  extra: [0.35, 0.35, 0.55, 0.55, 1],
});
/** Writing: the right wrist is placed from the pen, the left holds the page. */
export const writePose = (t: number, wristR: number[], wristL: number[]): Pose => ({
  ...SIT,
  ...seated(Math.sin(t * 1.4) * 0.7),
  hip: [0, SEAT + 0.135, 0.02], hipR: [0.12, 0, 0], spine: [0.16, 0, 0.02], chest: [0.12, 0, 0],
  head: [0.24, -0.08 + Math.sin(t * 0.9) * 0.05, -0.05],
  handL: wristL, elbowL: [1, -0.15, -0.5], fingersL: [-0.35, -0.2, 1], palmL: [0, -1, -0.15],
  handR: wristR, elbowR: [-1, -0.1, -0.5], fingersR: [0.45, -0.5, 1], palmR: [0.75, -0.6, -0.3],
  extra: [0.35, 0.35, 0.15, 0.85, 1],
});

/** At the wardrobe: `pull` 0..1 from reaching for the door to letting it go. */
export const wardrobePose = (t: number, pull: number): Pose => {
  const cheer = Math.max(0, pull - 1);
  const wave = Math.sin(t * 5.5) * 0.05 * cheer;
  const p = Math.min(1, pull);
  return {
    ...STAND,
    hip: [0, 0.826 - Math.abs(Math.sin(t * 5.5)) * -0.012 * cheer, 0],
    spine: [0.05 * (1 - p), 0, 0.05 * cheer], chest: [0, -0.12 * (1 - p), 0.05 * cheer],
    head: [0.02, 0, 0.05 * cheer],
    handR: [-0.26 - 0.04 * p, 1.12 - 0.02 * p - 0.25 * cheer, 0.32 - 0.31 * p + 0.02 * cheer],
    elbowR: [-0.8, -0.6, -0.5], fingersR: [-0.2 + 0.2 * p, -0.1 - 0.5 * p - 0.3 * cheer, 1 - 0.6 * p - 0.3 * cheer], palmR: [0.6, -0.6, 0.1],
    handL: [0.262 + 0.24 * cheer, 0.85 + 0.55 * cheer + wave, 0.035 + 0.1 * cheer],
    elbowL: [0.8, -0.5 * cheer, -1 + 0.4 * cheer], fingersL: [0.5 * cheer + 0.04, -1 + 1.9 * cheer, 0.15], palmL: [-1 + 0.7 * cheer, 0, 0.12 + 0.9 * cheer],
    extra: [0, 0, 0.25 - 0.2 * cheer, 0.7 - 0.4 * p, 1],
  };
};

export function lerpPose(a: Pose, b: Pose, t: number, out?: Pose): Pose {
  const o = out ?? ({} as Pose);
  for (const k of KEYS) {
    const x = a[k];
    const y = b[k];
    const r = (o[k] ??= []);
    for (let i = 0; i < x.length; i++) r[i] = x[i] + (y[i] - x[i]) * t;
  }
  return o;
}

const ease = (t: number) => t * t * (3 - 2 * t);

const PUSH_OFF: Pose = { ...SIT, spine: [0.3, 0, 0], chest: [0.15, 0, 0], head: [-0.25, 0, 0] };
const LOWER: Pose = {
  ...REACH,
  hip: [0, SEAT + 0.2, 0], footL: SIT.footL, kneeL: SIT.kneeL, footR: SIT.footR, kneeR: SIT.kneeR,
};
const SETTLE: Pose = { ...SIT, hip: [0, SEAT + 0.115, 0], spine: [0.2, 0, 0], head: [-0.1, 0, 0] };

const LEAN_BACK: Pose = {
  ...LIE,
  handL: [0.62, 1.15, 0.05], fingersL: [0.9, 0.2, 0], handR: [-0.62, 1.15, 0.05], fingersR: [-0.9, 0.2, 0],
  footL: [0.12, 0.13, 0.08], footR: [-0.12, 0.17, 0.1],
};
const FLOP: Pose = { ...LEAN_BACK, handL: [0.52, 1.0, -0.03], handR: [-0.52, 1.0, -0.03], footL: LIE.footL, footR: LIE.footR };
const GET_UP: Pose = { ...LIE, spine: [0.45, 0, 0], chest: [0.35, 0, 0], handL: [0.4, 0.95, 0.12], handR: [-0.4, 0.95, 0.12] };

/** What he takes off from or comes down on, when that is not the floor. */
export type Rest = "seat" | "lie" | undefined;

/**
 * The body through a jump, `p` 0..1: gathers himself, springs, flies, reaches
 * for the ground, absorbs the landing. A pure function of `p`, so a jump that
 * is called off simply plays back to where it started.
 */
export function jumpPose(p: number, from: Pose, to: Pose, out: Pose, start?: Rest, end?: Rest): Pose {
  const keys: [number, Pose][] = [
    [0, from],
    // On a chair the hands stay where the table lets them.
    [0.15, start === "seat" ? { ...PUSH_OFF, handL: from.handL, handR: from.handR } : start === "lie" ? GET_UP : CROUCH],
    [0.27, LAUNCH],
    [0.48, AIR],
    [0.72, end === "seat" ? LOWER : end === "lie" ? LEAN_BACK : REACH],
    [0.85, end === "seat" ? { ...SETTLE, handL: to.handL, handR: to.handR } : end === "lie" ? FLOP : LANDED],
    [1, to],
  ];
  let i = 0;
  while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
  const [t0, a] = keys[i];
  const [t1, b] = keys[i + 1];
  return lerpPose(a, b, ease(Math.min(1, Math.max(0, (p - t0) / (t1 - t0)))), out);
}

/** How far through the air a jump is at `p`: 0 until take-off, 1 from landing. */
export const flight = (p: number) => Math.min(1, Math.max(0, (p - 0.2) / 0.6));
