"use client";

import { useProgress } from "@react-three/drei";

/** Quiet loading state: one hairline that fills while the room downloads. */
export function BedroomLoader() {
  const progress = useProgress((s) => s.progress);

  return (
    <div
      role="status"
      aria-live="polite"
      className="scene-arrive pointer-events-none absolute inset-0 flex items-center justify-center"
    >
      <span className="sr-only">Loading the room</span>
      <span aria-hidden className="relative block h-px w-28 overflow-hidden bg-line">
        <span
          className="absolute inset-0 origin-left bg-dim transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${Math.max(progress, 4) / 100})` }}
        />
      </span>
    </div>
  );
}
