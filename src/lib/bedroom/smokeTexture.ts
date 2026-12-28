import { CanvasTexture, LinearFilter, SRGBColorSpace } from "three";

let cached: CanvasTexture | null = null;

/** Small deterministic random, so the puff looks the same on every visit. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * One soft, billowy smoke puff (128 px), painted once on a 2D canvas from a
 * few dozen overlapping radial blobs and faded out towards its edge. The red
 * channel carries light and shade inside the puff; alpha carries its density.
 * Shared by every smoke particle; no image file is downloaded.
 */
export function getSmokeTexture(): CanvasTexture {
  if (cached) return cached;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const rand = rng(7);
  const c = size / 2;

  for (let i = 0; i < 70; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.pow(rand(), 0.7) * size * 0.28;
    const x = c + Math.cos(a) * d;
    const y = c + Math.sin(a) * d;
    const r = size * (0.08 + rand() * 0.2);
    const shade = Math.round(150 + rand() * 105);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const alpha = 0.05 + rand() * 0.09;
    g.addColorStop(0, `rgba(${shade},${shade},${shade},${alpha})`);
    g.addColorStop(1, `rgba(${shade},${shade},${shade},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft round falloff so no square edge can ever show.
  ctx.globalCompositeOperation = "destination-in";
  const mask = ctx.createRadialGradient(c, c, size * 0.12, c, c, size * 0.5);
  mask.addColorStop(0, "rgba(0,0,0,1)");
  mask.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, size, size);

  cached = new CanvasTexture(canvas);
  cached.colorSpace = SRGBColorSpace;
  cached.minFilter = LinearFilter;
  cached.generateMipmaps = false;
  return cached;
}
