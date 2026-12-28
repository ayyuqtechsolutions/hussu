import type { Box3, Object3D } from "three";

/**
 * Name-based access to every object in the bedroom GLB.
 * Names are exactly the ones in the Blender file; nothing is merged or renamed.
 * Stage 4 uses this to find INTERACT_* groups and their children.
 */
export interface BedroomObjectRegistry {
  /** The loaded glTF scene, hierarchy untouched. */
  readonly root: Object3D;
  /** World-space bounds of all meshes (lights and cameras excluded). */
  readonly bounds: Box3;
  /**
   * The extreme vertices of the room (x,y,z triples, world space). Any
   * camera framing that fits these also fits every vertex of the model.
   */
  readonly fitPoints: Float32Array;
  /** Every named node in the scene. */
  readonly names: readonly string[];
  get(name: string): Object3D | undefined;
  has(name: string): boolean;
}
