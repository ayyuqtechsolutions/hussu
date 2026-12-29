import gsap from "gsap";
import { DEPART_SECONDS, JOURNEY as J } from "@/config/journey";
import { prefersReducedMotion } from "@/lib/motion";

export interface JourneyState {
  /** Smoothed scroll position, in screens. */
  page: number;
  /** 0..1 landing page exit. */
  exit: number;
  /** Seconds into the original room-to-universe transition. */
  departTime: number;
  /** 0..1 universe to contact book. */
  contact: number;
}

/**
 * The one place that listens to scrolling. It turns the scroller's position
 * into the progress of every transition, eased so a notchy mouse wheel still
 * moves like a camera, and tells the sections when it changes. It lives
 * outside React so the page and both 3D canvases can share it, and it sleeps
 * whenever nothing moves.
 *
 * The picture never runs ahead of loading: until the room (or the universe)
 * is ready, progress waits at its door while the scroll itself stays free.
 */
export function createJourney() {
  const state: JourneyState = { page: 0, exit: 0, departTime: 0, contact: 0 };
  const listeners = new Set<() => void>();
  const ready = { room: false, universe: false };
  let scroller: HTMLElement | null = null;
  let raw = 0;
  let ticking = false;
  let watch: { from: number; run: () => void } | null = null;

  const share = (v: number, [a, b]: readonly [number, number] | readonly number[]) =>
    Math.min(1, Math.max(0, (v - a) / (b - a)));
  const goal = () =>
    Math.min(raw, !ready.room ? J.exit[1] : !ready.universe ? J.depart[0] : Infinity);

  const apply = (page: number) => {
    state.page = page;
    state.exit = share(page, J.exit);
    state.departTime = share(page, J.depart) * DEPART_SECONDS.total;
    state.contact = share(page, J.contact);
    listeners.forEach((l) => l());
  };

  const tick = (_time: number, deltaMs: number) => {
    const to = goal();
    const gap = to - state.page;
    if (Math.abs(gap) < 0.0006 || prefersReducedMotion()) {
      gsap.ticker.remove(tick);
      ticking = false;
      if (gap !== 0) apply(to);
      return;
    }
    apply(to - gap * Math.exp((-J.smoothing * Math.min(deltaMs, 100)) / 1000));
  };
  const wake = () => {
    if (ticking || state.page === goal()) return;
    ticking = true;
    gsap.ticker.add(tick);
  };

  // ---------- Finishing a transition that was left almost done ----------
  const S = J.settle;
  let direction = 0;
  let touching = false;
  let still = 0;
  let glide: gsap.core.Tween | null = null;

  const stopGlide = () => {
    glide?.kill();
    glide = null;
  };
  /** The place to glide on to from here, or null to stay. */
  const destination = () => {
    for (const part of ["exit", "depart", "contact"] as const) {
      const [from, to] = J[part];
      if (raw <= from || raw >= to) continue;
      const done = share(raw, J[part]);
      if (direction > 0 && done >= S.onwards[part]) return S.ends[part][1];
      if (direction < 0 && done <= S.backwards[part]) return S.ends[part][0];
    }
    return null;
  };
  const settle = () => {
    const el = scroller;
    const to = destination();
    if (!el || to === null || touching || glide) return;
    if (prefersReducedMotion()) {
      el.scrollTop = to * el.clientHeight;
      return;
    }
    const at = { page: raw };
    glide = gsap.to(at, {
      page: to,
      duration: Math.min(S.seconds[1], Math.max(S.seconds[0], Math.abs(to - raw) * S.pace)),
      ease: "sine.inOut",
      onUpdate: () => {
        el.scrollTop = at.page * el.clientHeight;
      },
      onComplete: () => {
        glide = null;
      },
    });
  };
  const settleSoon = () => {
    window.clearTimeout(still);
    still = window.setTimeout(settle, S.wait);
  };
  /** The visitor always wins: any new input takes over from a glide. */
  const onInput = (e: Event) => {
    if (e.type === "wheel" && (e as WheelEvent).ctrlKey) return; // zooming the room
    if (e.type === "touchstart") touching = true;
    if (e.type === "touchend" || e.type === "touchcancel") touching = (e as TouchEvent).touches.length > 0;
    stopGlide();
    settleSoon();
  };
  const INPUTS = ["wheel", "touchstart", "touchend", "touchcancel", "keydown"] as const;

  const read = () => {
    if (!scroller) return;
    const before = raw;
    raw = scroller.scrollTop / Math.max(scroller.clientHeight, 1);
    if (!glide) {
      if (raw !== before) direction = Math.sign(raw - before);
      settleSoon();
    }
    if (watch && Math.abs(raw - watch.from) > J.closePanelAfter) {
      const { run } = watch;
      watch = null;
      run();
    }
    wake();
  };

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Connects the scrolling element. */
    attach(el: HTMLElement) {
      scroller = el;
      el.addEventListener("scroll", read, { passive: true });
      // A resize or rotation keeps the visitor at the same point of the journey.
      let height = el.clientHeight;
      const observer = new ResizeObserver(() => {
        if (el.clientHeight === height) return;
        height = el.clientHeight;
        stopGlide();
        el.scrollTop = raw * height;
      });
      observer.observe(el);
      // Capture: the 3D room keeps some of these from travelling further.
      INPUTS.forEach((type) => window.addEventListener(type, onInput, { passive: true, capture: true }));
      read();
      return () => {
        el.removeEventListener("scroll", read);
        observer.disconnect();
        INPUTS.forEach((type) => window.removeEventListener(type, onInput, { capture: true }));
        window.clearTimeout(still);
        stopGlide();
        touching = false;
        gsap.ticker.remove(tick);
        ticking = false;
        scroller = null;
      };
    },
    /** A section has loaded; progress may pass its door. */
    setReady(what: keyof typeof ready) {
      ready[what] = true;
      wake();
    },
    /** Puts the page somewhere without a visible jump (the picture eases there). */
    moveTo(page: number) {
      stopGlide();
      if (scroller) scroller.scrollTop = page * scroller.clientHeight;
    },
    /** Runs once when the visitor scrolls on from here. Returns a cancel. */
    whenScrolledOn(run: () => void) {
      const mine = {
        from: scroller ? scroller.scrollTop / Math.max(scroller.clientHeight, 1) : raw,
        run,
      };
      watch = mine;
      return () => {
        if (watch === mine) watch = null;
      };
    },
  };
}

export type Journey = ReturnType<typeof createJourney>;
