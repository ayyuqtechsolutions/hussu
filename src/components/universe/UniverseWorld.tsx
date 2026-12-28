"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { type Group } from "three";
import { CONTACT_SCROLL } from "@/config/contact";
import { DEPART_SECONDS } from "@/config/journey";
import type { Journey } from "@/lib/journey/journey";
import { phase } from "@/lib/universe/bookShape";
import { UNIVERSE_TRANSITION as T } from "@/config/universe";
import { projects } from "@/config/projects";
import { toWorld, type LayoutPoint } from "@/lib/universe/layout";
import type { PanelInset, UniverseMotion } from "@/types/universe";
import { AmbientStars } from "@/components/universe/AmbientStars";
import { ProjectStar, type StarState } from "@/components/universe/ProjectStar";
import { Starfield } from "@/components/universe/Starfield";
import { DriftingStars } from "@/components/universe/DriftingStars";
import { GuideRocket } from "@/components/universe/GuideRocket";
import { useStarTextures } from "@/components/universe/StarSprites";
import { UniverseCameraRig } from "@/components/universe/UniverseCameraRig";
import { ContactBook } from "@/components/universe/contact/ContactBook";
import { UniverseSpaceContext } from "@/components/universe/UniverseSpaceContext";

interface Props {
  activeId: string | null;
  hoveredId: string | null;
  inset: PanelInset | null;
  reduced: boolean;
  alwaysLabel: boolean;
  /** Fixed DOM layer the star labels are attached to (null until it exists). */
  labelLayer: HTMLElement | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  /** The page's scroll: arrival, and the way to the contact book. */
  journey: Journey;
  /** The visitor has scrolled away from the stars. */
  away: boolean;
  linkLayer: HTMLElement | null;
  hoveredLink: MutableRefObject<string | null>;
  onLinksLive: (live: boolean) => void;
}

/** Everything inside the universe's canvas. */
export function UniverseWorld({
  activeId,
  hoveredId,
  inset,
  reduced,
  alwaysLabel,
  labelLayer,
  onHover,
  onSelect,
  journey,
  away,
  linkLayer,
  hoveredLink,
  onLinksLive,
}: Props) {
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const aspect = Math.max(size.width / Math.max(size.height, 1), 0.4);
  const small = size.width < 700;
  // Bucketed, so a small resize does not rebuild the sky.
  const extentAspect = Math.min(Math.max(Math.round(aspect * 4) / 4, 0.55), 2.4) * 1.3;

  const textures = useStarTextures();
  const motion = useRef<UniverseMotion>({
    stars: 0,
    project: 0,
    back: -6,
    focus: 0,
    fx: 0,
    fy: 0,
    fz: 0,
    ox: 0,
    oy: 0,
    dim: 1,
    contact: 0,
    clear: 0,
  });

  // Scrolling toward the contact book: the sky rises out of view, nearer
  // stars faster than far ones, and thins out. At the top nothing moves.
  const farSky = useRef<Group>(null);
  const nearSky = useRef<Group>(null);
  const starLayer = useRef<Group>(null);
  const arrival = useRef<gsap.core.Timeline | null>(null);
  useFrame(() => {
    const m = motion.current;
    const s = journey.getState();
    arrival.current?.time(s.departTime);
    if (reduced) m.stars = m.project = s.departTime / DEPART_SECONDS.total;
    m.contact = s.contact;
    // The names come up with their stars, not before them.
    if (labelLayer) labelLayer.style.opacity = m.project.toFixed(3);
    const c = phase(m.contact, CONTACT_SCROLL.clear);
    m.clear = c * c * (3 - 2 * c);
    const lift = Math.pow(c, 1.5);
    if (farSky.current) farSky.current.position.y = lift * 62;
    if (nearSky.current) nearSky.current.position.y = lift * 46;
    if (starLayer.current) starLayer.current.position.y = lift * 36;
  }, -1); // before everything else in the frame, so nothing lags a frame behind

  // Tall narrow screens use each star's portrait arrangement, when it has one.
  const portrait = aspect < 0.8;
  const positions = useMemo(
    () =>
      new Map(
        projects.map((p) => [
          p.id,
          toWorld((portrait && p.star.mobilePosition) || p.star.position, aspect),
        ]),
      ),
    [aspect, portrait],
  );
  const target = activeId ? (positions.get(activeId) ?? null) : null;

  const space = useMemo(() => ({ toWorld: (point: LayoutPoint) => toWorld(point, aspect) }), [aspect]);

  // Arrival: the same sequence as ever, scrubbed. The sky appears while the bedroom is still leaving; the project stars come last.
  useEffect(() => {
    const m = motion.current;
    const unsubscribe = journey.subscribe(invalidate);
    if (reduced) {
      m.back = 0;
      return unsubscribe;
    }
    // Paused: the scroll moves through it (see the frame callback above).
    const tl = gsap.timeline({ paused: true });
    arrival.current = tl;
    tl.to(m, { back: 0, duration: T.starsDelay + T.starsSeconds + 1, ease: "power2.out" }, 0);
    tl.to(m, { stars: 1, duration: T.starsSeconds, ease: "power1.inOut" }, T.starsDelay);
    tl.to(m, { project: 1, duration: T.projectSeconds, ease: "power1.inOut" }, T.projectDelay);
    return () => {
      unsubscribe();
      tl.kill();
    };
  }, [reduced, invalidate, journey]);

  // Everything except the selected star steps back.
  useEffect(() => {
    motion.current.dim = activeId ? 0.5 : 1;
    invalidate();
  }, [activeId, invalidate]);

  // Lets the custom cursor grow over a star.
  useEffect(() => {
    const canvas = gl.domElement;
    if (hoveredId) canvas.dataset.cursor = "interactive";
    else delete canvas.dataset.cursor;
    return () => {
      delete canvas.dataset.cursor;
    };
  }, [gl, hoveredId]);

  const stateOf = (id: string): StarState =>
    activeId === id ? "active" : activeId ? "dim" : hoveredId === id ? "hover" : "idle";

  return (
    <UniverseSpaceContext.Provider value={space}>
      <group ref={farSky}>
        <Starfield motion={motion} reduced={reduced} extentAspect={extentAspect} small={small} />
      </group>
      <group ref={nearSky}>
        <DriftingStars motion={motion} reduced={reduced} extentAspect={extentAspect} small={small} />
      </group>
      <group ref={starLayer}>
      <AmbientStars textures={textures} motion={motion} reduced={reduced} />
      {projects.map((project) => (
        <ProjectStar
          key={project.id}
          project={project}
          position={positions.get(project.id)!}
          state={stateOf(project.id)}
          textures={textures}
          motion={motion}
          reduced={reduced}
          alwaysLabel={alwaysLabel}
          labelLayer={labelLayer}
          onHover={onHover}
          onSelect={onSelect}
        />
      ))}
      </group>
      <GuideRocket motion={motion} textures={textures} reduced={reduced} hidden={activeId !== null || away} labelLayer={labelLayer} />
      <UniverseCameraRig motion={motion} reduced={reduced} target={target} inset={inset} />
      <ContactBook
        motion={motion}
        textures={textures}
        reduced={reduced}
        linkLayer={linkLayer}
        hoveredLink={hoveredLink}
        onLinksLive={onLinksLive}
      />
    </UniverseSpaceContext.Provider>
  );
}
