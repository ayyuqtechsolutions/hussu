import { BufferAttribute, BufferGeometry, DynamicDrawUsage } from "three";
import { CONTACT_BOOK as B } from "@/config/contact";
import { COLS, ROWS, makeCurve, sheetCurve, type SheetPoint } from "@/lib/universe/bookShape";

const C1 = COLS + 1;
const R1 = ROWS + 1;
const lo: SheetPoint[] = makeCurve();
const hi: SheetPoint[] = makeCurve();

/**
 * A slab of paper between two places in the stack (`uLo`..`uHi`): its upper
 * face, its under face and its three cut edges. Neighbouring slabs share the
 * exact same curve, so a closed stack has no gaps. About 330 vertices.
 */
export class Sheet {
  readonly geometry = new BufferGeometry();
  private readonly pos: Float32Array;
  private readonly nor: Float32Array;
  private readonly last = { turn: -1, open: -1 };

  constructor(
    private readonly uLo: number,
    private readonly uHi: number,
  ) {
    const faces = C1 * R1;
    const count = faces * 2 + R1 * 2 + C1 * 4;
    this.pos = new Float32Array(count * 3);
    this.nor = new Float32Array(count * 3);
    const uv = new Float32Array(count * 3);
    const index: number[] = [];
    const setUv = (i: number, x: number, y: number, f: number) => uv.set([x, y, f], i * 3);

    for (let r = 0; r < R1; r++)
      for (let c = 0; c < C1; c++) {
        const i = r * C1 + c;
        setUv(i, c / COLS, r / ROWS, 0);
        setUv(i + faces, c / COLS, r / ROWS, 1);
        if (r < ROWS && c < COLS) {
          index.push(i, i + 1, i + C1, i + 1, i + C1 + 1, i + C1);
          const j = i + faces;
          index.push(j, j + C1, j + 1, j + 1, j + C1, j + C1 + 1);
        }
      }
    const fore = faces * 2;
    for (let r = 0; r < R1; r++) {
      setUv(fore + r, r / ROWS, 0, 2);
      setUv(fore + R1 + r, r / ROWS, 1, 2);
      if (r < ROWS) index.push(fore + r, fore + r + 1, fore + R1 + r, fore + r + 1, fore + R1 + r + 1, fore + R1 + r);
    }
    const tail = fore + R1 * 2;
    const head = tail + C1 * 2;
    for (let c = 0; c < C1; c++) {
      for (const e of [tail, head]) {
        setUv(e + c, c / COLS, 0, 2);
        setUv(e + C1 + c, c / COLS, 1, 2);
      }
      if (c < COLS) {
        index.push(tail + c, tail + c + 1, tail + C1 + c, tail + c + 1, tail + C1 + c + 1, tail + C1 + c);
        index.push(head + c, head + C1 + c, head + c + 1, head + c + 1, head + C1 + c, head + C1 + c + 1);
      }
    }
    const p = new BufferAttribute(this.pos, 3);
    const n = new BufferAttribute(this.nor, 3);
    p.setUsage(DynamicDrawUsage);
    n.setUsage(DynamicDrawUsage);
    this.geometry.setAttribute("position", p);
    this.geometry.setAttribute("normal", n);
    this.geometry.setAttribute("aUv", new BufferAttribute(uv, 3));
    this.geometry.setIndex(index);
  }

  /** Bends the slab. Does nothing when the pose has not changed. */
  pose(turn: number, open: number): void {
    if (turn === this.last.turn && open === this.last.open) return;
    this.last.turn = turn;
    this.last.open = open;
    const { pos, nor } = this;
    const faces = C1 * R1;
    const fore = faces * 2;
    const tail = fore + R1 * 2;
    const head = tail + C1 * 2;
    const put = (i: number, x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
      i *= 3;
      pos[i] = x;
      pos[i + 1] = y;
      pos[i + 2] = z;
      nor[i] = nx;
      nor[i + 1] = ny;
      nor[i + 2] = nz;
    };
    // At rest every row is the same curve, so it is worked out once.
    const resting = turn <= 0 || turn >= 1;
    for (let r = 0; r < R1; r++) {
      if (!resting || r === 0) {
        sheetCurve(this.uLo, turn, open, r / ROWS, lo);
        sheetCurve(this.uHi, turn, open, r / ROWS, hi);
      }
      const y = (r / ROWS - 0.5) * B.pageHeight;
      for (let c = 0; c < C1; c++) {
        const i = r * C1 + c;
        const h = hi[c];
        const l = lo[c];
        put(i, h.x, y, h.z, -Math.sin(h.a), 0, Math.cos(h.a));
        put(i + faces, l.x, y, l.z, Math.sin(l.a), 0, -Math.cos(l.a));
        if (r === 0) {
          put(tail + c, l.x, y, l.z, 0, -1, 0);
          put(tail + C1 + c, h.x, y, h.z, 0, -1, 0);
        }
        if (r === ROWS) {
          put(head + c, l.x, y, l.z, 0, 1, 0);
          put(head + C1 + c, h.x, y, h.z, 0, 1, 0);
        }
      }
      const h = hi[COLS];
      const l = lo[COLS];
      put(fore + r, l.x, y, l.z, Math.cos(l.a), 0, Math.sin(l.a));
      put(fore + R1 + r, h.x, y, h.z, Math.cos(h.a), 0, Math.sin(h.a));
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.normal.needsUpdate = true;
  }

  dispose(): void {
    this.geometry.dispose();
  }
}
