/**
 * Temporary artwork for a project that has no cover image yet: a clock ring, an
 * endless loop and two hands turning against each other. Drawn from scratch
 * (it copies no film or series) and tinted by the project's accent colour.
 * Supplying `coverImage` or `video` in src/config/projects.ts replaces it.
 */
const TICKS = Array.from({ length: 60 }, (_, i) => {
  const angle = (i / 60) * Math.PI * 2;
  const long = i % 5 === 0;
  const r1 = 132;
  const r2 = long ? 120 : 126;
  return {
    x1: 150 + Math.sin(angle) * r1,
    y1: 150 - Math.cos(angle) * r1,
    x2: 150 + Math.sin(angle) * r2,
    y2: 150 - Math.cos(angle) * r2,
    long,
  };
});

export function ProjectArt() {
  return (
    <svg aria-hidden viewBox="0 0 300 300" className="uni-art">
      <defs>
        <radialGradient id="uni-art-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.28" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="150" cy="150" r="146" fill="url(#uni-art-glow)" />
      <g className="uni-art__ring">
        {TICKS.map((t, i) => (
          <line
            key={i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke="var(--accent)"
            strokeOpacity={t.long ? 0.85 : 0.35}
            strokeWidth={t.long ? 1.6 : 1}
          />
        ))}
      </g>
      <circle cx="150" cy="150" r="112" fill="none" stroke="var(--accent)" strokeOpacity="0.18" />
      {/* The closed loop: it ends where it begins. */}
      <path
        d="M150 150C150 104 232 104 232 150S150 196 150 150 68 104 68 150 150 196 150 150Z"
        fill="none"
        stroke="var(--accent)"
        strokeOpacity="0.3"
        strokeWidth="1.2"
      />
      <path
        className="uni-art__loop"
        pathLength={1000}
        d="M150 150C150 104 232 104 232 150S150 196 150 150 68 104 68 150 150 196 150 150Z"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <line className="uni-art__hand uni-art__hand--slow" x1="150" y1="150" x2="150" y2="62" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />
      <line className="uni-art__hand uni-art__hand--fast" x1="150" y1="150" x2="150" y2="40" stroke="var(--accent)" strokeOpacity="0.6" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="150" cy="150" r="3.4" fill="var(--accent)" />
    </svg>
  );
}
