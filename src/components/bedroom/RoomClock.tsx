"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { BoxGeometry, Mesh, Vector3, type BufferGeometry, type Object3D } from "three";
import type { BedroomObjectRegistry } from "@/types/bedroom";

/**
 * Splits a mesh's triangles into those of the parts that reach its middle
 * (the hands) and all the others (the hour marks).
 */
function splitHands(geometry: BufferGeometry): { hands: number[]; marks: number[] } {
  const p = geometry.attributes.position;
  const index = geometry.index;
  const count = index?.count ?? p.count;
  const vertex = (i: number) => (index ? index.getX(i) : i);
  const v = new Vector3();
  const first = new Map<string, number>();
  const parent = Array.from({ length: p.count }, (_, i) => {
    v.fromBufferAttribute(p, i);
    const key = `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`;
    const seen = first.get(key);
    if (seen === undefined) first.set(key, i);
    return seen ?? i;
  });
  const find = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  for (let i = 0; i < count; i += 3) {
    for (const k of [1, 2]) parent[find(vertex(i + k))] = find(vertex(i));
  }
  const nearest = new Map<number, number>();
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getY(i));
    const part = find(i);
    nearest.set(part, Math.min(nearest.get(part) ?? Infinity, r));
  }
  const hands: number[] = [];
  const marks: number[] = [];
  for (let i = 0; i < count; i += 3) {
    const list = (nearest.get(find(vertex(i))) ?? 1) < 0.05 ? hands : marks;
    list.push(vertex(i), vertex(i + 1), vertex(i + 2));
  }
  return { hands, marks };
}

/**
 * Makes the wall clock tell the visitor's real time. In the file its hands are
 * modelled at a fixed time; two of the same colour take their place. They move
 * once a minute, so the room still draws nothing while it is at rest.
 */
export function RoomClock({ registry }: { registry: BedroomObjectRegistry }) {
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    const clock: Object3D | undefined = registry.get("WALL_CLOCK");
    let dial: Mesh | null = null;
    let parts = { hands: [] as number[], marks: [] as number[] };
    clock?.traverse((o) => {
      const mesh = o as Mesh;
      if (dial || !mesh.isMesh) return;
      const split = splitHands(mesh.geometry);
      // Only the mesh that holds both marks and hands is the one.
      if (split.hands.length > 0 && split.marks.length > 0) {
        dial = mesh;
        parts = split;
      }
    });
    if (!dial) return;
    const face: Mesh = dial;

    const original = face.geometry;
    const marks = original.clone();
    marks.setIndex(parts.marks);
    const p = original.attributes.position;
    const depth = Math.max(...parts.hands.map((i) => p.getZ(i)));
    face.geometry = marks;

    const hand = (length: number, width: number, z: number) => {
      const g = new BoxGeometry(width, length, 0.004).translate(0, length / 2 - 0.014, 0);
      const mesh = new Mesh(g, face.material);
      mesh.position.z = z;
      face.add(mesh);
      return mesh;
    };
    const hour = hand(0.088, 0.0105, depth - 0.003);
    const minute = hand(0.132, 0.0065, depth);

    let timer = 0;
    const show = () => {
      const now = new Date();
      const m = now.getMinutes();
      minute.rotation.z = (-m / 60) * Math.PI * 2;
      hour.rotation.z = (-((now.getHours() % 12) + m / 60) / 12) * Math.PI * 2;
      invalidate();
      timer = window.setTimeout(show, 60_000 - (Date.now() % 60_000) + 20);
    };
    show();
    // A sleeping laptop wakes up with the right time.
    const wake = () => {
      if (document.hidden) return;
      window.clearTimeout(timer);
      show();
    };
    document.addEventListener("visibilitychange", wake);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
      for (const h of [hour, minute]) {
        face.remove(h);
        h.geometry.dispose();
      }
      face.geometry = original;
      marks.dispose();
    };
  }, [registry, invalidate]);

  return null;
}
