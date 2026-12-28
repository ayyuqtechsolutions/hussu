"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { AgXToneMapping, PCFSoftShadowMap } from "three";
import { BEDROOM_CAMERA, BEDROOM_LIGHTING } from "@/config/bedroom";
import { BedroomRoom } from "@/components/bedroom/BedroomRoom";
import { BedroomLoader } from "@/components/bedroom/BedroomLoader";
import { BedroomInfoPanel } from "@/components/bedroom/BedroomInfoPanel";
import { BedroomObjectNav } from "@/components/bedroom/BedroomObjectNav";
import { BedroomEnvironment } from "@/components/bedroom/environment/BedroomEnvironment";
import { UNIVERSE_TRANSITION } from "@/config/universe";
import { DEPART_SECONDS, JOURNEY } from "@/config/journey";
import { useRoomGestures } from "@/hooks/useRoomGestures";
import { useJourney } from "@/hooks/useJourney";
import { cubicBezier } from "@/lib/bezier";
import type { Journey } from "@/lib/journey/journey";
import { useInteraction } from "@/hooks/useInteraction";
import { mascotWorld } from "@/lib/mascot/world";
import { useMascotEvent } from "@/hooks/useMascotEvent";
import { createInteractionStore } from "@/lib/bedroom/interactionStore";
import { chooseEntranceMode } from "@/lib/bedroom/entranceMemory";
import { BedroomEntryOverlay } from "@/components/bedroom/entrance/BedroomEntryOverlay";
import type { EntrancePhase } from "@/types/entrance";

interface BedroomSceneProps {
  /** The page's scroll. It brings the visitor in, and pulls the camera away. */
  journey: Journey;
  /** The room is loaded and may be scrolled to. */
  onLoaded?: () => void;
  /** The cinematic arrival is over; a good moment to prepare what comes next. */
  onSettled?: () => void;
}

const fadeBackdrop = cubicBezier(0.4, 0, 0.2, 1);
const fadeRoom = cubicBezier(0.4, 0, 0.6, 1);
const between = (t: number, from: number, seconds: number) =>
  Math.min(1, Math.max(0, (t - from) / seconds));

/**
 * The 3D bedroom. Loaded lazily (see lib/bedroom/preload) so none of Three.js
 * or the GLB is downloaded until it is needed.
 *
 * Performance choices for integrated graphics: render on demand (idle = zero
 * GPU work), capped pixel ratio, one static shadow map, no post-processing.
 * The cinematic arrival (components/bedroom/entrance) renders continuously
 * only while it plays, then the scene goes back to on-demand.
 */
export function BedroomScene({ journey, onLoaded, onSettled }: BedroomSceneProps) {
  const roomRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  useRoomGestures(canvasRef);

  // Where the visitor is, as far as the room is concerned.
  const arriving = useJourney(journey, (s) => s.exit >= JOURNEY.bedroomBeginsAt);
  const covered = useJourney(journey, (s) => s.exit <= 0);
  const inFront = useJourney(journey, (s) => s.exit >= 0.98);
  const departing = useJourney(journey, (s) => s.departTime > 0);
  const gone = useJourney(journey, (s) => s.departTime >= DEPART_SECONDS.roomGone);
  const light = useJourney(journey, (s) => s.exit > 0.8 && s.departTime < 1.6);

  // The arrival begins the first time the visitor gets here, and never resets.
  const [begun, setBegun] = useState(false);
  if (arriving && !begun) setBegun(true);
  const [loaded, setLoaded] = useState(false);
  const ready = loaded && begun;
  const handleReady = useCallback(() => {
    setLoaded(true);
    onLoaded?.();
  }, [onLoaded]);
  const [store] = useState(createInteractionStore);
  const activeId = useInteraction(store, (s) => s.activeId);
  const hoveredId = useInteraction(store, (s) => s.hoveredId);
  const mascotEvent = useMascotEvent();
  // The full cinematic arrival plays on the first visit; returns are quiet.
  const [entranceMode] = useState(chooseEntranceMode);
  const [entrancePhase, setEntrancePhase] = useState<EntrancePhase | null>(null);

  // The mascot joins in with whatever is open.
  useEffect(() => {
    mascotWorld.activeObject = activeId;
  }, [activeId]);

  // Escape leaves the current interaction.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") store.clear();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [store]);

  useEffect(() => {
    if (entrancePhase === "clear") onSettled?.();
  }, [entrancePhase, onSettled]);

  // Scrolling on closes an open object: the page is never locked.
  useEffect(() => {
    if (activeId) return journey.whenScrolledOn(() => store.clear());
  }, [activeId, journey, store]);
  useEffect(() => {
    if (departing || !inFront) store.clear();
  }, [departing, inFront, store]);

  // The cursor needs dark ink while the colour fields are behind it.
  useEffect(() => {
    document.documentElement.classList.toggle("env-light", light);
    return () => document.documentElement.classList.remove("env-light");
  }, [light]);

  // Leaving: the colour fields dissolve and then the room fades, at the same
  // moments of the pull-away as always, but moved by the scroll.
  useEffect(() => {
    const follow = () => {
      const t = journey.getState().departTime;
      const U = UNIVERSE_TRANSITION;
      roomRef.current?.style.setProperty("--backdrop", (1 - fadeBackdrop(between(t, 0.5, 2.2))).toFixed(4));
      if (canvasRef.current) {
        canvasRef.current.style.opacity =
          t > 0 ? (1 - fadeRoom(between(t, U.roomFadeDelay, U.roomFadeSeconds))).toFixed(4) : "";
      }
    };
    follow();
    return journey.subscribe(follow);
  }, [journey]);

  return (
    <section
      ref={roomRef}
      aria-label="Interactive 3D bedroom. Drag to rotate, pinch to zoom."
      data-hidden={covered || gone}
      data-active={activeId ?? ""}
      data-hover={hoveredId ?? ""}
      data-mascot-event={mascotEvent.type}
      className="room"
      // While leaving, the room floats over the universe waiting behind it.
      style={{ background: departing ? "transparent" : "var(--color-void)" }}
    >
      <BedroomEnvironment
        store={store}
        ready={ready}
        departing={departing}
        entrancePhase={entrancePhase}
      />
      {entranceMode === "full" && <BedroomEntryOverlay phase={entrancePhase} />}
      <div
        ref={canvasRef}
        className={`room__canvas absolute inset-0 z-10 ${
          departing ? "" : "transition-opacity duration-[1400ms] ease-out"
        } ${ready ? "opacity-100" : "opacity-0"}`}
      >
        <Canvas
          frameloop="demand"
          dpr={[1, 1.75]}
          shadows={{ type: PCFSoftShadowMap }}
          camera={{
            fov: BEDROOM_CAMERA.fov,
            near: BEDROOM_CAMERA.near,
            far: BEDROOM_CAMERA.far,
            position: [0, 0, 10],
          }}
          gl={{ antialias: true, powerPreference: "high-performance", alpha: true }}
          onPointerMissed={() => store.clear()}
          onCreated={({ gl }) => {
            gl.toneMapping = AgXToneMapping;
            gl.toneMappingExposure = BEDROOM_LIGHTING.exposure;
            gl.shadowMap.autoUpdate = false;
          }}
        >
          <Suspense fallback={null}>
            <BedroomRoom
              store={store}
              onReady={handleReady}
              journey={journey}
              begun={begun}
              inView={inFront && !departing}
              departing={departing}
              skipArrival={gone}
              entranceMode={entranceMode}
              onEntrancePhase={setEntrancePhase}
            />
          </Suspense>
        </Canvas>
      </div>
      {begun && !loaded && <BedroomLoader />}
      {ready && (
        <>
          <BedroomObjectNav store={store} />
          <BedroomInfoPanel store={store} />
        </>
      )}
    </section>
  );
}
