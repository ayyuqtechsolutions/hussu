import { Box3, BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, Vector3, type Object3D } from "three";
import { WARDROBE_DOORS } from "@/config/bedroomObjects";
import type { BedroomObjectRegistry } from "@/types/bedroom";

/**
 * Lets the room's furniture stand in front of the mascot. He is drawn on his
 * own layer above the room, so the furniture is drawn there once more as pure
 * depth: invisible, one draw call, and it hides whatever of him is behind it.
 * The wardrobe doors are separate because they move.
 */
export interface Occluder {
  root: Group;
  /** Copies the doors' current position. */
  sync(): void;
  dispose(): void;
}

const SMALLEST = 0.3; // metres; smaller things cannot hide him

function merge(meshes: Mesh[], toLocal: Matrix4): BufferGeometry {
  const v = new Vector3();
  const m = new Matrix4();
  let vertices = 0;
  let indices = 0;
  for (const mesh of meshes) {
    vertices += mesh.geometry.attributes.position.count;
    indices += mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count;
  }
  const position = new Float32Array(vertices * 3);
  const index = new Uint32Array(indices);
  let at = 0;
  let to = 0;
  for (const mesh of meshes) {
    const p = mesh.geometry.attributes.position;
    m.multiplyMatrices(toLocal, mesh.matrixWorld);
    const ix = mesh.geometry.index;
    for (let i = 0, n = ix?.count ?? p.count; i < n; i++) index[to++] = at + (ix ? ix.getX(i) : i);
    for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(position, at++ * 3);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(position, 3));
  g.setIndex(new BufferAttribute(index, 1));
  return g;
}

export function createOccluder(registry: BedroomObjectRegistry): Occluder {
  const holder = registry.root;
  holder.updateWorldMatrix(true, true);
  const toHolder = new Matrix4().copy(holder.matrixWorld).invert();
  const doors = [WARDROBE_DOORS.left, WARDROBE_DOORS.right].map((n) => registry.get(n)).filter((d): d is Object3D => !!d);
  const box = new Box3();
  const size = new Vector3();
  const under = (o: Object3D | null, parent: Object3D): boolean => !!o && (o === parent || under(o.parent, parent));

  const furniture: Mesh[] = [];
  holder.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh || doors.some((d) => under(mesh, d))) return;
    box.setFromObject(mesh).applyMatrix4(toHolder);
    box.getSize(size);
    // Not the floor, the rug or the walls: he is always in front of those.
    if (size.length() < SMALLEST || size.y < 0.02 || Math.max(size.x, size.z) > 4) return;
    furniture.push(mesh);
  });

  const material = new MeshBasicMaterial({ colorWrite: false });
  const root = new Group();
  const add = (g: BufferGeometry) => {
    const mesh = new Mesh(g, material);
    mesh.renderOrder = -10;
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  };
  const still = add(merge(furniture, toHolder));
  const moving = doors.map((door) => {
    const parts: Mesh[] = [];
    door.traverse((o) => void ((o as Mesh).isMesh && parts.push(o as Mesh)));
    const mesh = add(merge(parts, new Matrix4().copy(door.matrixWorld).invert()));
    mesh.matrixAutoUpdate = false;
    return { door, mesh };
  });
  const inverse = new Matrix4();
  return {
    root,
    sync() {
      inverse.copy(holder.matrixWorld).invert();
      for (const { door, mesh } of moving) mesh.matrix.multiplyMatrices(inverse, door.matrixWorld);
    },
    dispose() {
      still.geometry.dispose();
      moving.forEach(({ mesh }) => mesh.geometry.dispose());
      material.dispose();
    },
  };
}
