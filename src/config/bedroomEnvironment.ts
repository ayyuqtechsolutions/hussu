import type { BedroomEnvironmentContent } from "@/types/environment";

/**
 * Every word shown around the bedroom (the heading, the smoky introduction
 * box and the notepad) lives here, so it can be edited in one place.
 *
 * The notepad's numbered list is not here on purpose: it is generated from
 * the four interactive objects in bedroomObjects.ts (their `guideLabel`), so
 * it can never disagree with what is actually clickable in the room.
 *
 * Temporary text: replace it freely.
 */
export const bedroomEnvironment: BedroomEnvironmentContent = {
  heading: {
    lead: "MY",
    main: "WORLD",
    subtitle: "A LITTLE SPACE THAT TELLS MY STORY.",
  },
  // The introduction box that emerges from the smoke after the room arrives.
  intro: {
    heading: "HEY, I'M HUSSAIN!",
    paragraph:
      "Hi, I'm Hussain Tinwala. I'm a student, an aspiring software developer and a storyteller who loves exploring creative ideas. I enjoy building things, experimenting with technology and bringing stories to life through filmmaking. Welcome to my little world.",
    caption: "THE PERSON BEHIND THE PIXELS.",
  },
  notepad: {
    heading: "TO KNOW ME, CLICK ON THE OBJECTS IN MY ROOM.",
    headingEmphasis: "CLICK",
    subheading: "THE LITTLE THINGS TELL THE BIGGEST STORIES.",
    footer: "GO AHEAD. EXPLORE.",
  },
};
