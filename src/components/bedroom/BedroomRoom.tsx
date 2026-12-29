"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";
import { Vector3, type Group, type PerspectiveCamera } from "three";
import { useGLTF } from "@react-three/drei";
import { BEDROOM_MODEL_URL } from "@/config/bedroom";
import { buildBedroomRegistry } from "@/lib/bedroom/registry";
import { BedroomObjectsProvider } from "@/components/bedroom/BedroomObjectsContext";
import { BedroomLighting } from "@/components/bedroom/BedroomLighting";
import { BedroomCameraRig } from "@/components/bedroom/BedroomCameraRig";
import { BedroomInteractionEffects } from "@/components/bedroom/BedroomInteractionEffects";
import { BedroomInteractionProvider } from "@/components/bedroom/BedroomInteractionContext";
import { RoomClock } from "@/components/bedroom/RoomClock";
import { useRoomPointer } from "@/components/bedroom/useRoomPointer";
import type { InteractionStore } from "@/lib/bedroom/interactionStore";
import { BedroomDeparture } from "@/components/bedroom/BedroomDeparture";
import { prepareBedroom } from "@/components/bedroom/prepareBedroom";
import { WholeRoom } from "@/components/bedroom/entrance/WholeRoom";
import { BedroomEntrance } from "@/components/bedroom/entrance/BedroomEntrance";
import { MascotProps } from "@/components/mascot/MascotProps";
import { mascotWorld } from "@/lib/mascot/world";
import type { CameraPose } from "@/components/bedroom/BedroomCameraRig";
import type { Journey } from "@/lib/journey/journey";
import type { EntranceMode, EntrancePhase } from "@/types/entrance";

// Starts the download as soon as this chunk is imported (see lib/bedroom/preload).
// Draco/Meshopt are off: the export uses neither, so no decoder is fetched.
useGLTF.preload(BEDROOM_MODEL_URL, false, false);

interface BedroomRoomProps {
  store: InteractionStore;
  onReady: () => void;
  /** The visitor is leaving for the Project Universe. */
  departing?: boolean;
  journey: Journey;
  /** The visitor has reached the room: play the arrival. */
  begun: boolean;
  /** The room is the section in view and may be explored. */
  inView: boolean;
  /** The visitor has scrolled past the room: finish the arrival out of sight. */
  skipArrival: boolean;
  /** "full" plays the cinematic arrival; "quiet" (returning, reduced motion) does not. */
  entranceMode: EntranceMode;
  /** Reports the arrival's progress to the DOM around the room. */
  onEntrancePhase: (phase: EntrancePhase) => void;
}

/** The actual room. Suspends until the GLB is loaded. */
export function BedroomRoom({
  store,
  onReady,
  departing = false,
  journey,
  begun,
  inView,
  skipArrival,
  entranceMode,
  onEntrancePhase,
}: BedroomRoomProps) {
  const { scene } = useGLTF(BEDROOM_MODEL_URL, false, false);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;

  const pointer = useRoomPointer(store);

  const registry = useMemo(() => {
    prepareBedroom(scene);
    return buildBedroomRegistry(scene);
  }, [scene]);

  // The arrival animates one wrapper around the whole model (never its parts).
  const pivot = useRef<Group>(null);
  // Where the camera belongs in the room, whatever the pull-away does to it.
  const pose = useRef<CameraPose>({ position: new Vector3(), target: new Vector3() });
  const center = useMemo(() => registry.bounds.getCenter(new Vector3()), [registry]);
  const [entranceDone, setEntranceDone] = useState(false);
  const finishEntrance = useCallback(() => setEntranceDone(true), []);

  useEffect(() => {
    // The room is static, so its shadow is rendered once instead of every frame.
    gl.shadowMap.needsUpdate = true;
    invalidate();
    onReady();
  }, [gl, invalidate, onReady, registry]);

  // Lets the mascot stand in this room (he is drawn on his own layer).
  useEffect(() => {
    mascotWorld.room = { camera, holder: registry.root, registry };
    return () => {
      mascotWorld.room = null;
    };
  }, [camera, registry]);
  useEffect(() => {
    mascotWorld.roomSettled = entranceDone;
  }, [entranceDone]);

  return (
    <BedroomObjectsProvider value={registry}>
      <BedroomInteractionProvider value={store}>
        <WholeRoom center={center} pivot={pivot}>
          <primitive object={scene} {...pointer} />
          <MascotProps registry={registry} store={store} />
        </WholeRoom>
        <BedroomEntrance
          registry={registry}
          pivot={pivot}
          mode={entranceMode}
          begun={begun}
          skip={skipArrival}
          onPhase={onEntrancePhase}
          onDone={finishEntrance}
        />
        <BedroomLighting registry={registry} />
        <BedroomCameraRig
          registry={registry}
          store={store}
          journey={journey}
          pose={pose}
          begun={begun}
          inView={inView}
          departing={departing}
          entranceDone={entranceDone}
        />
        <BedroomDeparture journey={journey} pose={pose} />
        <RoomClock registry={registry} />
        <BedroomInteractionEffects registry={registry} store={store} />
      </BedroomInteractionProvider>
    </BedroomObjectsProvider>
  );
}
