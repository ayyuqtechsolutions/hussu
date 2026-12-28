import type { SiteConfig } from "@/types/site";

/**
 * Single source of truth for personal and copy content.
 * Everything here is neutral temporary text; replace it freely.
 * Empty strings are hidden by the components that use them.
 */
export const siteConfig: SiteConfig = {
  title: "Portfolio",
  description: "An interactive portfolio.",
  identity: {
    name: "",
    role: "",
  },
  entrance: {
    // Reads as one sentence: "Hello, I am Hussain Tinwala."
    headline: {
      greeting: "Hello,",
      connector: "I am",
      first: "Hussain",
      last: "Tinwala.",
    },
    support: "This is my portfolio website.",
    caption: "A LITTLE WORLD OF MY OWN",
    portrait: {
      src: "/images/portrait.jpg",
      alt: "Portrait of Hussain Tinwala",
      cutout: "/images/portrait-cutout.png",
    },
  },
};
