import gsap from "gsap";
import type { Color, Material, Mesh, MeshStandardMaterial, Object3D } from "three";
import { BEDROOM_INTERACTION, BEDROOM_OBJECTS } from "@/config/bedroomObjects";
import type { BedroomObjectId } from "@/types/interaction";
import type { BedroomObjectRegistry } from "@/types/bedroom";

interface Tracked {
  material: MeshStandardMaterial;
  baseEmissive: Color;
  intensity: number;
}

/**
 * Subtle hover/selection glow. It lifts each material's emissive colour by a
 * small share of its own albedo, so every object keeps its hue and only gets
 * a touch brighter.
 *
 * Materials used by the interactive objects are cloned once (same
 * values, same names) so highlighting one never lights up something else
 * that happens to share a material. Everything is restored on dispose.
 */
export interface Highlighter {
  update(hovered: BedroomObjectId | null, active: BedroomObjectId | null): void;
  dispose(): void;
}

const CLONED = "__interactiveClone";

export function createHighlighter(
  registry: BedroomObjectRegistry,
  invalidate: () => void,
): Highlighter {
  const groups = new Map<BedroomObjectId, Tracked[]>();

  for (const config of Object.values(BEDROOM_OBJECTS)) {
    const roots = [config.rootName, ...(config.parts ?? [])].flatMap((name) => registry.get(name) ?? []);
    if (roots.length === 0) continue;
    const tracked: Tracked[] = [];
    const clones = new Map<Material, MeshStandardMaterial>();

    const track = (obj: Object3D) => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh || Array.isArray(mesh.material)) return;
      let material = mesh.material as MeshStandardMaterial;
      if (!material.userData[CLONED]) {
        let clone = clones.get(material);
        if (!clone) {
          clone = material.clone();
          clone.userData[CLONED] = true;
          clones.set(material, clone);
          tracked.push({
            material: clone,
            baseEmissive: clone.emissive.clone(),
            intensity: Math.max(clone.emissiveIntensity, 1),
          });
        }
        mesh.material = clone;
        material = clone;
      } else if (!tracked.some((t) => t.material === material)) {
        tracked.push({
          material,
          baseEmissive: material.emissive.clone(),
          intensity: Math.max(material.emissiveIntensity, 1),
        });
      }
    };
    roots.forEach((root) => root.traverse(track));
    groups.set(config.id, tracked);
  }

  const levels = new Map<BedroomObjectId, { value: number }>();
  const tweens = new Map<BedroomObjectId, gsap.core.Tween>();

  const apply = (id: BedroomObjectId) => {
    const level = levels.get(id)?.value ?? 0;
    for (const t of groups.get(id) ?? []) {
      const k = level / t.intensity;
      const { color, emissive } = t.material;
      emissive.setRGB(
        t.baseEmissive.r + color.r * k,
        t.baseEmissive.g + color.g * k,
        t.baseEmissive.b + color.b * k,
      );
    }
    invalidate();
  };

  return {
    update(hovered, active) {
      const { hover, selected, seconds } = BEDROOM_INTERACTION.highlight;
      for (const id of groups.keys()) {
        const goal = id === active ? selected : id === hovered ? hover : 0;
        const level = levels.get(id) ?? { value: 0 };
        levels.set(id, level);
        tweens.get(id)?.kill();
        tweens.set(
          id,
          gsap.to(level, { value: goal, duration: seconds, ease: "power2.out", onUpdate: () => apply(id) }),
        );
      }
    },
    dispose() {
      tweens.forEach((t) => t.kill());
      for (const [id, level] of levels) {
        level.value = 0;
        apply(id);
      }
    },
  };
}
