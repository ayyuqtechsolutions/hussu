"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import "@/styles/environment.css"; // shares the bedroom's display fonts
import "@/styles/universe.css";
import "@/styles/contact.css";
import { CONTACT_COPY, CONTACT_SCROLL } from "@/config/contact";
import { DEPART_SECONDS, JOURNEY } from "@/config/journey";
import { useJourney } from "@/hooks/useJourney";
import type { Journey } from "@/lib/journey/journey";
import { ContactLinks } from "@/components/universe/contact/ContactLinks";
import { projects } from "@/config/projects";
import { UNIVERSE_CAMERA, UNIVERSE_COPY as COPY } from "@/config/universe";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { mascotWorld } from "@/lib/mascot/world";
import { prefersReducedMotion } from "@/lib/motion";
import { easeInOut, phase } from "@/lib/universe/bookShape";
import type { PanelInset } from "@/types/universe";
import { ProjectPanel } from "@/components/universe/ProjectPanel";
import { UniverseWorld } from "@/components/universe/UniverseWorld";

interface Props {
  /** The page's scroll: it brings the universe in and leads on to the book. */
  journey: Journey;
  /** The universe is ready to be scrolled to. */
  onLoaded?: () => void;
}

/**
 * The Project Universe: a full-screen sky of tiny stars and, among them, one
 * glowing star per project in src/config/projects.ts. Selecting a star opens
 * that project's page over the sky.
 *
 * Performance: one point-cloud draw call, a handful of additive sprites, no
 * post-processing, capped pixel ratio. With reduced motion it renders on demand.
 */
export function UniverseScene({ journey, onLoaded }: Props) {
  const hidden = useJourney(journey, (s) => s.departTime <= 0);
  /** The universe may be explored (its stars are live). */
  const settled = useJourney(journey, (s) => s.departTime >= DEPART_SECONDS.universeLive);
  /** The visitor has left the stars behind, toward the book. */
  const away = useJourney(journey, (s) => s.contact > CONTACT_SCROLL.leaveUniverse);
  const [reduced] = useState(prefersReducedMotion);
  const canHover = useMediaQuery("(hover: hover)");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [inset, setInset] = useState<PanelInset | null>(null);
  const [hintGone, setHintGone] = useState(false);
  // Fixed DOM layer for the star labels (drei <Html>). Labels mount only once
  // it exists, so their target never changes; see ProjectStar.
  const [labelLayer, setLabelLayer] = useState<HTMLDivElement | null>(null);

  const [linkLayer, setLinkLayer] = useState<HTMLElement | null>(null);
  const [linksLive, setLinksLive] = useState(false);
  const hoveredLink = useRef<string | null>(null);

  const hover = useCallback(
    (id: string | null) => setHoveredId((prev) => (settled || id === null ? id : prev)),
    [settled],
  );
  const select = useCallback(
    (id: string) => {
      if (!settled) return;
      // A project always opens among the stars.
      if (journey.getState().contact > 0) journey.moveTo(JOURNEY.universeRest);
      setActiveId(id);
      setHoveredId(null);
      setHintGone(true);
    },
    [settled, journey],
  );
  const close = useCallback(() => setActiveId(null), []);
  const handleInset = useCallback((next: PanelInset | null) => {
    setInset((prev) =>
      prev === next || (prev && next && prev.edge === next.edge && prev.size === next.size) ? prev : next,
    );
  }, []);

  useEffect(() => {
    if (!settled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settled]);

  // Scrolling on closes an open project: the page is never locked.
  useEffect(() => {
    if (activeId) return journey.whenScrolledOn(() => setActiveId(null));
  }, [activeId, journey]);
  if (activeId && !settled) setActiveId(null);

  const open = activeId !== null;

  // The mascot steps aside for an open project.
  useEffect(() => {
    mascotWorld.projectOpen = open;
  }, [open]);

  // "Contact me" arrives over the book as it comes to rest.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const follow = () => {
      const k = easeInOut(phase(journey.getState().contact, CONTACT_SCROLL.heading));
      const el = heading.current;
      if (!el) return;
      el.style.opacity = k.toFixed(3);
      el.style.visibility = k > 0 ? "inherit" : "hidden";
      el.style.transform = `translateY(${((1 - k) * -0.6).toFixed(3)}rem)`;
    };
    follow();
    return journey.subscribe(follow);
  }, [journey]);

  return (
    <section
      aria-label="Project universe. Select a star to explore a project."
      className="uni-root"
      data-hidden={hidden}
      data-settled={settled}
      data-open={open}
      data-away={away}
    >
      <div aria-hidden className="uni-backdrop" />
      <div className="uni-canvas">
        <Canvas
          flat
          frameloop={reduced || hidden ? "demand" : "always"}
          onCreated={onLoaded}
          dpr={[1, 1.5]}
          camera={{
            fov: UNIVERSE_CAMERA.fov,
            near: UNIVERSE_CAMERA.near,
            far: UNIVERSE_CAMERA.far,
            // R3F aims a new camera at the origin; starting there keeps it facing -z.
            position: [0, 0, 0],
          }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          onPointerMissed={() => setActiveId(null)}
        >
          <UniverseWorld
            activeId={activeId}
            hoveredId={hoveredId}
            inset={inset}
            reduced={reduced}
            alwaysLabel={!canHover}
            labelLayer={labelLayer}
            onHover={hover}
            onSelect={select}
            journey={journey}
            away={away}
            linkLayer={linkLayer}
            hoveredLink={hoveredLink}
            onLinksLive={setLinksLive}
          />
        </Canvas>
        <div ref={setLabelLayer} className="uni-labels" />
        <ContactLinks layerRef={setLinkLayer} live={linksLive && settled && !open} hoveredLink={hoveredLink} />
      </div>

      <div className="uni-chrome" data-hidden={open}>
        <p className="uni-section-label uni-mono">{COPY.sectionLabel}</p>
        <div className="uni-intro">
          <h2 className="uni-intro__title">{COPY.title}</h2>
          <p className="uni-intro__sub">{COPY.subtitle}</p>
        </div>
        <p className="uni-hint uni-mono" data-visible={settled && !hintGone && !open && !away}>
          <i aria-hidden className="uni-hint__star" />
          {COPY.hint}
        </p>
        <p className="uni-cue" data-visible={settled && !open && !away}>
          <span>{CONTACT_COPY.cue}</span>
          <svg aria-hidden viewBox="0 0 24 20" className="uni-cue__arrow">
            <path d="m4 3 8 7 8-7M4 10l8 7 8-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </p>
      </div>

      <h2 ref={heading} className="contact-heading">
        {CONTACT_COPY.heading}
      </h2>

      {/* Keyboard and screen-reader route to the stars. Invisible until focused. */}
      {settled && (
        <nav
          aria-label="Projects"
          className="uni-nav [&:not(:focus-within)]:sr-only"
        >
          {projects.map((p) => (
            <button key={p.id} type="button" onClick={() => select(p.id)}>
              {p.title}
            </button>
          ))}
        </nav>
      )}

      <ProjectPanel projectId={activeId} onClose={close} onInset={handleInset} />
    </section>
  );
}
