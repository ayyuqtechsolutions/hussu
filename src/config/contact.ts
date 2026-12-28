/**
 * THE CONTACT BOOK. Every word and link written on its pages lives here.
 *
 * `text` is what is handwritten in the book; `href` is where it leads.
 * An empty `href` keeps the line in the book as plain writing (not a link),
 * so a missing address never becomes a wrong one.
 */
export interface ContactLine {
  id: string;
  text: string;
  href: string;
  /** Opens in a new tab (external profiles). */
  external?: boolean;
}
export interface ContactItem {
  label: string;
  lines: readonly ContactLine[];
}

/**
 * TODO (Hussain): paste your full LinkedIn profile address between the quotes,
 * e.g. the one your browser shows on your own profile page. Until then the
 * LinkedIn line is shown in the book but is not clickable.
 */
const LINKEDIN_PROFILE_URL = "";

export const CONTACT_ITEMS: readonly ContactItem[] = [
  { label: "Name", lines: [{ id: "name", text: "Hussain Tinwala", href: "" }] },
  {
    label: "Email",
    lines: [
      { id: "email-personal", text: "tinwala075@gmail.com", href: "mailto:tinwala075@gmail.com" },
      {
        id: "email-ayyuq",
        text: "ayyuqtechsolutions@gmail.com",
        href: "mailto:ayyuqtechsolutions@gmail.com",
      },
    ],
  },
  { label: "Contact", lines: [{ id: "phone", text: "+919867069971", href: "tel:+919867069971" }] },
  {
    label: "Instagram",
    lines: [
      {
        id: "instagram",
        text: "ayyuqtechsolutions",
        href: "https://www.instagram.com/ayyuqtechsolutions/",
        external: true,
      },
    ],
  },
  {
    label: "LinkedIn",
    lines: [{ id: "linkedin", text: "Hussain Tinwala", href: LINKEDIN_PROFILE_URL, external: true }],
  },
];

/** On wide screens the first items go on the left page, the rest on the right. */
export const CONTACT_ITEMS_ON_LEFT = 2;

export const CONTACT_COPY = {
  cue: "Scroll down to contact section",
  heading: "Contact me",
  regionLabel: "Contact",
} as const;

/** Scroll choreography, as shares (0..1) of the distance set in config/journey.ts. */
export const CONTACT_SCROLL = {
  /** A: the stars rise and leave. */
  clear: [0, 0.3],
  /** B: the book floats in from the right. */
  enter: [0.18, 0.46],
  /** C: the cover opens, then the pages turn one after another. */
  cover: [0.45, 0.64],
  pages: [0.56, 0.91],
  /** D: the book comes closer and rests; the writing can be used. */
  settle: [0.82, 0.97],
  /** The heading above the book. */
  heading: [0.8, 0.95],
  /** Past this, the universe's own titles and rocket step aside. */
  leaveUniverse: 0.03,
  /** Past this, the links in the book are live. */
  linksLive: 0.95,
} as const;

/** The book's proportions (its own units) and page count. */
export const CONTACT_BOOK = {
  pageWidth: 3,
  pageHeight: 4.2,
  /** Thickness of all the pages together. */
  thickness: 0.46,
  coverThickness: 0.075,
  /** How far the cover sticks out past the pages. */
  overhang: 0.11,
  /** Pages that turn one by one. */
  turningLeaves: 11,
  /** Distance in front of the camera. */
  distance: 20,
} as const;
