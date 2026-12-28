import gsap from "gsap";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * Opening sequence (~2.8s): the colour fields and the floor ring come up, the
 * headline lines rise out of their masks one after another, then the photo,
 * the support line and the entry control arrive. Everything starts hidden in CSS (see `[data-intro]` in globals.css)
 * so there is no flash before hydration.
 */
export function playEntranceIntro(root: HTMLElement): gsap.core.Timeline {
  const q = (name: string) => root.querySelectorAll(`[data-intro="${name}"]`);
  const ring = root.querySelectorAll(".ring-path");

  const all = root.querySelectorAll("[data-intro]");

  if (prefersReducedMotion()) {
    gsap.set(all, { opacity: 1 });
    gsap.set(ring, { strokeDashoffset: 0 });
    return gsap.timeline();
  }

  const tl = gsap.timeline({ defaults: { ease: "power2.out" } });

  tl.fromTo(q("field"), { opacity: 0 }, { opacity: 1, duration: 1.8, ease: "power1.out" }, 0)
    .fromTo(
      ring,
      { strokeDashoffset: 1 },
      { strokeDashoffset: 0, duration: 1.3, ease: "power2.inOut" },
      0,
    )
    .fromTo(q("light"), { opacity: 0 }, { opacity: 1, duration: 1.6 }, 0.35)
    .fromTo(
      q("rise"),
      { opacity: 1, yPercent: 110 },
      { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.09 },
      0.8,
    )
    .fromTo(
      q("photo"),
      { opacity: 0, scale: 0.88, rotate: -5 },
      { opacity: 1, scale: 1, rotate: 0, duration: 1.2, ease: "expo.out" },
      1.3,
    )
    .fromTo(
      q("fade"),
      { opacity: 0, y: 8 },
      { opacity: 1, y: 0, duration: 0.9, stagger: 0.15 },
      1.2,
    );

  return tl;
}
