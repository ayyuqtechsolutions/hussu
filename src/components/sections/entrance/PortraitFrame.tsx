import { siteConfig } from "@/config/site";

/**
 * The visitor's own photograph, top right, in an arch-shaped frame with a
 * lime border, an offset blue arch behind it and a couple of small accents.
 * It floats gently and tilts toward the pointer (see useEnvironmentPointer,
 * which reads `data-tilt`). The photo is shown as supplied: cropped with CSS
 * only, never altered.
 *
 * 3D pop-out: when a `cutout` is configured, the photo inside the frame
 * becomes the background plate (softened, so it reads as distance) and the
 * cutout of the subject sits in front of it in real CSS 3D, with its own
 * shadow and a thin rim of light. The subject rises past the top of the arch
 * and moves with its own parallax, so it seems to step out of the screen.
 * The cutout is the photo's own pixels with the background removed: the face
 * and body are never warped, only the whole layer is moved.
 */
export function PortraitFrame() {
  const { src, alt, cutout } = siteConfig.entrance.portrait;
  if (!src) return null;

  return (
    <figure
      className="portrait"
      data-exit="copy"
      data-intro="photo"
      data-tilt
      data-pop={cutout ? "" : undefined}
    >
      <div className="portrait__float">
        <div className="portrait__body">
          <i aria-hidden className="portrait__back" />
          <div className="portrait__frame">
            <div className="portrait__inner">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="portrait__img"
                src={src}
                alt={alt}
                width={450}
                height={581}
                decoding="async"
                fetchPriority="high"
                draggable={false}
              />
            </div>
          </div>
          {cutout && (
            <div aria-hidden className="portrait__pop">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="portrait__img portrait__cut"
                src={cutout}
                alt=""
                width={450}
                height={581}
                decoding="async"
                draggable={false}
              />
            </div>
          )}
          <i aria-hidden className="portrait__dot" />
          <svg aria-hidden className="portrait__spark" viewBox="0 0 40 40">
            <path d="M20 0c2 12 8 18 20 20-12 2-18 8-20 20-2-12-8-18-20-20 12-2 18-8 20-20z" />
          </svg>
        </div>
        <i aria-hidden className="portrait__shadow" />
      </div>
    </figure>
  );
}
