import { type MutableRefObject, type Ref } from "react";
import { invalidate } from "@react-three/fiber";
import { CONTACT_COPY, CONTACT_ITEMS } from "@/config/contact";

interface Props {
  layerRef: Ref<HTMLElement>;
  live: boolean;
  hoveredLink: MutableRefObject<string | null>;
}

/**
 * The working half of the book's writing. Everyone sees the ink on the page
 * (see ContactBook); these are the real links and text behind it, laid
 * exactly over the ink, for the pointer, the keyboard and screen readers.
 */
export function ContactLinks({ layerRef, live, hoveredLink }: Props) {
  const enter = (id: string) => () => {
    hoveredLink.current = id;
    invalidate(); // reduced motion draws on demand
  };
  const leave = (id: string) => () => {
    if (hoveredLink.current === id) hoveredLink.current = null;
    invalidate();
  };
  return (
    <section ref={layerRef} aria-label={CONTACT_COPY.regionLabel} className="uni-book-links" data-live={live}>
      <ul>
        {CONTACT_ITEMS.map((item) => (
          <li key={item.label}>
            <span className="sr-only">{item.label}: </span>
            {item.lines.map((line) =>
              line.href ? (
                <a
                  key={line.id}
                  data-link={line.id}
                  href={line.href}
                  aria-label={`${item.label}: ${line.text}${line.external ? " (opens in a new tab)" : ""}`}
                  {...(line.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  onPointerEnter={enter(line.id)}
                  onPointerLeave={leave(line.id)}
                  onFocus={enter(line.id)}
                  onBlur={leave(line.id)}
                />
              ) : (
                <span key={line.id} className="sr-only">
                  {line.text}
                </span>
              ),
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
