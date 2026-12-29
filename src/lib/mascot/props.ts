import {
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SRGBColorSpace,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from "three";

/* The few things the mascot uses: a textbook, a screenplay, a pen, and the
   colourful outfits in the wardrobe. Small, simple shapes; sizes in metres. */

const mat = (color: string, roughness = 0.75) => new MeshStandardMaterial({ color, roughness });

function part(parent: Object3D, g: BufferGeometry, m: MeshStandardMaterial, x = 0, y = 0, z = 0): Mesh {
  const mesh = new Mesh(g, m);
  mesh.position.set(x, y, z);
  mesh.raycast = () => {}; // never in the way of a click
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  const c = el.getContext("2d");
  if (c) draw(c);
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function disposeTree(root: Object3D): void {
  root.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    m.geometry.dispose();
    const material = m.material as MeshStandardMaterial;
    material.map?.dispose();
    material.dispose();
  });
}

const BOOK = { w: 0.15, h: 0.2, t: 0.03 };

export interface Textbook {
  root: Group;
  /** 0 shut, 1 open flat. */
  open(k: number): void;
}

/**
 * Origin: middle of the spine. Lying flat with the cover up: the spine runs
 * along z, the pages reach toward +x when shut; open, they lie on both sides.
 */
export function createTextbook(): Textbook {
  const root = new Group();
  const cover = canvas(256, 340, (c) => {
    c.fillStyle = "#2563c9";
    c.fillRect(0, 0, 256, 340);
    c.fillStyle = "#ffcf3f";
    c.fillRect(0, 214, 256, 16);
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.font = "800 46px sans-serif";
    c.fillText("TEXT", 128, 96);
    c.fillText("BOOK", 128, 146);
    c.font = "700 40px monospace";
    c.fillText("{ x + y }", 128, 292);
  });
  const text = canvas(192, 256, (c) => {
    c.fillStyle = "#fffaf0";
    c.fillRect(0, 0, 192, 256);
    c.fillStyle = "#e0573f";
    c.fillRect(20, 22, 96, 12);
    c.fillStyle = "#8b8f9c";
    for (let i = 0; i < 6; i++) c.fillRect(20, 50 + i * 14, i % 3 === 2 ? 104 : 152, 5);
    c.fillStyle = "#a9d5f5";
    c.fillRect(20, 142, 152, 52);
    c.fillStyle = "#8b8f9c";
    for (let i = 0; i < 3; i++) c.fillRect(20, 208 + i * 14, 140, 5);
  });
  const sides = [1, -1].map((sign) => {
    const half = new Group();
    root.add(half);
    const board = mat("#2563c9", 0.55);
    part(half, new BoxGeometry(BOOK.w, 0.003, BOOK.h), board, (sign * BOOK.w) / 2, 0, 0);
    part(half, new BoxGeometry(BOOK.w - 0.008, BOOK.t / 2 - 0.002, BOOK.h - 0.012), mat("#f3ead6"), (sign * (BOOK.w - 0.008)) / 2, BOOK.t / 4, 0);
    const page = part(half, new PlaneGeometry(BOOK.w - 0.01, BOOK.h - 0.014), new MeshStandardMaterial({ map: text, roughness: 0.9 }), (sign * (BOOK.w - 0.01)) / 2, BOOK.t / 2 - 0.0005, 0);
    page.rotation.x = -Math.PI / 2;
    const face = part(half, new PlaneGeometry(BOOK.w, BOOK.h), new MeshStandardMaterial({ map: cover, roughness: 0.55 }), (sign * BOOK.w) / 2, -0.0018, 0);
    face.rotation.x = Math.PI / 2;
    return { half, sign };
  });
  return {
    root,
    open(k) {
      // Shut: both halves lie to +x, the second one folded over onto the first.
      const [a, b] = sides;
      a.half.rotation.z = 0.12 * k;
      a.half.position.y = 0;
      b.half.rotation.z = -Math.PI * (1 - k) - 0.12 * k;
      b.half.position.y = BOOK.t * (1 - k);
    },
  };
}

/** Origin: the tip; the pen points up along +y. */
export function createPen(): Group {
  const root = new Group();
  part(root, new CylinderGeometry(0.0055, 0.0055, 0.115, 10), mat("#ff705d", 0.4), 0, 0.077, 0);
  const tip = part(root, new ConeGeometry(0.0055, 0.02, 10), mat("#2a2a30", 0.4), 0, 0.01, 0);
  tip.rotation.x = Math.PI;
  part(root, new CylinderGeometry(0.0062, 0.0062, 0.022, 10), mat("#ffd45a", 0.4), 0, 0.128, 0);
  return root;
}

/** The movie script, open. Lines run along x, the reader sits at +z; 0.27 x 0.165. */
export function createScreenplay(): Group {
  const root = new Group();
  const pages = canvas(540, 330, (c) => {
    c.fillStyle = "#fffdf6";
    c.fillRect(0, 0, 540, 330);
    const shade = c.createLinearGradient(230, 0, 310, 0);
    shade.addColorStop(0, "rgb(90 80 60 / 0)");
    shade.addColorStop(0.5, "rgb(90 80 60 / 0.35)");
    shade.addColorStop(1, "rgb(90 80 60 / 0)");
    c.fillStyle = shade;
    c.fillRect(230, 0, 80, 330);
    c.fillStyle = "#1c1c22";
    c.textAlign = "center";
    c.font = "800 34px 'Courier New', monospace";
    c.fillText("MOVIE", 135, 62);
    c.fillText("SCRIPT", 135, 98);
    c.fillStyle = "#e0573f";
    c.fillRect(65, 114, 140, 6);
    c.fillStyle = "#54545e";
    [150, 172, 194, 230, 252, 274].forEach((y, i) => c.fillRect(i % 3 === 0 ? 86 : 44, y, i % 3 === 0 ? 98 : 182, 6));
    c.textAlign = "left";
    c.font = "800 22px 'Courier New', monospace";
    c.fillStyle = "#1c1c22";
    c.fillText("SCENE 1", 314, 46);
    c.fillStyle = "#54545e";
    [66, 86, 118, 138].forEach((y, i) => c.fillRect(i > 1 ? 350 : 314, y, i > 1 ? 118 : 188, 6));
  });
  part(root, new BoxGeometry(0.278, 0.004, 0.172), mat("#1f2026", 0.5), 0, 0.002, 0);
  part(root, new BoxGeometry(0.27, 0.008, 0.165), mat("#f4eedd"), 0, 0.008, 0);
  const sheet = part(root, new PlaneGeometry(0.27, 0.165), new MeshStandardMaterial({ map: pages, roughness: 0.9 }), 0, 0.0125, 0);
  sheet.rotation.x = -Math.PI / 2;
  return root;
}

/** The room is brightly lit and softly graded; clothes need deep dye to look colourful in it. */
const cloth = (color: string, roughness = 0.8) => {
  const m = mat(color, roughness);
  const c = m.color.getHSL({ h: 0, s: 0, l: 0 });
  m.color.setHSL(c.h, Math.min(1, c.s * 1.25), c.l * (c.s > 0.3 && c.l < 0.8 ? 0.4 : 0.8));
  return m;
};

const soft = (shape: Shape, depth = 0.035) =>
  new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -depth / 2);

const outline = (points: [number, number][]) => {
  const s = new Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
};

/** A top hanging from its hanger; origin at the hook. */
function top(o: { body: string; sleeve: string; length: number; sleeveLength: number }) {
  const g = new Group();
  const L = o.length;
  part(g, soft(outline([[-0.04, -0.09], [-0.1, -0.115], [-0.098, -0.09 - L], [0.098, -0.09 - L], [0.1, -0.115], [0.04, -0.09], [0, -0.125]])), cloth(o.body));
  for (const s of [1, -1]) {
    const arm = part(g, soft(outline([[0, 0], [0.036, -0.012], [0.05, -o.sleeveLength], [0.0, -o.sleeveLength]]), 0.03), cloth(o.sleeve), s * 0.092, -0.112, 0);
    arm.scale.x = s;
    arm.rotation.z = s * 0.22;
  }
  hanger(g);
  return g;
}

function hanger(g: Group) {
  const wood = cloth("#f2b45e", 0.5);
  for (const s of [1, -1]) {
    const bar = part(g, new CylinderGeometry(0.006, 0.006, 0.115, 8), wood, s * 0.05, -0.08, 0);
    bar.rotation.z = s * 1.2;
  }
  const hook = part(g, new TorusGeometry(0.016, 0.0035, 6, 14, Math.PI * 1.4), cloth("#d9dce4", 0.3), 0, -0.022, 0);
  hook.rotation.z = -0.6;
  part(g, new CylinderGeometry(0.0035, 0.0035, 0.03, 6), cloth("#d9dce4", 0.3), 0, -0.05, 0);
}

export interface Outfits {
  root: Group;
  /** 0 = tucked away behind the shut doors, 1 = popped out for a look. */
  show(k: number, time: number): void;
}

/** Cartoon clothes for the wardrobe; origin at the middle of its hanging side's rail, front edge. */
export function createOutfits(): Outfits {
  const root = new Group();
  const items: { g: Group; delay: number }[] = [];
  const put = (g: Group, x: number, y: number, z: number, delay: number) => {
    g.position.set(x, y, z);
    root.add(g);
    items.push({ g, delay });
    return g;
  };
  const rail = part(root, new CylinderGeometry(0.007, 0.007, 0.74, 8), cloth("#ffcf3f", 0.4), 0, 0, 0);
  rail.rotation.z = Math.PI / 2;

  // A sunny T-shirt with a grin.
  const tee = put(top({ body: "#ffcb2e", sleeve: "#ff8a3c", length: 0.3, sleeveLength: 0.12 }), -0.245, 0, 0, 0);
  const ink = cloth("#2a2320");
  for (const s of [1, -1]) part(tee, new SphereGeometry(0.011, 10, 8), ink, s * 0.026, -0.2, 0.03).scale.z = 0.5;
  const grin = part(tee, new TorusGeometry(0.038, 0.006, 6, 18, Math.PI), ink, 0, -0.226, 0.031);
  grin.rotation.z = Math.PI;

  // A varsity jacket.
  const jacket = put(top({ body: "#e5383b", sleeve: "#fff3dc", length: 0.33, sleeveLength: 0.27 }), 0.01, 0, 0.004, 0.09);
  part(jacket, new BoxGeometry(0.006, 0.31, 0.006), cloth("#fff3dc"), 0, -0.265, 0.031);
  part(jacket, new BoxGeometry(0.205, 0.03, 0.062), cloth("#24408e"), 0, -0.405, 0);
  for (let i = 0; i < 4; i++) part(jacket, new SphereGeometry(0.008, 8, 6), cloth("#ffcf3f", 0.35), 0.016, -0.17 - i * 0.06, 0.032);
  part(jacket, new TorusGeometry(0.02, 0.007, 6, 14, 5), cloth("#24408e"), -0.05, -0.19, 0.03).rotation.z = 0.6;

  // Teal trousers with a stripe and big patches.
  const trousers = put(new Group(), 0.245, 0, 0, 0.18);
  hanger(trousers);
  part(trousers, soft(outline([[-0.075, -0.1], [-0.095, -0.62], [-0.018, -0.62], [0, -0.27], [0.018, -0.62], [0.095, -0.62], [0.075, -0.1]])), cloth("#17b3a6"));
  part(trousers, new BoxGeometry(0.16, 0.026, 0.064), cloth("#ff7ab8"), 0, -0.115, 0);
  for (const [x, y, c] of [[-0.052, -0.42, "#ffcf3f"], [0.054, -0.5, "#7b5cff"]] as const)
    part(trousers, new BoxGeometry(0.05, 0.05, 0.008), cloth(c), x, y, 0.03).rotation.z = x * 4;

  // On the shelf side: a cap on the hat box, sunglasses and a stripy scarf.
  const cap = put(new Group(), 0.985, -0.42, -0.355, 0.28);
  part(cap, new SphereGeometry(0.075, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), cloth("#7b5cff"));
  part(cap, new CylinderGeometry(0.07, 0.07, 0.008, 20, 1, false, -Math.PI / 2, Math.PI), cloth("#c7ff52"), 0, 0.006, 0.045);
  part(cap, new SphereGeometry(0.011, 8, 6), cloth("#c7ff52"), 0, 0.076, 0);

  const shades = put(new Group(), 0.63, -0.935, -0.1, 0.36);
  for (const s of [1, -1]) {
    part(shades, new TorusGeometry(0.032, 0.008, 8, 18), cloth("#ff4fa0", 0.35), s * 0.042, 0.038, 0);
    const lens = part(shades, new CylinderGeometry(0.03, 0.03, 0.006, 18), cloth("#262a52", 0.15), s * 0.042, 0.038, 0);
    lens.rotation.x = Math.PI / 2;
  }

  const scarf = put(new Group(), 0.985, -0.572, -0.06, 0.32);
  const colours = ["#ff705d", "#fff3dc", "#3aa7ff", "#fff3dc", "#ff705d", "#fff3dc"];
  for (const s of [0, 1])
    colours.slice(0, 6 - s * 2).forEach((c, i) => part(scarf, new BoxGeometry(0.056, 0.036, 0.018), cloth(c), s * 0.064, -0.018 - i * 0.036, 0));

  root.traverse((o) => ((o as Mesh).castShadow = false));
  return {
    root,
    show(k, time) {
      root.visible = k > 0;
      for (const { g, delay } of items) {
        const t = Math.min(1, Math.max(0, (k - delay) / 0.55));
        // A springy pop, then a gentle sway.
        const pop = t === 0 ? 0.001 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 9.5);
        g.scale.setScalar(Math.max(0.001, pop));
        g.rotation.z = (1 - t) * 0.5 * Math.sin(time * 9 + delay * 20);
      }
    },
  };
}

/**
 * A closed eyelid with its lashes, for when he sleeps; origin at the middle of
 * the eyeball. `side` is 1 for his left eye. It also covers the inner corner,
 * where the eye socket is open.
 */
export function createEyelid(side: 1 | -1): Group {
  const root = new Group();
  const [X, Y, Z] = [0.0285, 0.0215, 0.0238];
  const dx = -side * 0.0045;
  const lid = part(root, new SphereGeometry(1, 20, 14), mat("#c18a68", 0.8), dx, 0, -0.0015);
  lid.scale.set(X, Y, Z);
  // The lashes follow the lid's surface in a gentle downward curve.
  const curve = new CatmullRomCurve3(
    [-1, -0.6, -0.2, 0.2, 0.6, 1].map((k) => {
      const x = k * 0.0205;
      const y = -0.0035 - 0.0055 * (1 - k * k);
      const z = Z * Math.sqrt(Math.max(0, 1 - (x / X) ** 2 - (y / Y) ** 2));
      return new Vector3(dx + x, y, z - 0.0012);
    }),
  );
  part(root, new TubeGeometry(curve, 20, 0.0012, 6), mat("#2a1a12", 0.9));
  return root;
}

/** A round, soft contact shadow. */
export function createBlobShadow(): Mesh {
  const t = canvas(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgb(0 0 0 / 0.75)");
    g.addColorStop(0.45, "rgb(0 0 0 / 0.42)");
    g.addColorStop(1, "rgb(0 0 0 / 0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const m = new Mesh(
    new PlaneGeometry(0.95, 0.68).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({ map: t, color: "#000", transparent: true, depthWrite: false, side: DoubleSide }),
  );
  m.renderOrder = -1;
  return m;
}
