"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import "@/styles/journey.css";
import { DEPART_SECONDS, JOURNEY } from "@/config/journey";
import { useJourney } from "@/hooks/useJourney";
import { createJourney } from "@/lib/journey/journey";
import { Entrance } from "@/components/sections/entrance/Entrance";
import { canPrefetch, loadBedroomScene } from "@/lib/bedroom/preload";
import { loadUniverseScene } from "@/lib/universe/preload";

// Three.js and the GLB live in this chunk; it is not part of the first load.
const BedroomScene = dynamic(() => loadBedroomScene().then((m) => m.BedroomScene), { ssr: false });
const UniverseScene = dynamic(() => loadUniverseScene().then((m) => m.UniverseScene), { ssr: false });

// The mascot: one figure on one layer, for all four sections.
const MascotLayer = dynamic(() => import("@/components/mascot/MascotLayer").then((m) => m.MascotLayer), { ssr: false });

/** Scroll keys, for when keyboard focus is not inside the page's scroller. */
const KEYS: Record<string, number> = {
  ArrowDown: 0.12,
  ArrowUp: -0.12,
  PageDown: 0.9,
  PageUp: -0.9,
  " ": 0.9,
  Home: -100,
  End: 100,
};

/**
 * The whole portfolio as one vertical scroll: landing page, bedroom, Project
 * Universe, contact book. A sticky stage fills the screen and holds all the
 * sections, stacked; an empty track behind it provides the scroll distance.
 * Nothing is swapped or remounted on the way: each section reads its own
 * progress from the shared journey, so every transition also runs backwards.
 *
 * Order on the stage, back to front: universe, bedroom, landing page. The
 * section in front fades or moves away to show the one behind.
 */
export function ExperienceShell() {
  const [journey] = useState(createJourney);
  const scroller = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const detach = journey.attach(el);
    el.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      const step = KEYS[e.key];
      const at = document.activeElement;
      if (!step || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || (at && at !== document.body)) return;
      e.preventDefault();
      el.focus({ preventScroll: true });
      el.scrollBy({ top: (e.key === " " && e.shiftKey ? -step : step) * el.clientHeight, behavior: "smooth" });
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      detach();
    };
  }, [journey]);

  // Prepare each section behind the one in view, so scrolling never waits.
  const nearRoom = useJourney(journey, (s) => s.page > 0.01);
  const nearUniverse = useJourney(journey, (s) => s.page > (JOURNEY.exit[1] + JOURNEY.depart[0]) / 2);
  const [idleOnLanding, setIdleOnLanding] = useState(false);
  const [mountRoom, setMountRoom] = useState(false);
  const [mountUniverse, setMountUniverse] = useState(false);
  const [roomSettled, setRoomSettled] = useState(false);
  useEffect(() => {
    if (!canPrefetch()) return;
    const timer = window.setTimeout(() => setIdleOnLanding(true), JOURNEY.prepareRoomAfter);
    return () => window.clearTimeout(timer);
  }, []);
  // The mascot is fetched once the landing page itself has painted.
  const [mountMascot, setMountMascot] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setMountMascot(true), 900);
    return () => window.clearTimeout(timer);
  }, []);
  // Once mounted, a section stays: coming back is instant and nothing resets.
  if (!mountRoom && (nearRoom || idleOnLanding)) setMountRoom(true);
  if (!mountUniverse && mountRoom && (nearUniverse || (roomSettled && canPrefetch()))) setMountUniverse(true);

  const onRoomLoaded = useCallback(() => journey.setReady("room"), [journey]);
  const onRoomSettled = useCallback(() => setRoomSettled(true), []);
  const onUniverseLoaded = useCallback(() => journey.setReady("universe"), [journey]);

  // For styling and assistive tech: which section fills the screen.
  const section = useJourney(journey, (s) =>
    s.exit < 0.5
      ? "landing"
      : s.departTime < DEPART_SECONDS.roomGone / 2
        ? "bedroom"
        : s.contact < 0.5
          ? "universe"
          : "contact",
  );

  return (
    <main ref={scroller} className="journey" data-section={section} tabIndex={-1}>
      <div className="journey__stage">
        {mountUniverse && <UniverseScene journey={journey} onLoaded={onUniverseLoaded} />}
        {mountRoom && (
          <BedroomScene journey={journey} onLoaded={onRoomLoaded} onSettled={onRoomSettled} />
        )}
        <Entrance journey={journey} />
        {mountMascot && <MascotLayer journey={journey} />}
      </div>
      <div aria-hidden style={{ height: `${JOURNEY.contact[1] * 100}%` }} />
    </main>
  );
}
