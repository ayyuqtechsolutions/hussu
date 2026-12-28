import { Box3, Vector3, type BufferAttribute, type Mesh, type Object3D } from "three";
import type { BedroomObjectRegistry } from "@/types/bedroom";

const _v = new Vector3();

/**
 * Keeps only the vertices that can ever touch the edge of a camera frame.
 * For each of `directions` evenly spread directions it keeps the vertex that
 * reaches furthest that way; the model's convex outline is covered by these.
 */
function extremeVertices(all: Float32Array, directions = 320): Float32Array {
  const count = all.length / 3;
  const dirs = new Float32Array(directions * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < directions; i++) {
    const y = 1 - (2 * (i + 0.5)) / directions;
    const r = Math.sqrt(1 - y * y);
    dirs[i * 3] = Math.cos(i * golden) * r;
    dirs[i * 3 + 1] = y;
    dirs[i * 3 + 2] = Math.sin(i * golden) * r;
  }

  const best = new Float32Array(directions).fill(-Infinity);
  const bestIndex = new Int32Array(directions).fill(-1);
  for (let p = 0; p < count; p++) {
    const x = all[p * 3];
    const y = all[p * 3 + 1];
    const z = all[p * 3 + 2];
    for (let d = 0; d < directions; d++) {
      const dot = x * dirs[d * 3] + y * dirs[d * 3 + 1] + z * dirs[d * 3 + 2];
      if (dot > best[d]) {
        best[d] = dot;
        bestIndex[d] = p;
      }
    }
  }

  const unique = [...new Set(bestIndex)].filter((i) => i >= 0);
  const out = new Float32Array(unique.length * 3);
  unique.forEach((p, i) => out.set(all.subarray(p * 3, p * 3 + 3), i * 3));
  return out;
}

/** Indexes a loaded glTF scene by node name without changing it. */
export function buildBedroomRegistry(root: Object3D): BedroomObjectRegistry {
  const byName = new Map<string, Object3D>();
  const bounds = new Box3();
  const meshBox = new Box3();
  const meshes: Mesh[] = [];

  root.updateWorldMatrix(true, true);
  root.traverse((obj) => {
    if (obj.name && !byName.has(obj.name)) byName.set(obj.name, obj);
    if ((obj as Mesh).isMesh) {
      meshes.push(obj as Mesh);
      meshBox.setFromObject(obj);
      bounds.union(meshBox);
    }
  });

  let total = 0;
  for (const m of meshes) total += m.geometry.attributes.position.count;
  const all = new Float32Array(total * 3);
  let offset = 0;
  for (const m of meshes) {
    const position = m.geometry.attributes.position as BufferAttribute;
    for (let i = 0; i < position.count; i++) {
      _v.fromBufferAttribute(position, i).applyMatrix4(m.matrixWorld);
      all[offset++] = _v.x;
      all[offset++] = _v.y;
      all[offset++] = _v.z;
    }
  }

  return {
    root,
    bounds,
    fitPoints: extremeVertices(all),
    names: [...byName.keys()],
    get: (name) => byName.get(name),
    has: (name) => byName.has(name),
  };
}
