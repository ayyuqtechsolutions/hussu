"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import "@/styles/entrance.css";
import { siteConfig } from "@/config/site";
import { useEnvironmentPointer } from "@/hooks/useEnvironmentPointer";
import { useJourney } from "@/hooks/useJourney";
import type { Journey } from "@/lib/journey/journey";
import { prefersReducedMotion } from "@/lib/motion";
import { MascotStage } from "@/components/mascot/MascotStage";
import { StageFloor } from "@/components/sections/entrance/StageFloor";
import { SpotlightDust } from "@/components/sections/entrance/SpotlightDust";
import { FilmGrain } from "@/components/sections/entrance/FilmGrain";
import { EntranceBackdrop } from "@/components/sections/entrance/EntranceBackdrop";
import { PortraitFrame } from "@/components/sections/entrance/PortraitFrame";
import { playEntranceIntro } from "@/lib/transitions/entranceIntro";
import { createEntranceExit } from "@/lib/transitions/entranceExit";

interface EntranceProps {
  /** The page's scroll; its `exit` progress drives the way out of this section. */
  journey: Journey;
}

/** Fonts the heading and button need before the opening sequence plays. */
const HERO_FONTS = [
  '900 1em "Fraunces Hero"',
  'italic 900 1em "Fraunces Hero"',
  'italic 400 1em "Fraunces Hero"',
];

export function Entrance({ journey }: EntranceProps) {
  const rootRef = useRef<HTMLElement>(null);
  const gone = useJourney(journey, (s) => s.exit >= 1);
  const { identity, entrance } = siteConfig;
  const { greeting, connector, first, last } = entrance.headline;

  // Everything starts hidden in CSS. The opening sequence plays once the
  // display font is in (or after a short wait), so the heading never swaps
  // fonts in front of the visitor.
  //
  // The way out is the original exit sequence, moved by the scroll instead of
  // a clock. It is built once the opening has finished (they share elements);
  // scrolling early just makes the opening hurry.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancelled = false;
    let ctx: gsap.Context | null = null;
    let intro: gsap.core.Timeline | null = null;
    let exit: gsap.core.Timeline | null = null;

    const follow = () => {
      const p = journey.getState().exit;
      if (exit) exit.progress(p);
      else if (p > 0) intro?.timeScale(8);
    };
    const start = () => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        intro = playEntranceIntro(root);
        intro.eventCallback("onComplete", () => {
          ctx?.add(() => {
            exit = createEntranceExit(root);
          });
          follow();
        });
      }, root);
      if (!exit && prefersReducedMotion()) ctx.add(() => (exit = createEntranceExit(root)));
      follow();
    };
    const unsubscribe = journey.subscribe(follow);

    if (prefersReducedMotion()) {
      start();
    } else {
      const loading = Promise.all(HERO_FONTS.map((f) => document.fonts.load(f))).catch(
        () => undefined,
      );
      const timeout = new Promise((resolve) => window.setTimeout(resolve, 1400));
      void Promise.race([loading, timeout]).then(start);
    }

    return () => {
      cancelled = true;
      unsubscribe();
      ctx?.revert();
    };
  }, [journey]);

  // Parallax for the colour layers and tilt for the photo.
  useEnvironmentPointer(rootRef, true);

  return (
    <section ref={rootRef} aria-label="Introduction" className="entrance" data-hidden={gone}>
      <EntranceBackdrop />

      <div className="entrance__grid">
        {/* Stage: the mascot stands here (drawn by MascotLayer). */}
        <div data-exit="stage" className="entrance__stage">
          <StageFloor />
          <SpotlightDust />
          <MascotStage />
        </div>

        {/* Introduction */}
        <div data-exit="copy" className="entrance__intro">
          {identity.name && (
            <p data-intro="fade" className="hero-identity">
              {identity.name}
              {identity.role && ` · ${identity.role}`}
            </p>
          )}
          {/* Reads as one sentence; the line breaks and colours are only styling. */}
          <h1 className="hero-h1">
            <span className="hero-line">
              <span data-intro="rise" className="hero-greeting">{greeting}</span>
            </span>{" "}
            <span className="hero-line hero-line--tag">
              <span data-intro="rise" className="hero-connector">{connector}</span>
            </span>{" "}
            <span className="hero-line">
              <span data-intro="rise" className="hero-first">{first}</span>
            </span>{" "}
            <span className="hero-line">
              <span data-intro="rise" className="hero-last">{last}</span>
            </span>
          </h1>
          <p data-intro="fade" className="hero-support">
            {entrance.support}
          </p>
        </div>
      </div>

      <PortraitFrame />

      {entrance.caption && (
        <p data-exit="copy" data-intro="fade" className="entrance__caption">
          {entrance.caption}
        </p>
      )}

      <FilmGrain />
    </section>
  );
}
