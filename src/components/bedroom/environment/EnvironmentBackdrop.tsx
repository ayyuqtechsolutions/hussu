/**
 * Colour fields behind the 3D room: big flat shapes in red, yellow, lime and
 * green on cream, with a few small ink details. Pure CSS and SVG, no filters;
 * every layer moves with transforms only (slow drift + pointer parallax).
 * Sits behind the canvas, so the room's own transparent background shows it.
 */
export function EnvironmentBackdrop() {
  return (
    <div aria-hidden className="env-backdrop">
      <div className="env-layer env-layer--sun" style={{ "--depth": 0.35 } as React.CSSProperties}>
        <div className="env-shape env-shape--red-deep drift-a" />
        <div className="env-shape env-shape--red drift-b" />
      </div>
      <div className="env-layer" style={{ "--depth": 0.2 } as React.CSSProperties}>
        <div className="env-shape env-shape--halo drift-c" />
      </div>
      <div className="env-layer" style={{ "--depth": 0.7 } as React.CSSProperties}>
        <div className="env-shape env-shape--yellow drift-c" />
      </div>
      <div className="env-layer" style={{ "--depth": 0.85 } as React.CSSProperties}>
        <div className="env-shape env-shape--lime drift-a" />
      </div>
      <div className="env-layer" style={{ "--depth": 1.1 } as React.CSSProperties}>
        <div className="env-shape env-shape--green drift-b" />
      </div>

      {/* Concentric arcs, top right and bottom left */}
      <div className="env-layer env-arcs env-arcs--tr" style={{ "--depth": 0.5 } as React.CSSProperties}>
        <svg viewBox="0 0 200 200" className="drift-b">
          <circle cx="200" cy="0" r="188" fill="#e5332a" />
          <circle cx="200" cy="0" r="146" fill="#ffc533" />
          <circle cx="200" cy="0" r="104" fill="#a8d93a" />
          <circle cx="200" cy="0" r="62" fill="#17130f" />
        </svg>
      </div>
      <div className="env-layer env-arcs env-arcs--bl" style={{ "--depth": 0.9 } as React.CSSProperties}>
        <svg viewBox="0 0 200 200" className="drift-a">
          <circle cx="0" cy="200" r="188" fill="#a8d93a" />
          <circle cx="0" cy="200" r="146" fill="#2e9a57" />
          <circle cx="0" cy="200" r="104" fill="#ffc533" />
          <circle cx="0" cy="200" r="62" fill="#e5332a" />
        </svg>
      </div>

      {/* Small details */}
      <div className="env-layer" style={{ "--depth": 1.4 } as React.CSSProperties}>
        <div className="env-dots" />
        <svg className="env-bit env-bit--cross spin-slow" viewBox="0 0 24 24">
          <path d="M12 2v20M2 12h20" stroke="#17130f" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
        <svg className="env-bit env-bit--squiggle drift-c" viewBox="0 0 120 24">
          <path
            d="M4 14c10-14 16 12 26-2s16 12 26-2 16 12 26-2 16 12 28-2"
            fill="none" stroke="#e5332a" strokeWidth="4" strokeLinecap="round"
          />
        </svg>
        <span className="env-bit env-bit--ink-dot drift-b" />
        <span className="env-bit env-bit--yellow-dot drift-a" />
        <svg className="env-bit env-bit--star spin-slow" viewBox="0 0 40 40">
          <path d="M20 0c2 12 8 18 20 20-12 2-18 8-20 20-2-12-8-18-20-20 12-2 18-8 20-20z" fill="#17130f" />
        </svg>
      </div>

      <div className="env-grain" />
    </div>
  );
}
