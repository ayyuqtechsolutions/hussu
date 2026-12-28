/**
 * Where the visitor's attention is, in window pixels, or null for "nowhere in
 * particular". A mouse is followed all the time; on touch screens he looks at
 * a tap for a moment and then relaxes.
 */
export function createGazePointer() {
  const AFTER_TOUCH = 2600;
  const at = { x: 0, y: 0 };
  let until = 0;

  const move = (e: PointerEvent) => {
    at.x = e.clientX;
    at.y = e.clientY;
    until = e.pointerType === "mouse" ? Infinity : performance.now() + AFTER_TOUCH;
  };
  const leave = () => {
    until = 0;
  };
  const options = { passive: true, capture: true } as const;
  window.addEventListener("pointermove", move, options);
  window.addEventListener("pointerdown", move, options);
  document.documentElement.addEventListener("mouseleave", leave);
  window.addEventListener("blur", leave);

  return {
    read: () => (performance.now() < until ? at : null),
    dispose() {
      window.removeEventListener("pointermove", move, options);
      window.removeEventListener("pointerdown", move, options);
      document.documentElement.removeEventListener("mouseleave", leave);
      window.removeEventListener("blur", leave);
    },
  };
}
export type GazePointer = ReturnType<typeof createGazePointer>;
