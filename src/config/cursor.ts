/**
 * The site-wide cursor: one tiny green-to-red dot, a flowing trail of the same
 * colours, and a larger ring that opens over anything interactive.
 * Visual sizes live in src/styles/cursor.css; behaviour and colours live here.
 */
export const CURSOR = {
  /** The two colours every part of the cursor is made from. */
  green: "#22e58f",
  red: "#ff3b5c",

  trail: {
    /** Links in the chain that follows the pointer. More = longer and smoother. */
    links: 34,
    /** How strongly each link chases the one before it, per 60 fps frame (0..1). */
    follow: 0.36,
    /** Width of the trail right behind the dot, in CSS pixels. */
    headWidth: 3.4,
    tailWidth: 0.35,
    /** Opacity right behind the dot. */
    headAlpha: 0.95,
    /** Soft outer glow: width multiplier and opacity. */
    glowWidth: 3.4,
    glowAlpha: 0.13,
    /**
     * Pointer speed (px/s) at which the trail reaches full strength. Slow
     * movement draws a fainter, thinner streak, so it never clutters reading.
     */
    fullSpeed: 1100,
    minStrength: 0.3,
  },

  /** How quickly the hover ring catches up with the pointer (0..1 per frame). */
  ringFollow: 0.32,
} as const;

/**
 * Anything matching this opens the hover ring. The 3D scenes set
 * `data-cursor="interactive"` on their canvas while a clickable object or a
 * project star is under the pointer, so 3D objects are covered too.
 */
export const CURSOR_INTERACTIVE =
  'a[href], button:not(:disabled), [role="button"], summary, label[for], select, [data-cursor="interactive"]';

/** Where the native caret is shown instead (text editing). */
export const CURSOR_TEXT_FIELD =
  'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]';
