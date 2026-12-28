"use client";

import { useEffect, useRef, useState } from "react";
import "@/styles/environment.css";
import "@/styles/bedroom-entrance.css";
import { useEnvironmentPointer } from "@/hooks/useEnvironmentPointer";
import { useInteraction } from "@/hooks/useInteraction";
import type { InteractionStore } from "@/lib/bedroom/interactionStore";
import { EnvironmentBackdrop } from "@/components/bedroom/environment/EnvironmentBackdrop";
import { SectionHeading } from "@/components/bedroom/environment/SectionHeading";
import { SmokyIntroBox } from "@/components/bedroom/environment/SmokyIntroBox";
import type { EntrancePhase } from "@/types/entrance";
import { FloatingNotepad } from "@/components/bedroom/environment/FloatingNotepad";

interface Props {
  store: InteractionStore;
  /** The room has loaded and is fading in. */
  ready: boolean;
  /** The visitor is leaving for the Project Universe: the overlay steps aside. */
  departing?: boolean;
  /** Progress of the room's arrival; the intro box and notepad wait for it to settle. */
  entrancePhase?: EntrancePhase | null;
}

const FONTS = ['900 1em "Fraunces Env"', 'italic 700 1em "Fraunces Env"', '500 1em "DM Mono Env"', '700 1em "Caveat Env"'];

/**
 * Everything around the bedroom: the colour-field backdrop (behind the 3D
 * canvas) and the heading, smoky introduction box and notepad (in front of it).
 * The introduction box and the notepad wait until the room's arrival has
 * settled (`entrancePhase`), then emerge.
 *
 * Layers: backdrop z-0 → canvas z-10 → this overlay z-20 → info panel z-30.
 * The overlay is pointer-transparent, so clicks, drags and pinches always
 * reach the 3D room. While an object is open the overlay steps aside.
 */
export function BedroomEnvironment({ store, ready, departing = false, entrancePhase = null }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const focused = useInteraction(store, (s) => s.activeId !== null);
  const [fontsReady, setFontsReady] = useState(false);

  // Text enters once its fonts are in (or after a short wait, whichever is first).
  useEffect(() => {
    let alive = true;
    const loading = Promise.all(FONTS.map((f) => document.fonts.load(f))).catch(() => undefined);
    const timeout = new Promise((r) => window.setTimeout(r, 1500));
    void Promise.race([loading, timeout]).then(() => alive && setFontsReady(true));
    return () => {
      alive = false;
    };
  }, []);

  useEnvironmentPointer(rootRef, ready);

  const settled = entrancePhase === "settled" || entrancePhase === "clear";

  return (
    <div
      ref={rootRef}
      className="env-root"
      data-ready={ready}
      data-text={ready && fontsReady}
      data-intro={settled && fontsReady}
      data-dim={focused || departing}
      data-departing={departing}
    >
      <EnvironmentBackdrop />
      <div className="env-overlay">
        <SectionHeading />
        <SmokyIntroBox />
        <FloatingNotepad store={store} />
      </div>
    </div>
  );
}
