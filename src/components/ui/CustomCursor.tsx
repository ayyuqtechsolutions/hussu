"use client";

import { useEffect, useRef } from "react";
import "@/styles/cursor.css";
import { CURSOR, CURSOR_INTERACTIVE, CURSOR_TEXT_FIELD } from "@/config/cursor";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { prefersReducedMotion } from "@/lib/motion";
import { CursorTrail } from "@/components/ui/cursor/CursorTrail";

type CursorState = "hidden" | "idle" | "hover" | "text";

/**
 * The one cursor used everywhere on the site (landing, bedroom, universe,
 * panels). Mounted once in the root layout, so it never changes between
 * scenes.
 *
 *  - a tiny green-to-red dot that sits exactly on the pointer
 *  - a long flowing trail of the same colours (canvas, see CursorTrail)
 *  - a larger gradient ring that opens over anything interactive, including
 *    clickable bedroom objects and project stars (their canvas sets
 *    `data-cursor="interactive"` while one is under the pointer)
 *
 * Every layer is `pointer-events: none`, so clicks, drags, wheel and 3D
 * raycasting are untouched. Only shown for a fine pointer that can hover; on
 * touch screens nothing mounts and the native behaviour stays. With reduced
 * motion there is no trail and no easing, just the dot and the ring.
 * One animation loop, which sleeps whenever the cursor is still.
 */
export function CustomCursor() {
  const enabled = useMediaQuery("(hover: hover) and (pointer: fine)");
  const rootRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const dot = dotRef.current;
    const ring = ringRef.current;
    const canvas = canvasRef.current;
    if (!enabled || !root || !dot || !ring || !canvas) return;

    const reduced = prefersReducedMotion();
    const html = document.documentElement;
    html.classList.add("has-custom-cursor");

    const trail = reduced ? null : new CursorTrail(canvas);

    let x = -100;
    let y = -100;
    let ringX = x;
    let ringY = y;
    let headX = x;
    let headY = y;
    let speed = 0;
    let lastMove = 0;
    let lastFrame = 0;
    let raf = 0;
    let seen = false;
    let outside = true;
    let pressed = false;
    let hovering = false;
    let inText = false;
    let target: Element | null = null;
    let state: CursorState = "hidden";

    const setState = (next: CursorState) => {
      if (next === state) return;
      state = next;
      root.dataset.state = next;
    };
    const refresh = () => {
      setState(outside ? "hidden" : inText ? "text" : hovering ? "hover" : "idle");
      root.dataset.pressed = String(pressed && !outside);
    };

    /** Re-reads what is under the pointer (the 3D canvases flip their flag without a DOM change). */
    const evaluate = () => {
      const el = target;
      inText = !!el?.closest?.(CURSOR_TEXT_FIELD);
      hovering = !inText && !!el?.closest?.(CURSOR_INTERACTIVE);
      refresh();
    };

    const place = (el: HTMLElement, px: number, py: number) => {
      el.style.transform = `translate3d(${px}px, ${py}px, 0)`;
    };

    const loop = (now: number) => {
      const dt = Math.min(Math.max((now - (lastFrame || now)) / 1000, 1 / 240), 1 / 20);
      lastFrame = now;

      // Smoothed pointer speed (px/s), measured frame to frame.
      const travelled = Math.hypot(x - headX, y - headY);
      headX = x;
      headY = y;
      speed += (travelled / dt - speed) * (1 - Math.pow(0.78, dt * 60));

      const k = reduced ? 1 : 1 - Math.pow(1 - CURSOR.ringFollow, dt * 60);
      ringX += (x - ringX) * k;
      ringY += (y - ringY) * k;
      place(ring, ringX, ringY);

      if (trail) {
        if (outside) trail.clear();
        else trail.frame(x, y, dt, speed, hovering);
      }

      evaluate();

      const ringSettled = Math.abs(x - ringX) + Math.abs(y - ringY) < 0.15;
      const recentlyMoved = now - lastMove < 140;
      if (!ringSettled || recentlyMoved || (trail && !trail.idle)) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
        lastFrame = 0;
        speed = 0;
      }
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      target = e.target as Element | null;
      lastMove = performance.now();
      if (!seen || outside) {
        // Appear in place: no ring flying in, no trail streaking from the last exit.
        ringX = headX = x;
        ringY = headY = y;
        trail?.reset(x, y);
        seen = true;
        outside = false;
      }
      place(dot, x, y); // the dot answers immediately, outside the loop
      evaluate();
      wake();
    };
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      target = e.target as Element | null;
      evaluate();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pressed = true;
      refresh();
    };
    const onUp = () => {
      pressed = false;
      refresh();
    };
    const onLeave = () => {
      outside = true;
      pressed = false;
      refresh();
      wake(); // lets the trail clear itself
    };
    const onResize = () => trail?.resize();

    // A canvas flips data-cursor while an object or star is hovered.
    const observer = new MutationObserver(() => evaluate());
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-cursor", "disabled"],
    });

    root.dataset.state = "hidden";
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("blur", onLeave);
    window.addEventListener("resize", onResize);
    html.addEventListener("mouseleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      html.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("resize", onResize);
      html.removeEventListener("mouseleave", onLeave);
      trail?.clear();
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <canvas ref={canvasRef} aria-hidden className="cursor-trail" />
      <div ref={rootRef} aria-hidden className="cursor" data-state="hidden">
        <div ref={ringRef} className="cursor__ring">
          <span className="cursor__ring-body">
            <span className="cursor__ring-edge" />
          </span>
        </div>
        <div ref={dotRef} className="cursor__dot">
          <span className="cursor__dot-core" />
        </div>
      </div>
    </>
  );
}
