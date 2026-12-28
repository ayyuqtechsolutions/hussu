"use client";

import { useEffect, type RefObject } from "react";

/**
 * Decides which gestures over the 3D room belong to the page and which to the
 * room, before OrbitControls sees them:
 *
 *   wheel / two-finger trackpad swipe    page scrolls (never zooms)
 *   trackpad pinch, Ctrl + wheel         room zooms (never the browser page)
 *   dragging with the wheel pressed      room zooms (no browser auto-scroll)
 *   one finger up / down                 page scrolls  (CSS touch-action)
 *   one finger sideways                  room turns
 *   two fingers                          room zooms and turns, page stays put
 */
export function useRoomGestures(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) e.preventDefault();
      else e.stopPropagation(); // hidden from the room; the page still scrolls
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1 && e.cancelable) e.preventDefault();
    };
    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 1) e.preventDefault();
    };
    el.addEventListener("wheel", onWheel, { capture: true, passive: false });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("mousedown", onMouseDown);
    return () => {
      el.removeEventListener("wheel", onWheel, { capture: true });
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("mousedown", onMouseDown);
    };
  }, [ref]);
}
