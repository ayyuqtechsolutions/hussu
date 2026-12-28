"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * Cone of light, as fractions of the canvas width: how wide it is at the top
 * and at the bottom. Keep in sync with the polygon in StageFloor.
 */
const CONE_TOP = 0.25;
const CONE_BOTTOM = 0.92;

interface Mote {
  u: number; // -1..1 across the cone at its current height
  y: number; // 0 (top) .. 1 (bottom)
  speed: number; // fraction of height per second (upward)
  size: number; // px
  phase: number;
  sway: number;
  alpha: number;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function makeMote(spreadY = true): Mote {
  return {
    u: rand(-1, 1),
    y: spreadY ? Math.random() : 1,
    speed: rand(0.008, 0.022),
    size: rand(0.7, 1.7),
    phase: rand(0, Math.PI * 2),
    sway: rand(0.03, 0.09),
    alpha: rand(0.25, 0.7),
  };
}

/**
 * A few dust motes drifting inside the spotlight. Canvas 2D, ~30 tiny dots,
 * paused when the tab is hidden and drawn once (no motion) for reduced motion.
 */
export function SpotlightDust() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = prefersReducedMotion();
    let width = 0;
    let height = 0;
    let motes: Mote[] = [];
    let raf = 0;
    let last = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(40, Math.max(16, (width * height) / 9000)));
      motes = Array.from({ length: count }, () => makeMote());
      draw(0);
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const m of motes) {
        const halfWidth =
          (width * (CONE_TOP + (CONE_BOTTOM - CONE_TOP) * m.y) * 0.5) * 0.88;
        const x = width / 2 + m.u * halfWidth + Math.sin(time * 0.0004 + m.phase) * m.sway * 40;
        const y = m.y * height;

        // Brightest in the middle of the beam, fading at its edges and ends.
        const edge = 1 - Math.min(1, Math.abs(m.u) ** 2);
        const vertical = Math.sin(Math.PI * Math.min(1, Math.max(0, m.y))) ** 0.7;
        const twinkle = 0.75 + 0.25 * Math.sin(time * 0.0011 + m.phase * 3);
        const a = m.alpha * edge * vertical * twinkle * 0.55;
        if (a < 0.01) continue;

        ctx.fillStyle = `rgba(233,229,220,${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, m.size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.y -= m.speed * dt;
        if (m.y < 0) motes[i] = makeMote(false);
      }
      draw(now);
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (reduced || raf) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    start();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-intro="light"
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100%-var(--stage-floor)/2)] w-full"
    />
  );
}
