import { DirectionalLight, PointLight, type Mesh, type Object3D } from "three";
import { BEDROOM_LIGHTING } from "@/config/bedroom";

/** Meshes that must not block the sun's shadow. */
const NO_SHADOW_CASTERS = new Set(["ROOM_WINDOW_GLASS"]);

/**
 * Makes the glTF scene render sensibly in Three.js without touching
 * geometry, materials, names or hierarchy:
 *  - converts the exporter's photometric light units to Three.js scale
 *  - lets the sun cast one static shadow map
 *  - enables shadow casting/receiving on meshes
 *
 * Idempotent: safe to call again on the same cached scene.
 */
export function prepareBedroom(root: Object3D): void {
  const { lumensPerWatt, sunGain, lampGain } = BEDROOM_LIGHTING;

  root.traverse((obj) => {
    if ((obj as DirectionalLight).isDirectionalLight) {
      const sun = obj as DirectionalLight;
      sun.userData.baseIntensity ??= sun.intensity;
      sun.intensity = (sun.userData.baseIntensity / lumensPerWatt) * sunGain;
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      const cam = sun.shadow.camera;
      cam.left = -4.5;
      cam.right = 4.5;
      cam.top = 4.5;
      cam.bottom = -4.5;
      cam.near = 0.5;
      cam.far = 16;
      cam.updateProjectionMatrix();
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.03;
    } else if ((obj as PointLight).isPointLight) {
      const lamp = obj as PointLight;
      lamp.userData.baseIntensity ??= lamp.intensity;
      lamp.intensity = (lamp.userData.baseIntensity / lumensPerWatt) * lampGain;
    }

    if ((obj as Mesh).isMesh) {
      obj.castShadow = !NO_SHADOW_CASTERS.has(obj.name);
      obj.receiveShadow = true;
    }
  });
}
