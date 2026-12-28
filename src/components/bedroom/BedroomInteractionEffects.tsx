"use client";

import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { useInteraction } from "@/hooks/useInteraction";
import type { InteractionStore } from "@/lib/bedroom/interactionStore";
import { createHighlighter } from "@/lib/bedroom/highlight";
import { createWardrobeDoors } from "@/lib/bedroom/wardrobeDoors";
import { MASCOT } from "@/config/mascot";
import { mascotWorld } from "@/lib/mascot/world";
import { prefersReducedMotion } from "@/lib/motion";
import type { BedroomObjectRegistry } from "@/types/bedroom";

interface Props {
  registry: BedroomObjectRegistry;
  store: InteractionStore;
}

/**
 * Reacts to interaction state with everything that happens in the 3D room
 * itself: the hover/selection glow, the wardrobe doors and the cursor hint.
 * (Camera movement is in BedroomCameraRig; the panel is plain DOM.)
 */
export function BedroomInteractionEffects({ registry, store }: Props) {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const hovered = useInteraction(store, (s) => s.hoveredId);
  const active = useInteraction(store, (s) => s.activeId);

  const highlighter = useMemo(() => createHighlighter(registry, invalidate), [registry, invalidate]);
  const doors = useMemo(
    () =>
      createWardrobeDoors(registry, () => {
        // The room's shadow is rendered once; refresh it while the doors move.
        gl.shadowMap.needsUpdate = true;
        invalidate();
      }),
    [registry, gl, invalidate],
  );

  useEffect(() => () => highlighter.dispose(), [highlighter]);
  useEffect(() => () => doors?.dispose(), [doors]);

  useEffect(() => {
    highlighter.update(hovered, active);
  }, [highlighter, hovered, active]);

  useEffect(() => {
    if (active !== "wardrobe") return doors?.close();
    // The mascot opens it, so it waits until he has got there.
    const wait = mascotWorld.present && !prefersReducedMotion() ? MASCOT.wardrobeWait * 1000 : 0;
    const timer = window.setTimeout(() => doors?.open(), wait);
    return () => window.clearTimeout(timer);
  }, [doors, active]);

  // Lets the custom cursor grow over interactive objects.
  useEffect(() => {
    const canvas = gl.domElement;
    if (hovered) canvas.dataset.cursor = "interactive";
    else delete canvas.dataset.cursor;
    return () => {
      delete canvas.dataset.cursor;
    };
  }, [gl, hovered]);

  return null;
}
