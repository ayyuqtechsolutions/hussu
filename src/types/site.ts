export interface SiteConfig {
  /** Used for <title> and social previews. */
  title: string;
  description: string;
  /** Leave a field empty to hide it everywhere it is used. */
  identity: {
    name: string;
    role: string;
  };
  entrance: {
    /** The greeting, split so each part can be styled and coloured on its own. */
    headline: {
      greeting: string;
      connector: string;
      first: string;
      last: string;
    };
    support: string;
    /** Tiny line near the bottom; leave empty to hide. */
    caption: string;
    /** Personal photo, top right. Leave `src` empty to hide it. */
    portrait: {
      src: string;
      alt: string;
      /**
       * The same photo with its background made transparent (only the
       * subject's pixels, unchanged). It is layered in front of the frame so
       * the subject stands out of it in 3D. Leave empty for a flat photo.
       */
      cutout: string;
    };
  };
}
