import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  Matrix4,
  Quaternion,
  Vector2,
  Vector3,
  type Material,
  type Mesh,
  type MeshStandardMaterial,
  type Object3D,
  type PerspectiveCamera,
} from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { CONTACT_SCROLL } from "@/config/contact";
import { MASCOT as M } from "@/config/mascot";
import type { Journey } from "@/lib/journey/journey";
import type { GazePointer } from "@/lib/mascot/gazePointer";
import { createOccluder, type Occluder } from "@/lib/mascot/occluder";
import { FLOAT, LIE, STAND, SIT, flight, jumpPose, lerpPose, readPose, showClockPose, wardrobePose, writePose, type Pose, type Rest } from "@/lib/mascot/pose";
import { createBlobShadow, createEyelid, createPen, createTextbook, disposeTree } from "@/lib/mascot/props";
import { MascotRig } from "@/lib/mascot/rig";
import { contactSpot, landingSpot, placeOnScreen, universeSpot, type Spot } from "@/lib/mascot/stations";
import { mascotWorld as world } from "@/lib/mascot/world";
import { prefersReducedMotion } from "@/lib/motion";
import type { BedroomObjectId } from "@/types/interaction";

/*
 * THE MASCOT'S BEHAVIOUR.
 *
 * `at` is his place in the page: 0 landing, 1 bedroom, 2 universe, 3 contact
 * book; anything between two whole numbers is a jump in progress. The scroll
 * only decides which place he belongs to; he travels there at his own pace,
 * and turns round in the air if the visitor changes direction. In the bedroom
 * a second, equal mechanism takes him to whatever is open (a chair, the bed,
 * the wardrobe, the clock) and back.
 *
 * Who decides what he does, most important first: an activity in the bedroom,
 * a jump, the contact book, the visitor's cursor, idling.
 *
 * Everything is worked out in camera space, on every frame, from where the
 * sections are right now. He is never scaled: distance alone sets his size.
 */

type Seat = "desk" | "study" | "script";
type Place = Seat | "stand" | "wardrobe" | "clock" | "bed";
const PLACE_OF: Record<BedroomObjectId, Place> = {
  pc: "desk",
  study: "study",
  script: "script",
  wardrobe: "wardrobe",
  clock: "clock",
  bed: "bed",
};
const isSeat = (p: Place): p is Seat => p === "desk" || p === "study" || p === "script";
const restAt = (p: Place): Rest => (isSeat(p) ? "seat" : p === "bed" ? "lie" : undefined);
/** A hop that can be reversed: `t` runs 0..1 from one place to the other. */
interface Hop {
  from: Place;
  to: Place;
  t: number;
}

const clamp = MathUtils.clamp;
const smooth = (v: number) => {
  const t = clamp(v, 0, 1);
  return t * t * (3 - 2 * t);
};
const toward = (v: number, goal: number, step: number) => (v < goal ? Math.min(goal, v + step) : Math.max(goal, v - step));
const TAN = Math.tan(MathUtils.degToRad(15));
const UP = new Vector3(0, 1, 0);

/** Light on him in each place: landing spotlight, bedroom, stars, beside the book. */
const LIGHT = [
  { sky: "#cfd2ff", ground: "#5a5a66", fill: 2.3, key: "#fff4e0", power: 2.7, from: [0.35, 1, 1.4], rim: "#d9ecb0", edge: 0.9 },
  { sky: "#fff3e2", ground: "#a98d78", fill: 2.4, key: "#fff0da", power: 2.4, from: [-0.7, 1, 0.8], rim: "#ffd9b0", edge: 0.7 },
  { sky: "#c4d2ff", ground: "#55527a", fill: 2.1, key: "#fff1dc", power: 2.5, from: [-0.8, 0.8, 0.9], rim: "#8fb4ff", edge: 2.6 },
  { sky: "#e6dcd0", ground: "#6a5a52", fill: 2, key: "#ffe6c2", power: 2.8, from: [1, 0.6, 0.9], rim: "#9db8ff", edge: 2 },
].map((l) => ({ ...l, sky: new Color(l.sky), ground: new Color(l.ground), key: new Color(l.key), rim: new Color(l.rim) }));

export function createMascot(source: Object3D) {
  // His own copy of the figure (geometry and textures stay shared). The loaded
  // file is cached and may be asked for again, as React does in development.
  const model = clone(source);
  const root = new Group();
  const figure = new Group();
  figure.add(model);
  root.add(figure);
  const rig = new MascotRig(model);

  // His eyeballs are painted only where they show at rest; the rest is skin
  // colour. As an eye turns, its white has to continue behind the iris. At
  // rest `uTurn` is 0 and the eyes are exactly as they were made.
  // Asleep, `uShut` closes them: the lid is painted down over the eyeball.
  const uTurn = { value: 0 };
  const uShut = { value: 0 };
  const uEye = { value: new Vector2(0, 1) }; // middle and half height of the eyeballs in the file's own units
  let eyes: Material | null = null;
  model.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    if (!mesh.geometry.attributes._iris) return;
    const eye = (mesh.material = (mesh.material as Material).clone());
    eyes = eye;
    mesh.geometry.computeBoundingBox();
    const bounds = mesh.geometry.boundingBox;
    if (bounds) uEye.value.set((bounds.max.y + bounds.min.y) / 2, (bounds.max.y - bounds.min.y) / 2);
    eye.onBeforeCompile = (s) => {
      s.uniforms.uTurn = uTurn;
      s.uniforms.uShut = uShut;
      s.uniforms.uEye = uEye;
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float _iris;\nvarying float vIris;\nvarying float vEyeY;\nuniform vec2 uEye;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvIris = _iris;\nvEyeY = (position.y - uEye.x) / uEye.y;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\n#define LID_SKIN vec3(0.40, 0.19, 0.10)\nvarying float vIris;\nvarying float vEyeY;\nuniform float uTurn;\nuniform float uShut;")
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.70, 0.64), smoothstep(0.17, 0.215, vIris) * uTurn);
float lid = mix(1.3, -0.42, uShut) - 0.5 * vIris;
diffuseColor.rgb = mix(diffuseColor.rgb, LID_SKIN, smoothstep(lid - 0.05, lid + 0.05, vEyeY) * step(0.01, uShut));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.018, 0.012), (1.0 - smoothstep(0.05, 0.15, abs(vEyeY - lid))) * step(0.01, uShut));
diffuseColor.rgb = mix(diffuseColor.rgb, LID_SKIN * 0.85, (1.0 - smoothstep(lid - 0.2, lid - 0.1, vEyeY)) * smoothstep(0.7, 1.0, uShut));`,
        );
    };
    eye.needsUpdate = true;
  });

  const hemi = new HemisphereLight();
  const key = new DirectionalLight();
  const rim = new DirectionalLight();
  rim.position.set(0.7, 0.9, -1.2);
  const rimLeft = new DirectionalLight();
  rimLeft.position.set(-1, 0.5, -1);
  root.add(hemi, key, rim, rimLeft);

  const shadow = createBlobShadow();
  const shade = shadow.material as MeshStandardMaterial;
  root.add(shadow);

  const textbook = createTextbook();
  const pen = createPen();
  textbook.root.visible = pen.visible = false;
  figure.add(textbook.root, pen);

  // On the head, not on the eyeballs: they stay put when an eye turns.
  const lids = ([1, -1] as const).map((side) => {
    const lid = createEyelid(side);
    lid.position.copy(rig.bones[side > 0 ? "eyeL" : "eyeR"].position);
    lid.visible = false;
    rig.bones.head.add(lid);
    return lid;
  });

  let occluder: Occluder | null = null;
  let occluderFor: object | null = null;

  // ---------- State ----------
  let last = 0;
  let at = -1;
  let entered = 0;
  const born = performance.now();
  const lifts = [0.3, 0.34, 0.26];
  let hop: Hop = { from: "stand", to: "stand", t: 1 };
  let aside = 0; // universe: 0 his usual spot, 1 clear of an open project
  let deskTime = 0; // seconds at the table he sits at
  let hereTime = 0; // seconds at the wardrobe, the clock or on the bed
  let leftTime = 0; // the same, for the place he is just leaving
  let grab = 0; // 0 book on the desk, 1 in his hands
  let writing = 0;
  const gaze = { eyeYaw: 0, eyePitch: 0, headYaw: 0, headPitch: 0 };
  const shown = { ...gaze };
  let drawn = 0;
  let wasStill = false;
  const lastView = new Matrix4();
  let stage: HTMLElement | null = null;

  // ---------- Scratch ----------
  const spot: Spot = { x: 0, y: 0, height: 1, yaw: 0, pitch: 0 };
  const place = () => ({ position: new Vector3(), quaternion: new Quaternion() });
  const [a, b, c, now] = [place(), place(), place(), place()];
  const [bodyA, bodyB, bodyC, body] = [{}, {}, {}, {}] as Pose[];
  const v = new Vector3();
  const u = new Vector3();
  const q = new Quaternion();
  const view = new Matrix4();
  const viewQ = new Quaternion();
  const roomUp = new Vector3();

  // The PC desk's textbook, seen from his seat there.
  const seatHeight = (s: Seat) => M.room.floor + M.seats[s] - M.seats.desk; // he keeps one sitting pose; lower chairs lower him
  const seatInv = (s: Seat) => new Quaternion().setFromAxisAngle(UP, -M.room[s].yaw);
  const seen = { desk: seatInv("desk"), study: seatInv("study"), script: seatInv("script") };
  const fromSeat = (s: Seat, x: number, y: number, z: number, out: Vector3) =>
    out.set(x - M.room[s].x, y - seatHeight(s), z - M.room[s].z).applyQuaternion(seen[s]);
  const DESK = M.room.deskHeight;
  const TB = M.deskProps.textbook;
  const bookRest = fromSeat("desk", TB.x + 0.075, DESK + 0.002, TB.z, new Vector3());
  const bookRestQ = seen.desk.clone().multiply(new Quaternion().setFromAxisAngle(UP, Math.PI));
  const bookHeld = new Vector3(0, 0.95, 0.375);
  const bookHeldQ = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.62).multiply(new Quaternion().setFromAxisAngle(UP, Math.PI));
  const bookGrip = fromSeat("desk", TB.x - 0.06, DESK + 0.05, TB.z, new Vector3());

  // The paper he writes on, at whichever table: `ahead` and `right` as he reads it.
  const onPage = (s: Seat, ahead: number, right: number, up: number, out: Vector3) => {
    const p = M.pages[s];
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    return fromSeat(s, p.x + fx * ahead - fz * right, p.y + up, p.z + fz * ahead + fx * right, out);
  };
  const penRest = new Vector3();
  const penRestQ = new Quaternion();
  const lying = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
  const penHeldQ = new Quaternion().setFromUnitVectors(UP, new Vector3(-0.42, 0.8, -0.42).normalize());
  const leftPage = new Vector3();
  const tip = new Vector3();

  const LINES = 4;
  const LINE_SECONDS = 2.1;
  const THINK_SECONDS = 2.6;
  /** Where the pen is on the right-hand page, and how far he has looked up from it. */
  const penAt = (seat: Seat, t: number) => {
    const cycle = t % (LINES * LINE_SECONDS + THINK_SECONDS);
    const line = Math.min(LINES - 1, Math.floor(cycle / LINE_SECONDS));
    const k = cycle / LINE_SECONDS - line;
    const thinking = smooth((cycle - LINES * LINE_SECONDS) / 0.5) * smooth((LINES * LINE_SECONDS + THINK_SECONDS - cycle) / 0.5);
    const along = k < 0.8 ? k / 0.8 : 1 - smooth((k - 0.8) / 0.2);
    const up = (k > 0.8 && k < 1 ? Math.sin(((k - 0.8) / 0.2) * Math.PI) * 0.012 : 0) + thinking * 0.05;
    const scribble = k < 0.8 && thinking < 0.1 ? 1 : 0;
    onPage(
      seat,
      0.045 - line * 0.026 + Math.sin(t * 23) * 0.0035 * scribble,
      0.025 + along * 0.085 + Math.sin(t * 17) * 0.002 * scribble,
      0.001 + up,
      tip,
    );
    return thinking;
  };

  const breathe = (pose: Pose, t: number, out: Pose, amount = 1) => {
    lerpPose(pose, pose, 0, out);
    const s = Math.sin(t * 1.55);
    out.chest[0] -= s * 0.012 * amount;
    out.head[0] += s * 0.008 * amount;
    out.hip[1] += s * 0.0022 * amount;
    const sway = Math.sin(t * 0.62) * 0.008 * amount;
    out.hip[0] += sway;
    out.hipR[2] -= sway * 1.2;
    out.spine[2] += sway * 1.5;
    out.handL[1] += s * 0.003 * amount;
    out.handR[1] += s * 0.003 * amount;
    out.handL[2] += Math.sin(t * 0.8) * 0.006 * amount;
    out.handR[2] -= Math.sin(t * 0.8 + 0.6) * 0.006 * amount;
    return out;
  };
  const floating = (t: number, out: Pose) => {
    breathe(FLOAT, t, out);
    out.handL[1] += Math.sin(t * 0.9) * 0.025;
    out.handR[1] += Math.sin(t * 0.9 + 0.8) * 0.025;
    out.footL[1] += Math.sin(t * 0.9 + 1.4) * 0.015;
    out.footR[1] += Math.sin(t * 0.9 + 2.2) * 0.02;
    return out;
  };

  /** His body at each of his places in the bedroom. */
  const roomBody = (where: Place, t: number, out: Pose, here = hereTime): Pose => {
    if (where === "stand") return breathe(STAND, t, out);
    if (where === "wardrobe") {
      const pull = smooth((here - 0.15) / 1.25) + smooth((here - 1.9) / 0.6);
      return breathe(wardrobePose(here, pull), t, out, 0.6);
    }
    if (where === "clock") return breathe(showClockPose(t), t, out, 0.7);
    if (where === "bed") {
      lerpPose(LIE, LIE, 0, out);
      const s = Math.sin(t * 1.15); // slow, deep breaths
      out.spine[0] -= s * 0.012;
      out.chest[0] -= s * 0.02;
      out.head[0] += s * 0.03;
      return out;
    }
    breathe(SIT, t, out, 0.7);
    if (where !== "desk") {
      // These tables reach over his lap: the hands rest above their edge.
      const y = onPage(where, 0, 0, 0.055, tip).y;
      out.handL[1] = out.handR[1] = y;
      out.handL[2] = out.handR[2] = 0.27;
    }
    if (where === "desk" && grab > 0) {
      // First the hand goes to the book, then both come up.
      const reach = smooth(grab / 0.4);
      const up = smooth((grab - 0.4) / 0.6);
      lerpPose(out, readPose(deskTime), Math.max(up, reach * 0.35), out);
      const lift = Math.sin(up * Math.PI) * 0.06;
      for (let i = 0; i < 3; i++) {
        const grip = bookGrip.getComponent(i) + (i === 1 ? lift : 0);
        out.handL[i] = MathUtils.lerp(MathUtils.lerp(SIT.handL[i], grip, reach), readPose(deskTime).handL[i], up);
      }
    }
    if (writing > 0) {
      const w = smooth(writing);
      const thinking = penAt(where, deskTime);
      onPage(where, -0.045, -0.1, 0.0375, leftPage);
      const wristR = [tip.x - 0.062, tip.y + 0.052, tip.z - 0.098];
      const wristL = [leftPage.x + 0.02, leftPage.y + 0.005, leftPage.z - 0.09];
      const write = writePose(deskTime, wristR, wristL);
      write.head[0] -= thinking * 0.2;
      write.spine[0] -= thinking * 0.05;
      lerpPose(out, write, w, out);
    }
    return out;
  };

  const roomSpot = (where: Place, out: ReturnType<typeof place>) => {
    if (where === "bed") {
      const { bed, bedHeight } = M.room;
      out.position.set(bed.x, bedHeight, bed.z);
      out.quaternion.copy(lying).invert(); // head toward the pillow, face up
      return;
    }
    const p = M.room[where];
    out.position.set(p.x, isSeat(where) ? seatHeight(where) : M.room.floor, p.z);
    out.quaternion.setFromAxisAngle(UP, p.yaw);
  };

  /** Where he belongs in section `i` right now, in camera space, and his body there. */
  const section = (i: number, t: number, w: number, h: number, out: ReturnType<typeof place>, pose: Pose) => {
    if (i === 1 && world.room) {
      const f = flight(hop.t);
      // Over a chair back or a bed end he comes down from above, and leaves upward.
      const [low, high] = [restAt(hop.from), restAt(hop.to)];
      const g = low && high ? smooth(f) : high ? 1 - Math.pow(1 - f, 1.8) : low ? Math.pow(f, 1.8) : f;
      roomSpot(hop.from, out);
      roomSpot(hop.to, c);
      out.position.lerp(c.position, g);
      out.quaternion.slerp(c.quaternion, smooth(f));
      out.position.applyMatrix4(world.room.holder.matrixWorld).applyMatrix4(view);
      out.quaternion.premultiply(world.room.holder.getWorldQuaternion(q)).premultiply(viewQ);
      if (hop.t >= 1) return void roomBody(hop.to, t, pose);
      roomBody(hop.from, t, bodyC, leftTime);
      const end = roomBody(hop.to, t, {} as Pose);
      jumpPose(hop.t, bodyC, end, pose, low, high);
      return;
    }
    if (i <= 1) {
      if (!stage?.isConnected) stage = document.querySelector("[data-mascot-stage]");
      landingSpot(w, h, stage, spot);
      placeOnScreen(spot, w, h, out);
      return void breathe(STAND, t, pose);
    }
    if (i === 3) contactSpot(w, h, spot);
    else universeSpot(w, h, false, spot);
    placeOnScreen(spot, w, h, out);
    floating(t, pose);
    if (i === 2 && aside > 0) {
      const f = flight(aside);
      universeSpot(w, h, true, spot);
      placeOnScreen(spot, w, h, c);
      out.position.lerp(c.position, f);
      out.position.y += 4 * f * (1 - f) * 0.16 * 2 * TAN * -out.position.z;
      out.quaternion.slerp(c.quaternion, f);
      if (aside < 1) lerpPose(jumpPose(aside, pose, pose, bodyC), pose, 0, pose);
    }
    out.position.y += Math.sin(t * 0.9) * 0.035;
  };

  /** Turns a point in camera space into how far he must look, from his chest forward. */
  const angles = { yaw: 0, pitch: 0 };
  const lookAt = (point: Vector3) => {
    rig.bones.head.getWorldPosition(u);
    u.y += 0.1;
    v.copy(point).sub(u);
    v.applyQuaternion(rig.bones.chest.getWorldQuaternion(q).invert());
    angles.yaw = Math.atan2(v.x, v.z);
    angles.pitch = Math.atan2(-v.y, Math.hypot(v.x, v.z));
    // Something behind him is not worth breaking his neck for.
    const k = 1 - smooth((Math.abs(angles.yaw) - 1.9) / 0.7);
    angles.yaw *= k;
    angles.pitch *= k;
    return angles;
  };

  /** The part of the window he fills; only that much is ever drawn. */
  const frame = { x: 0, y: 0, width: 0, height: 0, visible: false };
  const measure = (w: number, h: number, loose: boolean, camera: PerspectiveCamera) => {
    const X = loose ? 0.76 : 0.52;
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let k = 0; k < 8; k++) {
      v.set(k & 1 ? X : -X, k & 2 ? 1.95 : -0.12, k & 4 ? 0.62 : -0.62).applyQuaternion(figure.quaternion).add(figure.position);
      if (v.z > -0.12) v.z = -0.12;
      v.applyMatrix4(camera.projectionMatrix);
      x0 = Math.min(x0, v.x);
      x1 = Math.max(x1, v.x);
      y0 = Math.min(y0, v.y);
      y1 = Math.max(y1, v.y);
    }
    frame.visible = x1 > -1 && x0 < 1 && y1 > -1 && y0 < 1;
    const fit = (need: number, have: number, most: number) =>
      Math.min(need > have || need < have * 0.62 ? Math.ceil((need * 1.12) / 16) * 16 : have, most);
    frame.width = fit(((x1 - x0) * w) / 2, frame.width, w);
    frame.height = fit(((y1 - y0) * h) / 2, frame.height, h);
    const hold = (at: number, size: number, most: number) => (size >= most ? 0 : Math.round(at));
    frame.x = hold((((x0 + x1) / 2 + 1) * w) / 2 - frame.width / 2, frame.width, w);
    frame.y = hold(((1 - (y0 + y1) / 2) * h) / 2 - frame.height / 2, frame.height, h);
    // Narrow the projection to that part.
    const e = camera.projectionMatrix.elements;
    const sx = w / frame.width;
    const sy = h / frame.height;
    const tx = (w - 2 * (frame.x + frame.width / 2)) / frame.width;
    const ty = (2 * (frame.y + frame.height / 2) - h) / frame.height;
    e[0] *= sx;
    e[8] = e[8] * sx - tx; // a perspective divide by -z turns the sign
    e[5] *= sy;
    e[9] = e[9] * sy - ty;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  };

  return {
    root,
    frame,

    /** Advances him to `time` (seconds). Returns whether the layer needs drawing. */
    update(time: number, w: number, h: number, camera: PerspectiveCamera, journey: Journey, pointer: GazePointer): boolean {
      const dt = Math.min(Math.max(time - last, 0), 0.1);
      last = time;
      const s = journey.getState();
      const reduced = prefersReducedMotion();
      const t = reduced ? 0 : time;
      const room = world.room;
      const roomReady = !!room && world.roomSettled;

      // ---------- Which section he belongs to ----------
      const goal = s.contact >= M.leaves.universe ? 3 : s.departTime >= M.leaves.room ? 2 : s.exit >= M.leaves.landing ? 1 : 0;
      if (at < 0) at = goal;
      if (entered === 0) {
        // His entrance: once the opening of the page has played, he drops in.
        if (goal === 1 && !roomReady) return false;
        if (goal === 0 && performance.now() - born < 1700 && !reduced) return false;
        at = goal;
      }
      const moving: boolean[] = [];
      if (entered < 1) {
        entered = reduced ? 1 : Math.min(1, entered + dt / 0.95);
        moving.push(true);
      } else if (at !== goal) {
        if (reduced) at = goal;
        else {
          const whole = Number.isInteger(at);
          const busy = whole && ((at === 1 && (hop.t < 1 || grab > 0.02)) || (at === 2 && aside > 0 && aside < 1));
          const up = goal > at;
          const edge = up ? Math.floor(at) : Math.ceil(at) - 1;
          // The first time, the room is still arriving: he leaps out of the
          // picture and comes down once it stands still.
          if (whole && edge === 0) lifts[0] = roomReady ? 0.3 : 1.3;
          const step = (dt / M.jumpSeconds) * (Math.abs(goal - at) > 1 ? 1.7 : 1);
          let next = toward(at, goal, busy ? 0 : step);
          if (!whole) next = up ? Math.min(next, Math.ceil(at)) : Math.max(next, Math.floor(at));
          else next = clamp(next, at - 1, at + 1);
          if (edge === 0 && up && goal === 1 && !roomReady) next = Math.min(next, Math.max(at, 0.5));
          at = next;
        }
        moving.push(true);
      }
      world.present = entered >= 1 && at === 1;

      // ---------- What he does in the bedroom ----------
      const want: Place = world.activeObject ? PLACE_OF[world.activeObject] : "stand";
      if (at === 1 && entered >= 1) {
        const leaving = want !== hop.to || goal !== 1;
        const atDesk = hop.t >= 1 && isSeat(hop.to);
        const step = reduced ? 1 : dt / (goal !== 1 ? M.hopSeconds * 0.7 : M.hopSeconds);
        if (hop.t < 1) {
          const back = want === hop.from;
          hop.t = clamp(hop.t + (back ? -step : step), 0, 1);
          if (hop.t <= 0) {
            hop = { from: hop.from, to: hop.from, t: 1 };
            hereTime = leftTime;
          }
        } else if (want !== hop.to && goal === 1 && grab < 0.02 && writing < 0.02) {
          hop = { from: hop.to, to: want, t: 0 };
          leftTime = hereTime;
          hereTime = 0;
        }
        if (atDesk) {
          deskTime += dt;
          const readUntil = hop.to === "desk" ? M.readSeconds : 0.1;
          const reading = hop.to === "desk" && !leaving && deskTime > 0.35 && deskTime < readUntil;
          grab = toward(grab, reading ? 1 : 0, reduced ? 1 : dt / (leaving ? 0.45 : 1.15));
          writing = toward(writing, !leaving && !reading && deskTime > readUntil && grab < 0.25 ? 1 : 0, reduced ? 1 : dt / (leaving ? 0.3 : 0.8));
        } else if (hop.t < 1 && isSeat(hop.to)) deskTime = 0;
        if (hop.t >= 1) hereTime += dt;
      } else if (at <= 0 || at >= 2) {
        hop = { from: "stand", to: "stand", t: 1 };
        deskTime = hereTime = grab = writing = 0;
      }
      const busyDesk = isSeat(hop.to) && hop.t >= 1;
      const asleep = at === 1 && hop.to === "bed" && hop.t >= 1;
      uShut.value = toward(uShut.value, asleep && hereTime > 0.35 ? 1 : 0, reduced ? 1 : dt / (asleep ? 0.7 : 0.2));
      lids.forEach((lid) => (lid.visible = uShut.value > 0.85));
      if (hop.t < 1 || busyDesk || (hop.to === "wardrobe" && at === 1) || (asleep && hereTime < 1.5)) moving.push(true);
      if (at === 2) aside = toward(aside, world.projectOpen ? 1 : 0, reduced ? 1 : dt / M.hopSeconds);
      else if (at <= 1 || at >= 3) aside = 0;
      if (aside > 0 && aside < 1) moving.push(true);

      // ---------- Where that is ----------
      if (room) {
        view.copy(room.camera.matrixWorldInverse);
        viewQ.setFromRotationMatrix(view);
        roomUp.copy(UP).applyQuaternion(viewQ);
        if (!view.equals(lastView) && at > 0 && at < 2) moving.push(true);
        lastView.copy(view);
      }
      const i = Math.min(Math.floor(at), 2);
      const p = at - i;
      const f = flight(p);
      let lift = 0;
      if (p === 0 || p === 1) {
        section(i + p, t, w, h, now, body);
        if (entered < 1) {
          const e = 0.5 + entered * 0.5;
          const g = flight(e);
          lift = 4 * g * (1 - g) * 1.3 * 2 * TAN * -now.position.z;
          lerpPose(jumpPose(e, body, body, bodyC), body, 0, body);
        }
      } else {
        section(i, t, w, h, a, bodyA);
        section(i + 1, t, w, h, b, bodyB);
        now.position.lerpVectors(a.position, b.position, f);
        now.quaternion.slerpQuaternions(a.quaternion, b.quaternion, smooth(f));
        lift = 4 * f * (1 - f) * lifts[i] * 2 * TAN * -now.position.z;
        jumpPose(p, bodyA, bodyB, body, i === 1 ? restAt(hop.to) : undefined, i === 0 ? restAt(hop.to) : undefined);
      }
      figure.position.copy(now.position);
      figure.position.y += lift;
      figure.quaternion.copy(now.quaternion);
      // Hops inside the room rise along the room's own vertical.
      let hopLift = 0;
      if (at === 1 && hop.t < 1) {
        const g = flight(hop.t);
        const top = Math.max(M.hopHeight[hop.from], M.hopHeight[hop.to]);
        hopLift = 4 * g * (1 - g) * top;
        figure.position.addScaledVector(roomUp, hopLift);
      } else if (asleep && !reduced) {
        // The mattress gives a little.
        figure.position.addScaledVector(roomUp, -0.035 * Math.sin(hereTime * 15) * Math.exp(-5 * hereTime));
      }
      // A touch of stretch on take-off, a touch of squash on landing.
      const stretch = body.extra[4];
      figure.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));

      // ---------- Where he looks ----------
      const inRoom = 1 - Math.min(1, Math.abs(at - 1));
      const e8 = room ? room.camera.projectionMatrix.elements[8] * inRoom : 0;
      const e9 = room ? room.camera.projectionMatrix.elements[9] * inRoom : 0;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      camera.projectionMatrix.elements[8] = e8;
      camera.projectionMatrix.elements[9] = e9;

      const cursor = pointer.read();
      const calm = cursor ? 0 : 1;
      let yaw = Math.sin(t * 0.37) * 0.1 * calm;
      let pitch = Math.sin(t * 0.29 + 1) * 0.03 * calm;
      const target = new Vector3();
      const onScreen = (x: number, y: number, depth: number) =>
        target.set((((x * 2) / w - 1 + e8) * TAN * w * depth) / h, (1 - (y * 2) / h + e9) * TAN * depth, -depth);
      const far = -now.position.z;
      if (cursor) {
        const r = lookAt(onScreen(cursor.x, cursor.y, Math.max(far * 0.45, far - 1.7)));
        yaw = r.yaw;
        pitch = r.pitch;
      } else if (inRoom < 1 || at === 1) {
        // Nobody to follow: he looks out at the visitor.
        const r = lookAt(target.set(0, 0, 0));
        yaw += r.yaw * 0.8;
        pitch += r.pitch * 0.8;
      }
      const book = at > 2.5 ? smooth((s.contact - CONTACT_SCROLL.cover[0]) / 0.14) : 0;
      if (book > 0) {
        const r = lookAt(onScreen(w / 2, h * 0.52, Math.max(1, far - 0.5)));
        yaw = MathUtils.lerp(yaw, r.yaw, book);
        pitch = MathUtils.lerp(pitch, r.pitch, book);
      }
      // Activities have his eyes; in the air he only half follows.
      let free = 1 - 0.6 * Math.sin(Math.PI * clamp(p, 0, 1));
      let down = 0;
      if (at === 1 && isSeat(hop.to)) {
        const thinking = writing > 0.5 ? penAt(hop.to, deskTime) : 0;
        free = hop.t < 1 ? 0.3 : thinking;
        down = Math.max(grab, writing) * (1 - thinking) * 0.16;
      } else if (at === 1 && hop.to === "bed") {
        free = 0;
      } else if (at === 1 && hop.to === "wardrobe") {
        free = smooth((hereTime - 1.8) / 0.6);
      }
      yaw *= free;
      pitch = pitch * free + down;
      const G = M.gaze;
      const headYaw = clamp(yaw * 0.4, -G.headYaw, G.headYaw) * (down > 0 ? 0 : 1);
      const headPitch = clamp(pitch * 0.35, -G.headPitch, G.headPitch) * (down > 0 ? 0 : 1);
      const eyeYaw = clamp(yaw - headYaw, -G.eyeYaw, G.eyeYaw);
      const eyePitch = clamp(pitch - headPitch, -G.eyePitch, G.eyePitch);
      const ease = 1 - Math.exp(-G.ease * dt);
      gaze.eyeYaw += (eyeYaw - gaze.eyeYaw) * ease;
      gaze.eyePitch += (eyePitch - gaze.eyePitch) * ease;
      gaze.headYaw += (headYaw - gaze.headYaw) * ease * 0.6;
      gaze.headPitch += (headPitch - gaze.headPitch) * ease * 0.6;
      const looked = Math.abs(gaze.eyeYaw - shown.eyeYaw) + Math.abs(gaze.eyePitch - shown.eyePitch) + Math.abs(gaze.headYaw - shown.headYaw);
      if (looked > 0.004) moving.push(true);
      uTurn.value = Math.min(1, Math.hypot(gaze.eyeYaw, gaze.eyePitch) / 0.14);

      // Standing still he only breathes: every other frame is enough.
      drawn++;
      const still = moving.length === 0;
      if (still && wasStill && (reduced ? drawn % 6 : drawn % 2)) return false;
      wasStill = still;
      measure(w, h, !still, camera);
      if (!frame.visible) return true;
      Object.assign(shown, gaze);

      rig.apply(body, gaze);

      // ---------- What he holds ----------
      const seated = at === 1 && busyDesk;
      const holdsBook = seated && grab > 0.4;
      const holdsPen = seated && writing > 0 && isSeat(hop.to) ? hop.to : null;
      if (world.holding.textbook !== holdsBook || world.holding.pen !== holdsPen) {
        world.holding.textbook = holdsBook;
        world.holding.pen = holdsPen;
        world.redrawRoom();
      }
      textbook.root.visible = holdsBook;
      pen.visible = holdsPen !== null;
      if (holdsBook) {
        const k = smooth((grab - 0.4) / 0.6);
        textbook.root.position.lerpVectors(bookRest, bookHeld, k);
        textbook.root.position.y += Math.sin(k * Math.PI) * 0.06;
        textbook.root.quaternion.slerpQuaternions(bookRestQ, bookHeldQ, k);
        textbook.open(smooth((grab - 0.72) / 0.28) * 0.97);
      }
      if (holdsPen) {
        penAt(holdsPen, deskTime);
        onPage(holdsPen, 0.055, 0.01, 0.0065, penRest);
        penRestQ.copy(seen[holdsPen]).multiply(q.setFromAxisAngle(UP, M.pages[holdsPen].yaw + Math.PI / 2)).multiply(lying);
        const k = smooth((writing - 0.35) / 0.65);
        pen.position.lerpVectors(penRest, tip, k);
        pen.quaternion.slerpQuaternions(penRestQ, penHeldQ, k);
      }

      // ---------- Ground, light, furniture in front of him ----------
      const grounded = at <= 1 ? 1 : Math.max(0, 1 - (at - 1) * 4);
      const lies = (hop.to === "bed" ? flight(hop.t) : 0) + (hop.from === "bed" ? 1 - flight(hop.t) : 0);
      shade.opacity = (1 - Math.min(1, lies)) * grounded * Math.max(0, 1 - (lift + hopLift) / 0.7) * MathUtils.lerp(0.85, 0.6, clamp(at, 0, 1));
      shadow.visible = shade.opacity > 0.01;
      shadow.position.copy(now.position).addScaledVector(v.set(0, 0.006, 0).applyQuaternion(now.quaternion), 1);
      shadow.quaternion.copy(now.quaternion);

      const la = LIGHT[i];
      const lb = LIGHT[i + 1];
      hemi.color.lerpColors(la.sky, lb.sky, f);
      hemi.groundColor.lerpColors(la.ground, lb.ground, f);
      hemi.intensity = MathUtils.lerp(la.fill, lb.fill, f);
      key.color.lerpColors(la.key, lb.key, f);
      key.intensity = MathUtils.lerp(la.power, lb.power, f);
      key.position.fromArray(la.from).lerp(v.fromArray(lb.from), f);
      rim.color.lerpColors(la.rim, lb.rim, f);
      rimLeft.color.copy(rim.color);
      rim.intensity = MathUtils.lerp(la.edge, lb.edge, f);
      rimLeft.intensity = rim.intensity * 0.6;

      if (room && roomReady && occluderFor !== room.registry) {
        occluder?.dispose();
        if (occluder) root.remove(occluder.root);
        occluder = createOccluder(room.registry);
        occluder.root.matrixAutoUpdate = false;
        occluderFor = room.registry;
        root.add(occluder.root);
      }
      if (occluder) {
        occluder.root.visible = !!room && at > 0.5 && at < 1.4;
        if (occluder.root.visible && room) {
          occluder.sync();
          occluder.root.matrix.multiplyMatrices(view, room.holder.matrixWorld);
          occluder.root.matrixWorldNeedsUpdate = true;
        }
      }
      return true;
    },

    dispose() {
      occluder?.dispose();
      eyes?.dispose();
      disposeTree(shadow);
      disposeTree(textbook.root);
      disposeTree(pen);
      lids.forEach(disposeTree);
      world.present = false;
      world.holding.textbook = false;
      world.holding.pen = null;
      world.redrawRoom();
    },
  };
}
