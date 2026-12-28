import type { EntrancePhase } from "@/types/entrance";

/**
 * Screen-space light for the arrival, layered between the 3D room (z10) and
 * the heading / notepad overlay (z20): the edges dim while energy gathers,
 * then a warm flash and two shockwave rings burst from the room's centre at
 * the blast. CSS only (transform / opacity), driven by `data-phase`.
 * Removed by the scene once the sequence is over.
 */
export function BedroomEntryOverlay({ phase }: { phase: EntrancePhase | null }) {
  if (phase === "clear") return null;
  return (
    <div aria-hidden className="entry-fx" data-phase={phase ?? "waiting"}>
      <i className="entry-fx__vignette" />
      <i className="entry-fx__flash" />
      <i className="entry-fx__wave" />
      <i className="entry-fx__wave entry-fx__wave--late" />
    </div>
  );
}
