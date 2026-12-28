"use client";

import { BEDROOM_OBJECT_IDS, BEDROOM_OBJECTS } from "@/config/bedroomObjects";
import type { InteractionStore } from "@/lib/bedroom/interactionStore";

/**
 * Keyboard and screen-reader route to the four areas (the 3D room itself can
 * only be clicked). Invisible until it receives focus.
 */
export function BedroomObjectNav({ store }: { store: InteractionStore }) {
  return (
    <nav
      aria-label="Explore the room"
      className="absolute top-4 left-4 z-30 flex gap-5 font-sans text-sm tracking-[0.06em] text-ink [&:not(:focus-within)]:sr-only"
    >
      {BEDROOM_OBJECT_IDS.map((id) => (
        <button
          key={id}
          type="button"
          onClick={() => store.select(id)}
          className="min-h-11 rounded-sm px-1 outline-none hover:text-dim focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-dim"
        >
          {BEDROOM_OBJECTS[id].panel.heading}
        </button>
      ))}
    </nav>
  );
}
