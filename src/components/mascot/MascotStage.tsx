/**
 * Marks where the mascot stands on the landing page: his feet go in the middle
 * of the floor ring, which is half of `--stage-floor` below this box. He is
 * drawn by MascotLayer, which reads this box's position; nothing goes in here.
 */
export function MascotStage() {
  return (
    <div
      data-mascot-stage
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 bottom-[var(--stage-floor)]"
    />
  );
}
