import { CanvasTexture, LinearFilter, SRGBColorSpace } from "three";

function makeCanvas(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  return canvas;
}

function toTexture(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

/** Soft round glow, bright in the middle and gone at the edge. */
export function createGlowTexture(): CanvasTexture {
  const size = 128;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.08, "rgba(255,255,255,0.8)");
  g.addColorStop(0.24, "rgba(255,255,255,0.26)");
  g.addColorStop(0.55, "rgba(255,255,255,0.06)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return toTexture(canvas);
}

/** A small crisp point for the star's core. */
export function createCoreTexture(): CanvasTexture {
  const size = 64;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.95)");
  g.addColorStop(0.6, "rgba(255,255,255,0.25)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return toTexture(canvas);
}

/** Thin four-point flare: two hairlines that fade out toward their ends. */
export function createFlareTexture(): CanvasTexture {
  const size = 256;
  const c = size / 2;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext("2d")!;
  const line = (horizontal: boolean) => {
    const g = horizontal ? ctx.createLinearGradient(0, 0, size, 0) : ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255,0.95)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    if (horizontal) ctx.fillRect(0, c - 0.75, size, 1.5);
    else ctx.fillRect(c - 0.75, 0, 1.5, size);
  };
  line(true);
  line(false);
  // Keeps the arms from running to the very edge of the sprite.
  ctx.globalCompositeOperation = "destination-in";
  const fade = ctx.createRadialGradient(c, c, 0, c, c, c);
  fade.addColorStop(0, "rgba(0,0,0,1)");
  fade.addColorStop(0.7, "rgba(0,0,0,0.55)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);
  return toTexture(canvas);
}
