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

  const read = () => {
    if (!scroller) return;
    raw = scroller.scrollTop / Math.max(scroller.clientHeight, 1);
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
        el.scrollTop = raw * height;
      });
      observer.observe(el);
      read();
      return () => {
        el.removeEventListener("scroll", read);
        observer.disconnect();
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
