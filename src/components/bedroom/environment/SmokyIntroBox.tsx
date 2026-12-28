import type { CSSProperties } from "react";
import { bedroomEnvironment } from "@/config/bedroomEnvironment";

const WISPS = 6;
const line = (l: number) => ({ "--l": l }) as CSSProperties;

/**
 * The introduction: a dark, smoky, framed object that condenses out of the
 * smoke once the room has landed (replaces the old floating digital screen).
 *
 *  - a dark surface with two slow layers of drifting smoke inside it
 *  - a chamfered frame whose edge is lit by a slowly travelling warm light
 *  - small brass corner brackets, a warm aura behind and a soft shadow below
 *  - loose wisps of smoke around its edges: dense while it emerges, then
 *    thinning into a gentle drift
 *  - it floats, and leans towards the pointer when the pointer is near
 *    (via `data-tilt`, see useEnvironmentPointer)
 *
 * Words come from config/bedroomEnvironment.ts (`intro`). The text is
 * ordinary HTML; every decorative layer is aria-hidden and, like the whole
 * overlay, never takes pointer events, so the room behind stays draggable.
 * Styles: styles/intro-box.css.
 */
export function SmokyIntroBox() {
  const { heading, paragraph, caption } = bedroomEnvironment.intro;

  return (
    <section aria-label="About me" className="smk" data-tilt>
      <div className="smk__enter">
        <div className="smk__float">
          <div aria-hidden className="smk__haze">
            {Array.from({ length: WISPS }, (_, i) => (
              <i key={i} className={`smk__wisp smk__wisp--${i + 1}`} />
            ))}
          </div>
          <i aria-hidden className="smk__aura" />

          <div className="smk__body">
            <div className="smk__frame">
              <div className="smk__surface">
                <i aria-hidden className="smk__smoke smk__smoke--a" />
                <i aria-hidden className="smk__smoke smk__smoke--b" />
                <i aria-hidden className="smk__glint" />
                <div className="smk__content">
                  <h2 className="smk__heading smk-line" style={line(0)}>
                    {heading}
                  </h2>
                  <p className="smk__text smk-line" style={line(1)}>
                    {paragraph}
                  </p>
                  <p className="smk__caption smk-line" style={line(2)}>
                    {caption}
                  </p>
                </div>
              </div>
            </div>
            <i aria-hidden className="smk__corner smk__corner--tl" />
            <i aria-hidden className="smk__corner smk__corner--tr" />
            <i aria-hidden className="smk__corner smk__corner--bl" />
            <i aria-hidden className="smk__corner smk__corner--br" />
          </div>

          <i aria-hidden className="smk__shadow" />
        </div>
      </div>
    </section>
  );
}
