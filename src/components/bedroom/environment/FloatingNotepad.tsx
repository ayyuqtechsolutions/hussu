"use client";

import { bedroomEnvironment } from "@/config/bedroomEnvironment";
import { BEDROOM_OBJECT_IDS, BEDROOM_OBJECTS } from "@/config/bedroomObjects";
import { useInteraction } from "@/hooks/useInteraction";
import type { InteractionStore } from "@/lib/bedroom/interactionStore";

/** Splits the heading around one emphasised word so it can be highlighted. */
function splitEmphasis(text: string, word: string): [string, string, string] {
  const at = word ? text.indexOf(word) : -1;
  return at < 0 ? [text, "", ""] : [text.slice(0, at), word, text.slice(at + word.length)];
}

/**
 * A paper notepad hovering beside the room: a guide to the clickable objects.
 *
 * The list is generated from the real interactive objects (same order, same
 * names), and lights up with a highlighter stroke when the matching object in
 * the room is hovered or open. It is not interactive itself: the room's
 * objects are the only things to click.
 */
export function FloatingNotepad({ store }: { store: InteractionStore }) {
  const { heading, headingEmphasis, subheading, footer } = bedroomEnvironment.notepad;
  const hoveredId = useInteraction(store, (s) => s.hoveredId);
  const activeId = useInteraction(store, (s) => s.activeId);
  const [before, emphasis, after] = splitEmphasis(heading, headingEmphasis);

  return (
    <aside aria-label="How to explore the room" className="env-notepad" data-tilt>
      <div className="env-notepad__enter">
        <div className="env-notepad__float">
          <div className="env-notepad__body">
            <i aria-hidden className="env-notepad__under env-notepad__under--a" />
            <i aria-hidden className="env-notepad__under env-notepad__under--b" />

            <div className="env-notepad__page">
              <i aria-hidden className="env-notepad__tape" />
              <svg aria-hidden className="env-notepad__clip" viewBox="0 0 28 70">
                <path
                  d="M9 56V14a5 5 0 0 1 10 0v42a9 9 0 0 1-18 0V18"
                  fill="none" stroke="#2a241d" strokeWidth="2.4" strokeLinecap="round"
                />
              </svg>

              <h2 className="env-notepad__heading">
                {before}
                {emphasis && <mark className="env-notepad__mark">{emphasis}</mark>}
                {after}
              </h2>
              <p className="env-notepad__sub">{subheading}</p>

              <ol className="env-notepad__list">
                {BEDROOM_OBJECT_IDS.map((id, i) => (
                  <li key={id} className="env-notepad__item" data-on={hoveredId === id || activeId === id}>
                    <span className="env-notepad__num">
                      <svg aria-hidden viewBox="0 0 40 40">
                        <path d="M21 4C32 3 38 12 36 22 34 32 23 37 13 34 4 31 2 18 8 10 12 6 17 4 23 5" />
                      </svg>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span aria-hidden className="env-notepad__dash">—</span>
                    <span className="env-notepad__label">
                      <span className="sr-only"> — </span>
                      {BEDROOM_OBJECTS[id].guideLabel}
                    </span>
                  </li>
                ))}
              </ol>

              <p className="env-notepad__footer">
                {footer}
                <svg aria-hidden viewBox="0 0 70 26">
                  <path d="M3 17C18 5 44 4 64 14" />
                  <path d="M55 6l9 8-11 6" />
                </svg>
              </p>
            </div>
          </div>
          <div aria-hidden className="env-notepad__shadow" />
        </div>
      </div>
    </aside>
  );
}
