"use client";

import { useEffect, type RefObject } from "react";
import { prefersReducedMotion } from "@/lib/motion";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

/** How far (px) outside an element the pointer still counts as "near" it. */
const NEAR_PX = 40;

/**
 * Smooth pointer-driven depth for the decorations around the room.
 *
 * Decorations never receive pointer events (so they can't get in the way of
 * the 3D scene). Instead this watches the pointer on the window and writes
 * CSS variables that the stylesheet turns into motion:
 *   - on the root:            --mx / --my   pointer position, -1..1 (smoothed)
 *   - on each [data-tilt]:    --tx / --ty   tilt in degrees, --lift 0..1,
 *                             while the pointer is near that element
 *
 * Does nothing for touch, or when the visitor prefers reduced motion.
 */
export function useEnvironmentPointer(
  rootRef: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return;
    if (prefersReducedMotion()) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-tilt]")).map((el) => ({
      el,
      tx: 0, ty: 0, lift: 0, // current
      gx: 0, gy: 0, glift: 0, // goal
    }));
    const pointer = { x: 0, y: 0, gx: 0, gy: 0 };
    let raf = 0;

    const tick = () => {
      pointer.x = lerp(pointer.x, pointer.gx, 0.07);
      pointer.y = lerp(pointer.y, pointer.gy, 0.07);
      root.style.setProperty("--mx", pointer.x.toFixed(4));
      root.style.setProperty("--my", pointer.y.toFixed(4));
      let moving = Math.abs(pointer.x - pointer.gx) + Math.abs(pointer.y - pointer.gy) > 0.002;

      for (const it of items) {
        it.tx = lerp(it.tx, it.gx, 0.11);
        it.ty = lerp(it.ty, it.gy, 0.11);
        it.lift = lerp(it.lift, it.glift, 0.1);
        it.el.style.setProperty("--tx", it.tx.toFixed(3));
        it.el.style.setProperty("--ty", it.ty.toFixed(3));
        it.el.style.setProperty("--lift", it.lift.toFixed(3));
        if (
          Math.abs(it.tx - it.gx) + Math.abs(it.ty - it.gy) + Math.abs(it.lift - it.glift) >
          0.002
        ) {
          moving = true;
        }
      }
      raf = moving ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.gx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.gy = (e.clientY / window.innerHeight - 0.5) * 2;
      for (const it of items) {
        const r = it.el.getBoundingClientRect();
        const near =
          e.clientX > r.left - NEAR_PX &&
          e.clientX < r.right + NEAR_PX &&
          e.clientY > r.top - NEAR_PX &&
          e.clientY < r.bottom + NEAR_PX;
        if (near) {
          const nx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2));
          const ny = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2));
          it.gy = nx * 9; // pointer to the right turns the right edge away
          it.gx = -ny * 7;
          it.glift = 1;
        } else {
          it.gx = it.gy = it.glift = 0;
        }
      }
      kick();
    };
    const onLeave = () => {
      pointer.gx = pointer.gy = 0;
      for (const it of items) it.gx = it.gy = it.glift = 0;
      kick();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, [rootRef, enabled]);
}
