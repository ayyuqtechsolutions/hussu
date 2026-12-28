import { bedroomEnvironment } from "@/config/bedroomEnvironment";

/** "MY WORLD": a small red sticker and a big, soft, misregistered-print word. */
export function SectionHeading() {
  const { lead, main, subtitle } = bedroomEnvironment.heading;
  const letters = [...main];
  const oIndex = main.toUpperCase().indexOf("O");

  return (
    <header className="env-heading">
      <h1 className="env-heading__h1">
        <span className="sr-only">{`${lead} ${main}`}</span>
        <span aria-hidden className="env-heading__lead env-in" style={{ "--d": "0.1s" } as React.CSSProperties}>
          {lead}
        </span>
        <span aria-hidden className="env-heading__word">
          {letters.map((ch, i) => (
            <span
              key={i}
              className={`env-heading__letter env-in env-in--rise${i === oIndex ? " env-heading__letter--o" : ""}`}
              style={{ "--d": `${0.18 + i * 0.07}s` } as React.CSSProperties}
            >
              {ch}
            </span>
          ))}
        </span>
      </h1>
      <p className="env-heading__sub env-in" style={{ "--d": "0.75s" } as React.CSSProperties}>
        {subtitle}
      </p>
    </header>
  );
}
