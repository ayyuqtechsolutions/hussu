import { Euler, Matrix4, Quaternion, Vector3, type Bone, type Object3D } from "three";
import type { Pose } from "@/lib/mascot/pose";

/*
 * Turns a Pose into bone rotations. The original model had no skeleton; one
 * was added offline (assets/mascot/rig-mascot.mjs) without touching its shape,
 * materials or textures. In the rest pose every bone is unrotated, so all
 * rotations here are relative to the model exactly as it was made.
 */

type Side = "L" | "R";
const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);

interface Limb {
  a: Bone;
  b: Bone;
  end: Bone;
  l1: number;
  l2: number;
  /** Rest frames of the two segments, inverted. */
  r1: Quaternion;
  r2: Quaternion;
}

const mat = new Matrix4();
const fx = v(), fy = v(), fz = v();
/** Rotation whose x axis is `dir` and whose z axis leans toward `pole`. */
function frame(dir: Vector3, pole: Vector3, out: Quaternion): Quaternion {
  fx.copy(dir).normalize();
  fz.copy(pole).addScaledVector(fx, -pole.dot(fx)).normalize();
  fy.crossVectors(fz, fx);
  return out.setFromRotationMatrix(mat.makeBasis(fx, fy, fz));
}

export class MascotRig {
  readonly bones: Record<string, Bone> = {};
  private readonly rest: Record<string, Vector3> = {};
  private readonly arms: Record<Side, Limb>;
  private readonly legs: Record<Side, Limb>;
  private readonly handRest: Record<Side, { inv: Quaternion; axis: Vector3 }>;
  private readonly e = new Euler();
  private readonly q = Array.from({ length: 12 }, () => new Quaternion());
  private readonly t = Array.from({ length: 10 }, () => v());

  constructor(root: Object3D) {
    root.updateMatrixWorld(true);
    const inv = new Matrix4().copy(root.matrixWorld).invert();
    root.traverse((o) => {
      if (!(o as Bone).isBone) return;
      this.bones[o.name] = o as Bone;
      this.rest[o.name] = o.getWorldPosition(v()).applyMatrix4(inv);
    });
    const limb = (a: string, b: string, end: string, pole: Vector3): Limb => {
      const d1 = this.rest[b].clone().sub(this.rest[a]);
      const d2 = this.rest[end].clone().sub(this.rest[b]);
      return {
        a: this.bones[a], b: this.bones[b], end: this.bones[end],
        l1: d1.length(), l2: d2.length(),
        r1: frame(d1, pole, new Quaternion()).invert(),
        r2: frame(d2, pole, new Quaternion()).invert(),
      };
    };
    const arm = (s: Side) => limb(`upperArm${s}`, `foreArm${s}`, `hand${s}`, v(0, 0, -1));
    const leg = (s: Side) => limb(`thigh${s}`, `shin${s}`, `foot${s}`, v(0, 0, 1));
    this.arms = { L: arm("L"), R: arm("R") };
    this.legs = { L: leg("L"), R: leg("R") };
    const hand = (s: Side) => {
      const fingers = this.rest[`fingers${s}`].clone().sub(this.rest[`hand${s}`]).normalize();
      const palm = v(s === "L" ? -1 : 1, 0, 0);
      return { inv: frame(fingers, palm, new Quaternion()).invert(), axis: fingers.clone().cross(palm).normalize() };
    };
    this.handRest = { L: hand("L"), R: hand("R") };
  }

  /** Two-bone reach: puts the end of a limb at `target`, bending toward `pole`. */
  private solve(limb: Limb, from: Vector3, parent: Quaternion, target: number[], pole: number[], outEnd: Quaternion) {
    const [, , , dir, bend, mid, p] = this.t;
    p.fromArray(pole).normalize();
    dir.fromArray(target).sub(from);
    const d = Math.min(Math.max(dir.length(), 0.05), (limb.l1 + limb.l2) * 0.9985);
    dir.normalize();
    bend.copy(p).addScaledVector(dir, -p.dot(dir)).normalize();
    const along = (limb.l1 * limb.l1 - limb.l2 * limb.l2 + d * d) / (2 * d);
    const out = Math.sqrt(Math.max(0, limb.l1 * limb.l1 - along * along));
    mid.copy(dir).multiplyScalar(along).addScaledVector(bend, out); // elbow or knee, from the root
    const [, , , , , w1, w2, inv] = this.q;
    frame(mid, bend, w1).multiply(limb.r1);
    dir.multiplyScalar(d).sub(mid);
    frame(dir, bend, w2).multiply(limb.r2);
    limb.a.quaternion.copy(inv.copy(parent).invert()).multiply(w1);
    limb.b.quaternion.copy(inv.copy(w1).invert()).multiply(w2);
    outEnd.copy(w2);
  }

  apply(pose: Pose, gaze: { eyeYaw: number; eyePitch: number; headYaw: number; headPitch: number }): void {
    const { bones: b, rest, e } = this;
    const [qHip, qSpine, qChest] = this.q;
    const [pos, off, at] = this.t;
    const turn = (bone: Bone, r: number[]) => bone.quaternion.setFromEuler(e.set(r[0], r[1], r[2], "YXZ"));

    b.hips.position.fromArray(pose.hip);
    turn(b.hips, pose.hipR);
    turn(b.spine, pose.spine);
    turn(b.chest, pose.chest);
    // The neck takes a third of any head movement.
    const hx = pose.head[0] + gaze.headPitch;
    const hy = pose.head[1] + gaze.headYaw;
    b.neck.quaternion.setFromEuler(e.set(hx * 0.35, hy * 0.35, pose.head[2] * 0.4, "YXZ"));
    b.head.quaternion.setFromEuler(e.set(hx * 0.65, hy * 0.65, pose.head[2] * 0.6, "YXZ"));
    b.eyeL.quaternion.setFromEuler(e.set(gaze.eyePitch, gaze.eyeYaw, 0, "YXZ"));
    b.eyeR.quaternion.copy(b.eyeL.quaternion);

    // Where the shoulders and hips end up.
    qHip.copy(b.hips.quaternion);
    qSpine.copy(qHip).multiply(b.spine.quaternion);
    qChest.copy(qSpine).multiply(b.chest.quaternion);
    const chest = pos.fromArray(pose.hip)
      .add(off.copy(rest.spine).sub(rest.hips).applyQuaternion(qHip))
      .add(off.copy(rest.chest).sub(rest.spine).applyQuaternion(qSpine));

    for (const s of ["L", "R"] as const) {
      const wEnd = this.q[8];
      // A hanging arm draws its shoulder in and down a little, so the sleeve sits on the shirt.
      const shoulder = b[`upperArm${s}`].position.copy(rest[`upperArm${s}`]).sub(rest.chest);
      off.fromArray(pose[`hand${s}`]).sub(chest).applyQuaternion(this.q[9].copy(qChest).invert()).sub(shoulder).normalize();
      const hang = Math.min(1, Math.max(0, (-off.y - 0.7) / 0.25));
      shoulder.x -= Math.sign(shoulder.x) * 0.023 * hang;
      shoulder.y -= 0.028 * hang;
      at.copy(shoulder).applyQuaternion(qChest).add(chest);
      this.solve(this.arms[s], at, qChest, pose[`hand${s}`], pose[`elbow${s}`], wEnd);
      const world = this.q[9];
      const h = this.handRest[s];
      frame(this.t[7].fromArray(pose[`fingers${s}`]), this.t[8].fromArray(pose[`palm${s}`]), world).multiply(h.inv);
      b[`hand${s}`].quaternion.copy(this.q[10].copy(wEnd).invert()).multiply(world);
      b[`fingers${s}`].quaternion.setFromAxisAngle(h.axis, pose.extra[s === "L" ? 2 : 3] * 1.25);
    }
    for (const s of ["L", "R"] as const) {
      const wEnd = this.q[8];
      at.copy(rest[`thigh${s}`]).sub(rest.hips).applyQuaternion(qHip).add(off.fromArray(pose.hip));
      this.solve(this.legs[s], at, qHip, pose[`foot${s}`], pose[`knee${s}`], wEnd);
      const world = this.q[9].setFromEuler(e.set(pose.extra[s === "L" ? 0 : 1], s === "L" ? 0.08 : -0.08, 0));
      b[`foot${s}`].quaternion.copy(this.q[10].copy(wEnd).invert()).multiply(world);
    }
  }
}
