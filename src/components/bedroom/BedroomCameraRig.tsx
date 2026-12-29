"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type MutableRefObject,
} from "react";
import { useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import gsap from "gsap";
import { MathUtils, PerspectiveCamera, Spherical, TOUCH, Vector3 } from "three";
import {
  BEDROOM_CAMERA as C,
  BEDROOM_FALLBACK_VIEW_DIRECTION,
  BEDROOM_SOURCE_CAMERA,
} from "@/config/bedroom";
import { BEDROOM_INTERACTION, BEDROOM_OBJECTS } from "@/config/bedroomObjects";
import { useInteraction } from "@/hooks/useInteraction";
import { endFromPosition, flyCamera } from "@/lib/bedroom/cameraFlight";
import { computeRoomFraming } from "@/lib/bedroom/roomFraming";
import { computeFocusPose, measureSubject, type FocusPose } from "@/lib/bedroom/focusPose";
import type { InteractionStore } from "@/lib/bedroom/interactionStore";
import type { BedroomObjectId } from "@/types/interaction";
import { prefersReducedMotion } from "@/lib/motion";
import type { BedroomObjectRegistry } from "@/types/bedroom";
import type { Journey } from "@/lib/journey/journey";

/** A camera position and what it looks at. */
export interface CameraPose {
  position: Vector3;
  target: Vector3;
}

/**
 * Opening view, arrival move and orbit limits for the room.
 *
 * - The opening direction comes from the Blender file's CAM_ISO_MAIN; on wide
 *   screens the camera is lowered slightly so the room can be shown larger.
 * - The distance is fitted to the room's real outline and the outline is
 *   centred, so the room fills ~85% of the viewport height (or ~94% of the
 *   width on portrait screens) without being cropped, at any aspect ratio.
 * - Drag rotates (limited), pinch zooms (limited; on a computer also Ctrl +
 *   wheel or dragging with the wheel pressed), panning is off. A plain wheel or
 *   a one-finger swipe up or down belongs to the page (see useRoomGestures).
 *   Fully zoomed out, the whole room is visible from every allowed angle.
 * - Selecting an object flies the camera to it (and shifts the view so the
 *   object sits clear of the info panel); deselecting flies back to exactly
 *   where the visitor was. While focused the visitor can still look around
 *   within a small range.
 */
export function BedroomCameraRig({
  registry,
  store,
  journey,
  pose,
  begun,
  inView,
  departing = false,
  entranceDone = true,
}: {
  registry: BedroomObjectRegistry;
  store: InteractionStore;
  journey: Journey;
  /**
   * Kept up to date with where the camera belongs in the room. While the
   * visitor scrolls away, BedroomDeparture moves the camera relative to it.
   */
  pose: MutableRefObject<CameraPose>;
  /** The visitor has reached the room: play the arrival move. */
  begun: boolean;
  /** The room is in view and may be explored. */
  inView: boolean;
  /** The visitor is scrolling away: BedroomDeparture has the camera. */
  departing?: boolean;
  /** The cinematic arrival has finished; until then the room can't be explored. */
  entranceDone?: boolean;
}) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  // The camera has finished its arrival move...
  const [arrived, setArrived] = useState(false);
  // ...and the room has finished its own entrance: only then is it explorable.
  const interactive = arrived && entranceDone;
  const userMoved = useRef(false);
  const pointerDown = useRef(false);
  const introRunning = useRef(false);

  const activeId = useInteraction(store, (st) => st.activeId);
  const inset = useInteraction(store, (st) => st.panelInset);
  const [mode, setMode] = useState<"room" | "focus">("room");
  const [moving, setMoving] = useState(false);
  const [focusPose, setFocusPose] = useState<FocusPose | null>(null);
  const savedView = useRef<{ position: Vector3; target: Vector3 } | null>(null);
  const flight = useRef<gsap.core.Tween | null>(null);
  const handledId = useRef<BedroomObjectId | null>(null);
  const viewOffset = useRef({ x: 0, y: 0 });

  // Direction of the Blender camera, as seen from the middle of the room.
  const authored = useMemo(() => {
    const center = registry.bounds.getCenter(new Vector3());
    const source = registry.get(BEDROOM_SOURCE_CAMERA);
    const direction = source
      ? source.getWorldPosition(new Vector3()).sub(center).normalize()
      : new Vector3(...BEDROOM_FALLBACK_VIEW_DIRECTION).normalize();
    const spherical = new Spherical().setFromVector3(direction);
    return { center, phi: spherical.phi, theta: spherical.theta };
  }, [registry]);

  const aspect = size.width / Math.max(size.height, 1);

  const framing = useMemo(
    () => computeRoomFraming(registry.fitPoints, authored, aspect),
    [registry, authored, aspect],
  );

  // Each interactive object, measured once in its resting (closed) state.
  const subjects = useMemo(() => {
    const out = new Map<BedroomObjectId, ReturnType<typeof measureSubject>>();
    for (const config of Object.values(BEDROOM_OBJECTS)) {
      const parts = [config.rootName, ...(config.parts ?? [])].flatMap((name) => registry.get(name) ?? []);
      if (parts.length > 0) out.set(config.id, measureSubject(...parts));
    }
    return out;
  }, [registry]);

  // Latest values for code that runs outside React renders (tweens, effects).
  const framingRef = useRef(framing);
  const targetRef = useRef(framing.target.clone());
  useEffect(() => {
    framingRef.current = framing;
    // Once the visitor has moved the camera, keep their look-at point stable.
    if (!userMoved.current) targetRef.current.copy(framing.target);
  }, [framing]);

  const remember = () => {
    pose.current.position.copy(camera.position);
    pose.current.target.copy(targetRef.current);
  };
  const place = (radius: number, phi: number, theta: number) => {
    camera.position
      .setFromSpherical(new Spherical(radius, phi, theta))
      .add(targetRef.current);
    camera.lookAt(targetRef.current);
    remember();
    invalidate();
  };
  const placeRef = useRef(place);
  useEffect(() => {
    placeRef.current = place;
  });

  // Arrival move, or an instant placement for reduced motion.
  useLayoutEffect(() => {
    targetRef.current.copy(framingRef.current.target);
    const placeNow = (r: number, p: number, t: number) => placeRef.current(r, p, t);

    if (prefersReducedMotion()) {
      placeNow(framingRef.current.distance, framingRef.current.phi, authored.theta);
      setArrived(true);
      return;
    }

    const { intro } = C;
    const k = { t: 0 };
    const apply = () => {
      const t = k.t;
      const f = framingRef.current;
      placeNow(
        f.distance * MathUtils.lerp(intro.distanceFactor, 1, t),
        f.phi + MathUtils.lerp(intro.polar, 0, t),
        authored.theta + MathUtils.lerp(intro.azimuth, 0, t),
      );
    };
    apply();
    if (!begun) return; // waits in its opening position behind the landing page
    introRunning.current = true;
    const tween = gsap.to(k, {
      t: 1,
      duration: intro.duration,
      ease: "power3.out",
      onUpdate: apply,
      onComplete: () => {
        introRunning.current = false;
        setArrived(true);
      },
    });
    return () => {
      tween.kill();
      introRunning.current = false;
    };
  }, [authored, begun]);

  // Hand the camera to OrbitControls once the arrival has finished.
  useEffect(() => {
    const controls = controlsRef.current;
    if (!interactive || !controls) return;
    controls.target.copy(targetRef.current);
    controls.update();
  }, [interactive]);

  // Objects can be selected only once the visitor has the camera.
  useEffect(() => {
    store.setEnabled(interactive && inView);
    return () => store.setEnabled(false);
  }, [store, interactive, inView]);

  // Fly to the selected object, or back to where the visitor was.
  useEffect(() => {
    if (!interactive || handledId.current === activeId) return;
    handledId.current = activeId;
    flight.current?.kill();
    // Flights start from where the camera belongs, not from a scrolled-away view.
    if (journey.getState().departTime > 0) camera.position.copy(pose.current.position);
    const onFrame = () => {
      pose.current.position.copy(camera.position);
      pose.current.target.copy(targetRef.current);
      invalidate();
    };

    if (activeId) {
      const subject = subjects.get(activeId);
      if (!subject) return;
      if (!savedView.current) {
        savedView.current = {
          position: camera.position.clone(),
          target: targetRef.current.clone(),
        };
      }
      const side = window.matchMedia("(min-width: 1024px)").matches;
      const pose = computeFocusPose(
        subject,
        BEDROOM_OBJECTS[activeId].view,
        C.fov,
        size.width / Math.max(size.height, 1),
        side ? "right" : "bottom",
        side ? BEDROOM_INTERACTION.panelFraction.side : BEDROOM_INTERACTION.panelFraction.sheet,
      );
      setFocusPose(pose);
      setMoving(true);
      flight.current = flyCamera(camera, targetRef.current, pose, {
        seconds: BEDROOM_INTERACTION.flightSeconds,
        onFrame,
        onComplete: () => {
          setMode("focus");
          setMoving(false);
        },
      });
    } else if (savedView.current) {
      const saved = savedView.current;
      setMoving(true);
      flight.current = flyCamera(
        camera,
        targetRef.current,
        endFromPosition(saved.position, saved.target),
        {
          seconds: BEDROOM_INTERACTION.flightSeconds,
          onFrame,
          onComplete: () => {
            savedView.current = null;
            setFocusPose(null);
            setMode("room");
            setMoving(false);
          },
        },
      );
    }
  }, [activeId, interactive, subjects, camera, size, invalidate, journey, pose]);

  useEffect(() => () => void flight.current?.kill(), []);

  // After any flight, let OrbitControls pick up from the camera's new pose.
  useEffect(() => {
    const controls = controlsRef.current;
    if (!interactive || moving || !controls) return;
    controls.target.copy(targetRef.current);
    controls.update();
  }, [interactive, moving, mode]);

  // Keep the selected object clear of the info panel by sliding the view sideways.
  useEffect(() => {
    const goal =
      activeId && inset
        ? inset.edge === "right"
          ? { x: inset.size / 2, y: 0 }
          : { x: 0, y: inset.size / 2 }
        : { x: 0, y: 0 };
    const apply = () => {
      const { x, y } = viewOffset.current;
      if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) camera.clearViewOffset();
      else camera.setViewOffset(size.width, size.height, x, y, size.width, size.height);
      invalidate();
    };
    const tween = gsap.to(viewOffset.current, {
      ...goal,
      duration: prefersReducedMotion() ? 0.01 : 1,
      ease: "power3.inOut",
      onUpdate: apply,
      onComplete: apply,
    });
    return () => void tween.kill();
  }, [activeId, inset, size, camera, invalidate]);

  // Window resized or rotated: refit unless the visitor has taken over.
  useEffect(() => {
    const controls = controlsRef.current;
    if (!interactive || userMoved.current || introRunning.current || !controls) return;
    if (mode !== "room" || moving || savedView.current) return;
    controls.target.copy(framing.target);
    placeRef.current(framing.distance, framing.phi, authored.theta);
    controls.update();
  }, [framing, interactive, authored, mode, moving]);

  // Limits: the whole room, or a small range around the focused object.
  const orbit = BEDROOM_INTERACTION.focusOrbit;
  const focusing = mode === "focus" && focusPose !== null;
  const limits = focusing
    ? {
        minDistance: focusPose.distance * orbit.zoomIn,
        maxDistance: focusPose.distance * orbit.zoomOut,
        minPolar: Math.max(C.minPolar, focusPose.phi - MathUtils.degToRad(orbit.polar)),
        maxPolar: Math.min(C.maxPolar, focusPose.phi + MathUtils.degToRad(orbit.polar)),
        minAzimuth: Math.max(authored.theta - C.azimuthLeft, focusPose.theta - MathUtils.degToRad(orbit.azimuth)),
        maxAzimuth: Math.min(authored.theta + C.azimuthRight, focusPose.theta + MathUtils.degToRad(orbit.azimuth)),
      }
    : {
        minDistance: framing.minDistance,
        maxDistance: framing.maxDistance,
        minPolar: C.minPolar,
        maxPolar: C.maxPolar,
        minAzimuth: authored.theta - C.azimuthLeft,
        maxAzimuth: authored.theta + C.azimuthRight,
      };

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={interactive && !moving && inView && !departing}
      enablePan={false}
      enableDamping
      dampingFactor={C.dampingFactor}
      rotateSpeed={C.rotateSpeed}
      zoomSpeed={C.zoomSpeed}
      minPolarAngle={limits.minPolar}
      maxPolarAngle={limits.maxPolar}
      minAzimuthAngle={limits.minAzimuth}
      maxAzimuthAngle={limits.maxAzimuth}
      minDistance={limits.minDistance}
      maxDistance={limits.maxDistance}
      touches={{ ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_ROTATE }}
      onStart={() => {
        pointerDown.current = true;
      }}
      onEnd={() => {
        pointerDown.current = false;
      }}
      onChange={() => {
        // A plain click doesn't move the camera, so it doesn't count.
        if (pointerDown.current) userMoved.current = true;
        if (!moving && journey.getState().departTime <= 0) remember();
      }}
    />
  );
}
