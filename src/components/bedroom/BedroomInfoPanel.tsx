"use client";

import { useEffect, useRef } from "react";
import { LiveTime } from "@/components/bedroom/LiveTime";
import { BEDROOM_OBJECTS } from "@/config/bedroomObjects";
import { useInteraction } from "@/hooks/useInteraction";
import { useRetainedValue } from "@/hooks/useRetainedValue";
import type { InteractionStore } from "@/lib/bedroom/interactionStore";

/** Gap kept between the panel and the object the camera is framing, in px. */
const GAP = 24;

/**
 * Information panel for the selected object. Plain DOM beside the canvas:
 * a column on the right for large screens, a sheet along the bottom for
 * tablets and phones. It reports the space it occupies so the camera can
 * keep the object clear of it.
 */
export function BedroomInfoPanel({ store }: { store: InteractionStore }) {
  const activeId = useInteraction(store, (s) => s.activeId);
  const shownId = useRetainedValue(activeId, 800);
  const open = activeId !== null;
  const ref = useRef<HTMLElement>(null);

  // Publish the panel's footprint (and clear it when closed).
  useEffect(() => {
    const el = ref.current;
    if (!open || !el) {
      store.setPanelInset(null);
      return;
    }
    const measure = () => {
      const style = getComputedStyle(el);
      const side = window.matchMedia("(min-width: 1024px)").matches;
      store.setPanelInset(
        side
          ? { edge: "right", size: Math.round(el.offsetWidth + (parseFloat(style.right) || 0) + GAP) }
          : { edge: "bottom", size: Math.round(el.offsetHeight + GAP / 2) },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [store, open, shownId]);

  // Move keyboard focus into the panel when it opens.
  useEffect(() => {
    if (open) ref.current?.focus({ preventScroll: true });
  }, [open, activeId]);

  if (!shownId) return null;
  const { panel } = BEDROOM_OBJECTS[shownId];

  return (
    <aside
      ref={ref}
      role="dialog"
      aria-modal="false"
      aria-labelledby="bedroom-panel-title"
      tabIndex={-1}
      data-state={open ? "open" : "closed"}
      className="bedroom-panel outline-none"
    >
      <div key={shownId} className="bedroom-panel__content">
        <h2
          id="bedroom-panel-title"
          className="font-display text-[clamp(2rem,1.3rem+2.2vw,3.25rem)] leading-[1.05] font-light tracking-[-0.02em] text-ink"
        >
          {panel.heading}
        </h2>
        <span aria-hidden className="mt-5 block h-px w-12 bg-ink/60" />

        {panel.body.length > 0 && (
          <div className="mt-5 max-w-[34ch] space-y-4 font-sans text-[0.98rem] leading-relaxed text-ink/80">
            {panel.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        )}

        {panel.liveTime && <LiveTime />}

        {panel.detail && (
          <div className="mt-7 border-t border-line pt-5">
            <p className="font-sans text-[0.66rem] tracking-[0.3em] text-dim uppercase">
              {panel.detail.label}
            </p>
            <p className="mt-2 font-display text-[1.65rem] leading-tight font-light tracking-[0.03em] text-ink">
              {panel.detail.title}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => store.clear()}
          className="group mt-9 -ml-1 flex min-h-11 items-center gap-4 rounded-sm px-1 text-ink outline-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-dim"
        >
          <svg
            aria-hidden
            viewBox="0 0 10 14"
            className="h-3.5 w-2.5 opacity-60 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-x-1.5 group-hover:opacity-100 group-focus-visible:-translate-x-1.5 group-focus-visible:opacity-100"
          >
            <path
              d="M8.5 1.5 2 7l6.5 5.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="font-sans text-[0.95rem] font-semibold tracking-[0.06em]">
            Back to the room
          </span>
        </button>
      </div>
    </aside>
  );
}
