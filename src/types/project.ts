/**
 * One project in the Project Universe.
 *
 * Add, edit or remove projects in src/config/projects.ts only. The starfield,
 * the labels and the detail panel are all generated from that list.
 */
export interface ProjectStarSpec {
  /**
   * Where the star sits. x and y run from -1 (left / bottom) to 1 (right / top)
   * across the visible area, so the layout adapts to any screen shape.
   * depth runs from -1 (nearer, moves more with the pointer) to 1 (farther).
   */
  position: { x: number; y: number; depth?: number };
  /**
   * Optional position for tall, narrow (portrait phone) screens, where the
   * wide arrangement would crowd the labels. Same -1..1 space.
   */
  mobilePosition?: { x: number; y: number; depth?: number };
  /** Relative size. 1 is the standard star; useful range is 0.6 to 1.6. */
  size: number;
  /** 0 (faint) to 1 (brightest). */
  brightness: number;
  /** Glow colour as a hex string. Also tints the project's panel. */
  color?: string;
}

export interface Project {
  /** Unique, URL-safe. Used as the key everywhere. */
  id: string;
  title: string;
  /** Slash-separated tags, e.g. "Short Film / Science Fiction". Empty hides them. */
  category: string;
  /** One line, shown with the title. Empty hides it. */
  shortDescription: string;
  /** The full description, one paragraph per entry. */
  description: readonly string[];
  role: string;
  /** Free text, e.g. "In Development". Leave empty to hide. */
  status: string;
  star: ProjectStarSpec;
  /** Optional artwork. Without one, a neutral placeholder is drawn. */
  coverImage?: { src: string; alt: string };
  /** Optional video (a file under /public). Shown instead of the cover image. */
  video?: { src: string; poster?: string };
  /**
   * Optional external page, shown prominently near the top of the panel and
   * opened in a new tab. The link is hidden when this is absent.
   */
  link?: { href: string; label?: string };
}
