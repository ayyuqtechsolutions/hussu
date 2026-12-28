import type { CSSProperties } from "react";

const depth = (n: number) => ({ "--depth": n }) as CSSProperties;

/**
 * Colour behind the entrance: three soft light fields (blue behind the
 * stage, coral low left, lime near the photo), a small system of thin
 * orbits around the stage, and a few flat shapes. All of it sits behind the
 * mascot's area and moves with transforms and opacity only.
 * The orbit motif echoes "a little world of my own".
 */
export function EntranceBackdrop() {
  return (
    <div aria-hidden className="ent-backdrop" data-exit="backdrop">
      <div className="ent-layer" style={depth(0.3)}>
        <div className="ent-field ent-field--blue" data-intro="field" />
      </div>
      <div className="ent-layer" style={depth(0.6)}>
        <div className="ent-field ent-field--coral" data-intro="field" />
      </div>
      <div className="ent-layer" style={depth(0.5)}>
        <div className="ent-field ent-field--lime" data-intro="field" />
      </div>

      <div className="ent-layer ent-orbits" style={depth(0.45)} data-intro="field">
        <div className="ent-orbit ent-orbit--a">
          <i className="ent-planet ent-planet--lime" />
        </div>
        <div className="ent-orbit ent-orbit--b">
          <i className="ent-planet ent-planet--coral" />
          <i className="ent-planet ent-planet--cream" />
        </div>
        <div className="ent-orbit ent-orbit--c">
          <i className="ent-planet ent-planet--blue" />
        </div>
      </div>

      <div className="ent-layer" style={depth(1.1)} data-intro="field">
        <i className="ent-shape ent-shape--coral-disc ent-drift-a" />
        <i className="ent-shape ent-shape--blue-ring ent-drift-b" />
        <i className="ent-shape ent-shape--lime-dot ent-drift-c" />
        <div className="ent-dots" />
        <svg className="ent-shape ent-shape--cross ent-spin" viewBox="0 0 24 24">
          <path d="M12 3v18M3 12h18" stroke="#f5ebdd" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        <svg className="ent-shape ent-shape--spark ent-spin" viewBox="0 0 40 40">
          <path d="M20 0c2 12 8 18 20 20-12 2-18 8-20 20-2-12-8-18-20-20 12-2 18-8 20-20z" fill="#c7ff52" />
        </svg>
      </div>
    </div>
  );
}
