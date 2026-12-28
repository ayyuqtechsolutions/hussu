import type { Project } from "@/types/project";

/**
 * THE PROJECT LIST. This is the only place projects are defined.
 *
 * The order of this list is the order of the projects (Project 01, 02, ...).
 *
 * To add a project: copy a block below, give it a new unique `id`, and pick a
 * free spot for its star (`star.position`, each of x and y between -1 and 1).
 * To remove one: delete its block. Nothing else needs to change.
 *
 * Only put in what is true. Optional fields (coverImage, video, link) can simply
 * be left out; the panel hides whatever is missing.
 */
export const projects: readonly Project[] = [
  {
    id: "ayyuq-tech-solutions",
    title: "AYYUQ TECH SOLUTIONS",
    category: "Developed",
    shortDescription: "",
    description: [
      "Tech agency.",
      "Software solutions.",
      "Founder of Ayyuq Tech Solutions.",
      "Founder: Hussain Tinwala.",
    ],
    role: "",
    status: "",
    star: {
      position: { x: -0.78, y: 0.44, depth: 0.3 },
      mobilePosition: { x: -0.34, y: 0.84, depth: 0.3 },
      size: 1.2,
      brightness: 1,
      color: "#7fd4ff",
    },
    link: { href: "https://www.ayyuq.in/" },
  },
  {
    id: "taj-photography",
    title: "TAJ PHOTOGRAPHY",
    category: "",
    shortDescription: "",
    description: [
      "An interactive digital portfolio and creative den crafted for an editorial photographer. Designed around a tactile 35mm camera interface, featuring curated galleries, client story showcases, and seamless booking inquiries.",
    ],
    role: "",
    status: "",
    star: {
      position: { x: -0.32, y: 0.72, depth: 0.7 },
      mobilePosition: { x: 0.36, y: 0.66, depth: 0.7 },
      size: 1.2,
      brightness: 1,
      color: "#ffb38a",
    },
    link: { href: "https://taj.ayyuq.in/" },
  },
  {
    id: "apexmanager",
    title: "APEXMANAGER",
    category: "",
    shortDescription: "",
    description: [
      "A comprehensive business management system developed for businesses to manage income, track expenses, generate client quotations, and automate queries with an integrated virtual AI chatbot.",
      "(Demo version — full system available for purchase).",
    ],
    role: "",
    status: "",
    star: {
      position: { x: 0.14, y: 0.4, depth: -0.3 },
      mobilePosition: { x: -0.38, y: 0.42, depth: -0.3 },
      size: 1.2,
      brightness: 1,
      color: "#9fa8ff",
    },
    link: { href: "https://apexmanager.ayyuq.in/" },
  },
  {
    id: "treasury-manager",
    title: "TREASURY MANAGER",
    category: "",
    shortDescription: "",
    description: [
      "A dedicated treasury management system developed for treasurers at Dotcom Club, Jai Hind College, to track event budgets, manage expense approvals, generate invoices, and audit transactions.",
    ],
    role: "",
    status: "",
    star: {
      position: { x: 0.66, y: 0.66, depth: 0.5 },
      mobilePosition: { x: 0.34, y: 0.2, depth: 0.5 },
      size: 1.2,
      brightness: 1,
      color: "#8ef0c0",
    },
    link: { href: "https://treasurymanager.ayyuq.in/" },
  },
  {
    id: "mikyajhub",
    title: "MIKYAJHUB",
    category: "Cosmetic Website",
    shortDescription: "",
    description: [
      "A modern cosmetic and beauty e-commerce website crafted for a leading Kuwait-based cosmetic brand, featuring sleek product catalogs, localized currencies, and high-conversion mobile checkout.",
    ],
    role: "",
    status: "",
    star: {
      position: { x: -0.52, y: -0.16, depth: -0.4 },
      mobilePosition: { x: -0.4, y: -0.04, depth: -0.4 },
      size: 1.2,
      brightness: 1,
      color: "#ff9ccf",
    },
    link: { href: "https://mikyajhub.com/" },
  },
  {
    id: "phoenix-global-medical",
    title: "PHOENIX GLOBAL MEDICAL",
    category: "Medical Hospital",
    shortDescription: "",
    description: [
      "A premier digital portal built for a highly reputable Mumbai-based hospital, providing doctor appointment scheduling, department navigation, and smooth interactive patient onboarding.",
    ],
    role: "",
    status: "",
    star: {
      position: { x: 0.82, y: 0.08, depth: 0.2 },
      mobilePosition: { x: 0.38, y: -0.3, depth: 0.2 },
      size: 1.2,
      brightness: 1,
      color: "#ff8a6b",
    },
    link: { href: "https://phoenixglobalmedical.in/" },
  },
  {
    id: "time-happens",
    title: "TIME HAPPENS",
    category: "Short Film / Science Fiction / Time Paradox",
    shortDescription:
      "A mysterious science-fiction short film exploring time, fate, sacrifice and a closed time loop.",
    description: [
      "TIME HAPPENS is an independent short-film project built around a mysterious old telephone booth and an unusual connection between two timelines.",
      "The story follows a young man whose discovery leads him into a strange sequence of events involving the past, the future and a mysterious guardian.",
      "The project explores the idea of a closed time loop, where events from the past and future are connected in unexpected ways.",
    ],
    role: "Written by Hussain Tinwala.",
    status: "In Development",
    star: {
      position: { x: 0.3, y: -0.2, depth: 0 },
      mobilePosition: { x: -0.36, y: -0.54, depth: 0 },
      size: 1.25,
      brightness: 1,
      color: "#ffcf7a",
    },
    // coverImage: { src: "/images/time-happens.jpg", alt: "Describe the artwork" },
    // video: { src: "/video/time-happens.mp4", poster: "/images/time-happens.jpg" },
    // link: { href: "https://…", label: "Watch" },
  },
  {
    id: "level-up-game",
    title: "LEVEL UP GAME",
    category: "",
    shortDescription: "",
    description: [
      "A gamified productivity web application where users complete real-life daily tasks to gain XP, unlock character stats, and level up their personal habits.",
    ],
    role: "",
    status: "",
    star: {
      position: { x: -0.1, y: -0.64, depth: -0.2 },
      mobilePosition: { x: 0.32, y: -0.7, depth: -0.2 },
      size: 1.2,
      brightness: 1,
      color: "#c69bff",
    },
    link: { href: "https://solo-leveling.ayyuq.in/" },
  },
];
