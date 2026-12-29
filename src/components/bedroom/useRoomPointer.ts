"use client";

import { useMemo } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import type { Object3D } from "three";
import { BEDROOM_INTERACTION, BEDROOM_OBJECTS } from "@/config/bedroomObjects";
import type { InteractionStore } from "@/lib/bedroom/interactionStore";
import type { BedroomObjectId } from "@/types/interaction";

const ID_BY_ROOT = new Map<string, BedroomObjectId>(
  Object.values(BEDROOM_OBJECTS).flatMap((o) =>
    [o.rootName, ...(o.parts ?? [])].map((name): [string, BedroomObjectId] => [name, o.id]),
  ),
);

/** Walks up from a hit mesh to the interactive group it belongs to, if any. */
function resolveObject(hit: Object3D): BedroomObjectId | null {
  for (let o: Object3D | null = hit; o; o = o.parent) {
    const id = ID_BY_ROOT.get(o.name);
    if (id) return id;
  }
  return null;
}

/**
 * Pointer handlers for the room's root object. R3F raycasts every mesh under
 * it and reports hits nearest-first; `stopPropagation` keeps only the nearest,
 * so objects behind it are never triggered. A click that moved further than
 * a few pixels was a rotate gesture and is ignored.
 */
export function useRoomPointer(store: InteractionStore) {
  return useMemo(
    () => ({
      onPointerMove(e: ThreeEvent<PointerEvent>) {
        e.stopPropagation();
        // No hover while dragging, and none on touch (a finger has no hover).
        if (e.nativeEvent.buttons !== 0 || e.nativeEvent.pointerType === "touch") return;
        store.setHovered(resolveObject(e.object));
      },
      onPointerOut() {
        store.setHovered(null);
      },
      onClick(e: ThreeEvent<MouseEvent>) {
        e.stopPropagation();
        const limit =
          (e.nativeEvent as PointerEvent).pointerType === "touch"
            ? BEDROOM_INTERACTION.dragPx.touch
            : BEDROOM_INTERACTION.dragPx.mouse;
        if (e.delta > limit) return;
        const id = resolveObject(e.object);
        if (id) store.select(id);
        else store.clear(); // clicked something that isn't interactive
      },
    }),
    [store],
  );
}
