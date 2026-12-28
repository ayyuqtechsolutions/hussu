import { CONTACT_BOOK as B } from "@/config/contact";

/** The cover's height and the open book's width, in the book's own units. */
export const COVER_H = B.pageHeight + B.overhang * 2;
export const SPREAD_W = (B.pageWidth + B.overhang) * 2 + B.thickness;

/** Phones look at one page; everything else sees the whole spread. */
export const showsSinglePage = (w: number, h: number) =>
  w / Math.max(h, 1) < 0.62 || (w < h && w < 600);

/**
 * How large the book is on a screen of this shape, `halfW` x `halfH` being
 * half the visible area at the book's distance: `far` while it opens, `near`
 * once it rests; `shiftY` moves it off centre.
 */
export function frameBook(halfW: number, halfH: number, w: number, h: number) {
  let near: number;
  let far: number;
  let shiftY = -0.035 * halfH;
  if (showsSinglePage(w, h)) {
    near = Math.min((2 * halfW * 0.93) / B.pageWidth, (2 * halfH * 0.7) / COVER_H);
    far = (2 * halfW * 0.88) / SPREAD_W;
    shiftY = 0.02 * halfH;
  } else {
    near = Math.min((2 * halfH * (w < h ? 0.6 : 0.79)) / COVER_H, (2 * halfW * 0.92) / SPREAD_W);
    far = near * 0.66;
    if (w < h) shiftY = 0;
    if (h < 520) {
      near = Math.min((2 * halfH * 0.86) / COVER_H, near * 1.15);
      shiftY = 0;
    }
  }
  return { near, far, shiftY };
}

/** Where the resting book is on screen, in pixels. */
export function restingBook(w: number, h: number) {
  const { near, shiftY } = frameBook(w / 2, h / 2, w, h);
  const width = (showsSinglePage(w, h) ? B.pageWidth : SPREAD_W) * near;
  const height = COVER_H * near;
  const centre = h / 2 - shiftY;
  return { left: (w - width) / 2, top: centre - height / 2, bottom: centre + height / 2 };
}
