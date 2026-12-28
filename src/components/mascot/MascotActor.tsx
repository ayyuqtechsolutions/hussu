"use client";

import { useEffect } from "react";
import { addAfterEffect, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Vector2, type PerspectiveCamera } from "three";
import { MASCOT_MODEL_URL } from "@/config/mascot";
import type { Journey } from "@/lib/journey/journey";
import { createMascot } from "@/lib/mascot/mascot";
import { createGazePointer } from "@/lib/mascot/gazePointer";

useGLTF.preload(MASCOT_MODEL_URL, false, true);

/**
 * Runs the mascot inside his canvas. He is updated and drawn after the
 * bedroom's canvas has drawn its frame, so while the visitor turns the room he
 * stays exactly on its floor instead of trailing one frame behind.
 */
export function MascotActor({ journey }: { journey: Journey }) {
  const { scene: model } = useGLTF(MASCOT_MODEL_URL, false, true);
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const get = useThree((s) => s.get);

  useEffect(() => {
    const mascot = createMascot(model);
    const pointer = createGazePointer();
    const sized = new Vector2();
    scene.add(mascot.root);
    const stop = addAfterEffect((time) => {
      const { width, height } = get().size;
      if (width === 0 || !mascot.update(time / 1000, width, height, camera, journey, pointer)) return;
      // Only the part of the window he fills is a canvas; it travels with him.
      const f = mascot.frame;
      const canvas = gl.domElement;
      canvas.style.visibility = f.visible ? "" : "hidden";
      if (!f.visible) return;
      const now = gl.getSize(sized);
      if (now.x !== f.width || now.y !== f.height) gl.setSize(f.width, f.height);
      canvas.style.transform = `translate(${f.x}px, ${f.y}px)`;
      gl.render(scene, camera);
    });
    return () => {
      stop();
      pointer.dispose();
      scene.remove(mascot.root);
      mascot.dispose();
    };
  }, [model, scene, gl, camera, get, journey]);

  // A callback with a priority tells the renderer that drawing is done here.
  useFrame(() => {}, 1);
  return null;
}
