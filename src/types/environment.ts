/** All text shown around the bedroom. Edit it in src/config/bedroomEnvironment.ts. */
export interface BedroomEnvironmentContent {
  heading: {
    /** First word, shown as a small sticker. */
    lead: string;
    /** Second word, shown large. */
    main: string;
    subtitle: string;
  };
  /** The smoky introduction box that emerges after the room's arrival. */
  intro: {
    heading: string;
    paragraph: string;
    caption: string;
  };
  notepad: {
    heading: string;
    /** A word inside `heading` to underline with highlighter. Leave empty for none. */
    headingEmphasis: string;
    subheading: string;
    footer: string;
  };
}
