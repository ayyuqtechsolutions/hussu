import { Color, ShaderMaterial, Vector2, Vector4, type Texture } from "three";
import { CONTACT_BOOK as B } from "@/config/contact";

/*
 * The book carries its own light: one warm key from the upper left, a dim cool
 * fill and a rim, worked out in these two small shaders. That keeps it cheap
 * (no scene lights, no shadow maps) and independent of the rocket's lights.
 * The shadows that make it believable (the gutter, a turning page over the
 * page below) are computed from the book's own pose.
 *
 * `transparent` is on only so the book is drawn after the stars, which ignore
 * depth; the surfaces themselves are fully opaque.
 */

const LIGHT = /* glsl */ `
  const vec3 KEY = vec3(-0.44, 0.52, 0.73);
  const vec3 FILL = vec3(0.77, -0.17, 0.61);
  const vec3 KEY_COL = vec3(1.06, 0.94, 0.78);
  const vec3 FILL_COL = vec3(0.20, 0.25, 0.38);
  const vec3 AMB = vec3(0.17, 0.17, 0.20);
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
`;

const SHEET_VERT = /* glsl */ `
  attribute vec3 aUv; // along the page, up the page, face (0 top, 1 under, 2 edge)
  varying vec3 vUv3;
  varying vec3 vN;
  void main() {
    vUv3 = aUv;
    vN = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const SHEET_FRAG = /* glsl */ `
  uniform sampler2D uInk;
  uniform float uInkFace;   // which face carries writing (-1 none)
  uniform float uOpen;
  uniform float uLayers;
  uniform vec2 uShade[2];   // shadow of a page passing over: reach, strength (top, under)
  uniform vec4 uHover;
  uniform float uHoverK;
  varying vec3 vUv3;
  varying vec3 vN;
  ${LIGHT}
  void main() {
    vec3 n = normalize(vN);
    float s = vUv3.x;
    vec3 paper = vec3(0.80, 0.695, 0.52);
    float light = 1.0;

    if (vUv3.z > 1.5) {
      // Edges: the lines of many thin sheets, fading out when too fine to draw.
      float l = vUv3.y * uLayers;
      float fine = clamp(1.0 - fwidth(l) * 1.4, 0.0, 1.0);
      paper *= vec3(1.12, 1.0, 0.80) * 0.84 - 0.20 * fine * smoothstep(0.25, 0.5, abs(fract(l) - 0.5)) + 0.05 * noise(vec2(s * 60.0, l * 2.0));
    } else {
      float top = step(vUv3.z, 0.5);
      vec2 q = vec2(top > 0.5 ? s : 1.0 - s, vUv3.y);
      // Paper: soft clouding, fine fibres, a little age toward the edges.
      paper *= 0.965 + 0.05 * noise(q * vec2(7.0, 10.0)) + 0.03 * noise(q * vec2(420.0, 160.0));
      vec2 e = min(q, 1.0 - q);
      paper *= mix(vec3(0.90, 0.85, 0.76), vec3(1.0), smoothstep(0.0, 0.07, min(e.x, e.y)));
      // The gutter falls into shadow as the book opens.
      light *= 1.0 - 0.62 * uOpen * exp(-s * ${(B.pageWidth / 0.3).toFixed(2)});
      vec2 sh = top > 0.5 ? uShade[0] : uShade[1];
      light *= 1.0 - sh.y * smoothstep(sh.x + 0.22, sh.x - 0.2, s);

      if (abs(vUv3.z - uInkFace) < 0.5) {
        vec3 ink = texture2D(uInk, q).rgb;
        vec2 p = vec2(q.x, 1.0 - q.y);
        float inside = step(uHover.x, p.x) * step(p.x, uHover.z) * step(uHover.y, p.y) * step(p.y, uHover.w);
        float drawn = step(p.x, mix(uHover.x, uHover.z, uHoverK)) * inside;
        vec3 pen = mix(vec3(0.010, 0.013, 0.045), vec3(0.42, 0.010, 0.014), inside * uHoverK);
        paper = mix(paper, vec3(0.24, 0.085, 0.045), ink.b * 0.92);
        paper = mix(paper, vec3(0.30, 0.20, 0.13), ink.g * 0.42 * (1.0 - drawn));
        paper = mix(paper, pen, max(ink.r, ink.g * drawn));
      }
    }
    float key = max((dot(n, KEY) + 0.22) / 1.22, 0.0);
    float fill = max(dot(n, FILL), 0.0);
    // Thin paper lets some light through from behind.
    float through = max(-dot(n, KEY), 0.0) * 0.22;
    gl_FragColor = vec4(paper * (AMB + KEY_COL * (key + through) + FILL_COL * fill) * light, 1.0);
    #include <colorspace_fragment>
  }
`;

export function createSheetMaterial(layers: number) {
  return new ShaderMaterial({
    vertexShader: SHEET_VERT,
    fragmentShader: SHEET_FRAG,
    transparent: true,
    uniforms: {
      uInk: { value: null as Texture | null },
      uInkFace: { value: -1 },
      uOpen: { value: 0 },
      uLayers: { value: layers },
      uShade: { value: [new Vector2(), new Vector2()] },
      uHover: { value: new Vector4() },
      uHoverK: { value: 0 },
    },
  });
}

const COVER_VERT = /* glsl */ `
  varying vec3 vP;
  varying vec3 vO;
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    vP = position;
    vO = normal;
    vN = normalMatrix * normal;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;
const COVER_FRAG = /* glsl */ `
  uniform sampler2D uFoil;
  uniform vec2 uSize;
  uniform float uPart;      // 0 front, 1 back, 2 spine
  uniform vec3 uCloth;
  uniform vec3 uEnd;
  varying vec3 vP;
  varying vec3 vO;
  varying vec3 vN;
  varying vec3 vView;
  ${LIGHT}
  void main() {
    vec3 n = normalize(vN);
    vec3 v = normalize(vView);
    vec2 q = vP.xy / uSize + 0.5;
    float outer = uPart < 0.5 ? vO.z : -vO.z;
    float foil = 0.0;
    vec3 base = uCloth;

    // Cloth weave: tiny over-under threads that catch the light.
    vec2 w = vP.xy * 64.0;
    float fine = clamp(1.0 - fwidth(w.x) * 0.9, 0.0, 1.0);
    float weave = sin(w.x * 3.14159) * sin(w.y * 3.14159) * fine;
    base *= 0.92 + 0.13 * weave + 0.14 * noise(vP.xy * 5.0);

    if (outer < -0.5) {
      base = uEnd * (0.9 + 0.2 * noise(vP.xy * 9.0));
      foil = texture2D(uFoil, q).g * 0.75;
      // The cloth folds over the edge of the board.
      vec2 e = (0.5 - abs(q - 0.5)) * uSize;
      float fold = step(min(min(e.x, e.y), q.x < 0.5 ? e.y : e.x), 0.17);
      base = mix(base, uCloth * (0.92 + 0.13 * weave), fold);
      foil *= 1.0 - fold;
    } else if (uPart < 0.5 && outer > 0.5) {
      foil = texture2D(uFoil, q).r;
    } else if (uPart > 1.5 && outer > 0.2) {
      // Spine: pairs of gold rules at head and tail.
      float y = abs(q.y - 0.5);
      foil = smoothstep(0.004, 0.002, abs(y - 0.40)) + smoothstep(0.0025, 0.0012, abs(y - 0.385))
           + smoothstep(0.004, 0.002, abs(y - 0.24)) + smoothstep(0.0025, 0.0012, abs(y - 0.255));
      foil = min(foil, 1.0);
    }
    // The groove beside the spine, where the board hinges.
    if (uPart < 1.5) base *= 1.0 - 0.45 * smoothstep(0.022, 0.0, abs(q.x - 0.055)) * step(0.5, outer);

    float key = max((dot(n, KEY) + 0.12) / 1.12, 0.0);
    float fill = max(dot(n, FILL), 0.0);
    vec3 h = normalize(KEY + v);
    float spec = pow(max(dot(n, h), 0.0), 22.0);
    float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    vec3 cloth = base * (AMB + KEY_COL * key + FILL_COL * fill) + vec3(0.05, 0.04, 0.035) * spec + vec3(0.05, 0.06, 0.09) * rim;
    float gleam = 0.30 + 0.62 * key + 0.9 * pow(max(dot(n, h), 0.0), 9.0) + 0.12 * noise(vP.xy * 30.0);
    vec3 gold = vec3(0.86, 0.55, 0.20) * gleam;
    gl_FragColor = vec4(mix(cloth, gold, clamp(foil, 0.0, 1.0)), 1.0);
    #include <colorspace_fragment>
  }
`;

export function createCoverMaterial(part: 0 | 1 | 2, w: number, h: number) {
  return new ShaderMaterial({
    vertexShader: COVER_VERT,
    fragmentShader: COVER_FRAG,
    transparent: true,
    uniforms: {
      uFoil: { value: null as Texture | null },
      uSize: { value: new Vector2(w, h) },
      uPart: { value: part },
      uCloth: { value: new Color("#7a1c22") },
      uEnd: { value: new Color("#1b2440") },
    },
  });
}

/** A few specks of gold dust that lift off the open pages. */
export function createDustMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uPx: { value: 1 }, uAlpha: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec2 aSeed;
      uniform float uTime;
      uniform float uPx;
      varying float vA;
      void main() {
        float life = fract(aSeed.x + uTime * (0.035 + aSeed.y * 0.03));
        vec3 p = position;
        p.z += 0.2 + life * 1.5;
        p.y += life * 0.9;
        p.x += sin(uTime * 0.4 + aSeed.x * 40.0) * 0.12;
        vA = sin(life * 3.14159);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (2.0 + aSeed.y * 2.5) * uPx;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uAlpha;
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(1.0, 0.82, 0.5, pow(max(1.0 - d, 0.0), 1.5) * vA * uAlpha);
      }`,
  });
}
