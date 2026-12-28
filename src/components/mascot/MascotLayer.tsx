"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { NoToneMapping } from "three";
import { MascotActor } from "@/components/mascot/MascotActor";
import { useJourney } from "@/hooks/useJourney";
import type { Journey } from "@/lib/journey/journey";
import { MASCOT_FOV } from "@/lib/mascot/stations";

/**
 * The mascot's own transparent layer. There is exactly one of him for the
 * whole page: he travels between the sections, so he is never mounted twice,
 * swapped or reset. The layer never receives a click, tap or hover.
 */
export function MascotLayer({ journey }: { journey: Journey }) {
  const onLanding = useJourney(journey, (s) => s.exit < 1);
  return (
    <div className="mascot-layer" data-front={onLanding} aria-hidden>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ fov: MASCOT_FOV, near: 0.1, far: 90, position: [0, 0, 0] }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMapping: NoToneMapping }}
      >
        <Suspense fallback={null}>
          <MascotActor journey={journey} />
        </Suspense>
      </Canvas>
    </div>
  );
}
