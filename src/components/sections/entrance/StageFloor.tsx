/**
 * The lit floor the mascot will stand on: a ring with a lime-to-blue rim, a
 * pool of light inside it, a faint blue bounce-light beneath and a soft cone
 * of light above. Nothing here covers the mascot area. Purely decorative.
 * The ring's centre sits at half of `--stage-floor` from the stage bottom.
 */
export function StageFloor() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {/* Soft cone of light: narrow at the top, landing on the ring below */}
      <div
        data-intro="light"
        className="absolute inset-x-0 top-0 bottom-[calc(var(--stage-floor)/2)] will-change-[opacity]"
      >
        <svg
          viewBox="0 0 400 740"
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="stage-cone" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e8e8ff" stopOpacity="0" />
              <stop offset="35%" stopColor="#e8e8ff" stopOpacity="0.05" />
              <stop offset="82%" stopColor="#e8e8ff" stopOpacity="0.115" />
              <stop offset="100%" stopColor="#e8e8ff" stopOpacity="0.05" />
            </linearGradient>
            <filter
              id="stage-cone-soft"
              filterUnits="userSpaceOnUse"
              x="-80"
              y="-80"
              width="560"
              height="900"
            >
              <feGaussianBlur stdDeviation="20" />
            </filter>
          </defs>
          <polygon
            points="150,0 250,0 384,740 16,740"
            fill="url(#stage-cone)"
            filter="url(#stage-cone-soft)"
          />
        </svg>
      </div>

      {/* Ring + pool */}
      <div
        data-exit="floor"
        className="absolute inset-x-0 bottom-0 h-[var(--stage-floor)]"
      >
        <svg
          viewBox="0 0 600 120"
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="stage-rim" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#c7ff52" />
              <stop offset="55%" stopColor="#f5ebdd" />
              <stop offset="100%" stopColor="#777cff" />
            </linearGradient>
            <radialGradient id="stage-glow">
              <stop offset="0%" stopColor="#777cff" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#777cff" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="stage-pool">
              <stop offset="0%" stopColor="#e9e5dc" stopOpacity="0.26" />
              <stop offset="60%" stopColor="#e9e5dc" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#e8e8ff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse
            data-intro="light"
            cx="300"
            cy="74"
            rx="330"
            ry="58"
            fill="url(#stage-glow)"
          />
          <ellipse
            data-intro="light"
            cx="300"
            cy="60"
            rx="298"
            ry="58"
            fill="url(#stage-pool)"
          />
          <ellipse
            className="ring-path"
            pathLength={1}
            cx="300"
            cy="60"
            rx="298"
            ry="58"
            fill="none"
            stroke="url(#stage-rim)"
            strokeOpacity="0.85"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    </div>
  );
}
