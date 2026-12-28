import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace } from "three";
import { CONTACT_BOOK as B, CONTACT_ITEMS, CONTACT_ITEMS_ON_LEFT, type ContactItem } from "@/config/contact";

/** Where a piece of writing sits on its page: 0..1, y measured from the top. */
export interface InkRect {
  id: string;
  page: "left" | "right";
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const TW = 1024;
const TH = Math.round((TW * B.pageHeight) / B.pageWidth);
const HAND = '"Caveat Env", "Segoe Script", "Bradley Hand", cursive';

function canvasOf(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  // Channels are independent masks, so strokes add up instead of covering.
  ctx.globalCompositeOperation = "lighter";
  return { canvas, ctx };
}

function toMask(canvas: HTMLCanvasElement, anisotropy: number) {
  const t = new CanvasTexture(canvas);
  t.colorSpace = NoColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = anisotropy;
  return t;
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const d = i % 2 ? r * 0.26 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
}

/** A pen stroke that is not quite straight. */
function penLine(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, seed: number) {
  ctx.beginPath();
  ctx.moveTo(x0, y + 2);
  const w = x1 - x0;
  const s = Math.sin(seed * 12.9) * 5;
  ctx.bezierCurveTo(x0 + w * 0.3, y - 4 + s, x0 + w * 0.65, y + 6 - s, x1, y - 2);
  ctx.stroke();
}

/**
 * The writing, as ink masks: red = handwriting, green = the underline of a
 * link, blue = the softer brown ink of labels and ornaments. The paper itself
 * is made in the shader, so the words are truly part of the page.
 *
 * `single` puts everything on the right page (phones look at one page).
 */
export function drawPages(single: boolean, anisotropy: number) {
  const rects: InkRect[] = [];

  const page = (side: "left" | "right", items: readonly ContactItem[]) => {
    const { canvas, ctx } = canvasOf(TW, TH);
    // More room toward the gutter, where the paper curves away.
    const x0 = side === "right" ? 168 : 104;
    const maxW = TW - 168 - 104;

    if (!items.length) {
      ctx.fillStyle = "#00f";
      star(ctx, TW * 0.47, TH * 0.47, 92);
      star(ctx, TW * 0.6, TH * 0.4, 34);
      star(ctx, TW * 0.38, TH * 0.56, 24);
      return canvas;
    }

    const labelPx = 74;
    const lineGap = single ? 92 : 108;
    // Measure first, then share the free height evenly between the items.
    const sized = items.map((item) => {
      const base = item.label === "Name" ? (single ? 116 : 140) : single ? 88 : 98;
      const px = item.lines.map((l) => {
        ctx.font = `700 ${base}px ${HAND}`;
        return Math.min(base, (base * maxW) / ctx.measureText(l.text).width);
      });
      const fit = Math.min(...px);
      const gapLabel = 30 + fit * 0.76;
      return { item, px: fit, gapLabel, height: gapLabel + (item.lines.length - 1) * lineGap };
    });
    const top = single ? 150 : 250;
    const bottom = TH - (single ? 120 : 270);
    const used = sized.reduce((sum, s) => sum + s.height, 0);
    const gap = items.length > 1 ? (bottom - top - used) / (items.length - 1) : 0;

    let y = top;
    sized.forEach(({ item, px, gapLabel, height }, i) => {
      ctx.fillStyle = "#00f";
      star(ctx, x0 - 38, y - 22, 17);
      ctx.save();
      ctx.translate(x0, y);
      ctx.rotate(-0.012);
      ctx.font = `500 ${labelPx}px ${HAND}`;
      ctx.fillText(item.label, 0, 0);
      ctx.restore();

      item.lines.forEach((line, j) => {
        const ly = y + gapLabel + j * lineGap;
        ctx.font = `700 ${px}px ${HAND}`;
        const w = ctx.measureText(line.text).width;
        ctx.save();
        ctx.translate(x0, ly);
        ctx.rotate((((i + j) % 2 ? 1 : -1) * 0.35 * Math.PI) / 180);
        ctx.fillStyle = "#f00";
        ctx.fillText(line.text, 0, 0);
        ctx.restore();
        if (line.href) {
          ctx.strokeStyle = "#0f0";
          ctx.lineWidth = 5.5;
          ctx.lineCap = "round";
          penLine(ctx, x0 - 4, x0 + w + 8, ly + px * 0.27, i + j + 1);
        }
        rects.push({
          id: line.id,
          page: side,
          x0: (x0 - 16) / TW,
          x1: Math.min(1, (x0 + w + 20) / TW),
          y0: (ly - px * 0.78) / TH,
          y1: (ly + px * 0.36) / TH,
        });
      });
      y += height + gap;
    });
    return canvas;
  };

  const n = single ? 0 : CONTACT_ITEMS_ON_LEFT;
  const left = toMask(page("left", CONTACT_ITEMS.slice(0, n)), anisotropy);
  const right = toMask(page("right", CONTACT_ITEMS.slice(n)), anisotropy);
  return { left, right, rects };
}

/**
 * Gold foil on the cloth cover (red channel): a fine double rule around a
 * constellation of eight stars, one for each project. Green channel: the
 * scattered stars of the endpaper inside the cover.
 */
export function drawFoil(anisotropy: number) {
  const w = 768;
  const h = Math.round((w * B.pageHeight) / B.pageWidth);
  const { canvas, ctx } = canvasOf(w, h);
  ctx.strokeStyle = ctx.fillStyle = "#f00";
  ctx.lineWidth = 5;
  ctx.strokeRect(56, 56, w - 112, h - 112);
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 72, w - 144, h - 144);

  const pts = [
    [0.27, 0.3, 24], [0.42, 0.22, 17], [0.55, 0.34, 20], [0.74, 0.27, 26],
    [0.36, 0.52, 22], [0.7, 0.5, 18], [0.6, 0.66, 27], [0.4, 0.76, 20],
  ].map(([x, y, r]) => [x * w, y * h, r]);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [2, 4], [3, 5], [5, 6], [4, 6], [6, 7]]) {
    const [x0, y0] = pts[a];
    const [x1, y1] = pts[b];
    const d = Math.hypot(x1 - x0, y1 - y0);
    const k = 38 / d; // lines stop short of the stars
    ctx.moveTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k);
    ctx.lineTo(x1 - (x1 - x0) * k, y1 - (y1 - y0) * k);
  }
  ctx.stroke();
  for (const [x, y, r] of pts) star(ctx, x, y, r * 1.35);

  ctx.fillStyle = "#0f0";
  let s = 11;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 80; i++) star(ctx, rand() * w, rand() * h, 3 + rand() * 9);
  return toMask(canvas, anisotropy);
}
