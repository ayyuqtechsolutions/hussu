import gsap from "gsap";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * Exit transition for the entrance scene: the visitor "steps through" the
 * light on the floor. Pure transform/opacity work, so it stays smooth on
 * integrated graphics.
 *
 * Returned paused: the caller sets its progress from the scroll, forwards and
 * backwards. It only knows data attributes inside `root`.
 *
 *   [data-exit="copy"]   text that leaves first
 *   [data-exit="stage"]  the stage group that is pushed toward the camera
 *   [data-exit="floor"]  the floor ring and light that expand past the screen
 *   [data-exit="backdrop"] the colour layers behind, which drift slightly toward the camera
 */
export function createEntranceExit(root: HTMLElement): gsap.core.Timeline {
  const copy = root.querySelectorAll('[data-exit="copy"]');
  const stage = root.querySelector('[data-exit="stage"]');
  const floor = root.querySelector('[data-exit="floor"]');
  const backdrop = root.querySelector('[data-exit="backdrop"]');

  if (prefersReducedMotion()) {
    return gsap
      .timeline({ paused: true })
      .to(root, { opacity: 0, duration: 0.3, ease: "none" });
  }

  const tl = gsap.timeline({ paused: true });

  tl.to(copy, { opacity: 0, y: -12, duration: 0.5, ease: "power2.in" }, 0);

  if (stage) {
    tl.to(
      stage,
      { scale: 1.14, duration: 1.5, ease: "power2.in", transformOrigin: "50% 100%" },
      0,
    );
  }

  if (floor) {
    tl.to(
      floor,
      { scale: 5, duration: 1.5, ease: "power3.in", transformOrigin: "50% 50%" },
      0,
    );
  }

  if (backdrop) {
    tl.to(backdrop, { scale: 1.08, duration: 1.5, ease: "power2.in", transformOrigin: "50% 46%" }, 0);
  }

  tl.to(root, { opacity: 0, duration: 0.55, ease: "power1.in" }, 1.05);

  return tl;
}
