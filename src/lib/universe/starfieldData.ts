import { MathUtils } from "three";
import { UNIVERSE_CAMERA as C } from "@/config/universe";

export interface StarfieldData {
  count: number;
  positions: Float32Array;
  sizes: Float32Array;
  phases: Float32Array;
  twinkle: Float32Array;
  colors: Float32Array;
}

function mulberry32(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NEAR = 26;
const DEPTH = 110;
const TINTS: ReadonlyArray<readonly [number, number, number]> = [
  [0.8, 0.86, 1.0], // cool
  [1.0, 0.9, 0.78], // warm
  [0.95, 0.95, 1.0], // neutral
];

/**
 * A deterministic sky. Stars are denser along one soft diagonal band, so the
 * field has a composition instead of an even scatter; most are tiny and dim,
 * a few are larger, and only a minority twinkle.
 *
 * `extentAspect` is the width/height the field must cover (with margin for the
 * camera's drift and parallax).
 */
export function buildStarfieldData(count: number, extentAspect: number, seed: number): StarfieldData {
  const rand = mulberry32(seed);
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const twinkle = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const tanHalf = Math.tan(MathUtils.degToRad(C.fov / 2));

  for (let i = 0; i < count; i++) {
    let u = 0;
    let v = 0;
    for (let tries = 0; tries < 12; tries++) {
      u = rand() * 2 - 1;
      v = rand() * 2 - 1;
      const band = Math.exp(-Math.pow(v - 0.42 * u + 0.05, 2) / 0.14);
      if (rand() <= 0.32 + 0.68 * band) break;
    }
    const nearness = Math.pow(rand(), 0.8);
    const z = -(NEAR + nearness * DEPTH);
    positions[i * 3] = u * tanHalf * -z * extentAspect;
    positions[i * 3 + 1] = v * tanHalf * -z * 1.15;
    positions[i * 3 + 2] = z;

    const r = rand();
    let size = r < 0.8 ? 0.9 + rand() * 0.9 : r < 0.96 ? 1.8 + rand() * 1.0 : 2.8 + rand() * 1.4;
    size *= 1 + (1 - nearness) * 0.25;
    sizes[i] = size;

    phases[i] = rand() * Math.PI * 2;
    twinkle[i] = rand() < 0.3 ? 0.35 + rand() * 0.45 : rand() * 0.12;

    const brightness = 0.25 + Math.pow(rand(), 2.2) * 0.75;
    const t = rand();
    const tint = t < 0.55 ? TINTS[0] : t < 0.8 ? TINTS[1] : TINTS[2];
    colors[i * 3] = tint[0] * brightness;
    colors[i * 3 + 1] = tint[1] * brightness;
    colors[i * 3 + 2] = tint[2] * brightness;
  }
  return { count, positions, sizes, phases, twinkle, colors };
}
