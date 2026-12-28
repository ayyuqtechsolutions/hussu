"use client";

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Group,
  MathUtils,
  Mesh,
  Vector3,
  type PerspectiveCamera,
  type SpriteMaterial,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CONTACT_BOOK as B, CONTACT_SCROLL as S } from "@/config/contact";
import { UNIVERSE_CAMERA } from "@/config/universe";
import {
  COLS,
  easeInOut,
  easeOut,
  frontHinge,
  leafTurn,
  makeCurve,
  phase,
  sheetCurve,
} from "@/lib/universe/bookShape";
import { COVER_H, frameBook, showsSinglePage } from "@/lib/universe/bookFraming";
import type { UniverseMotion } from "@/types/universe";
import type { StarTextures } from "@/components/universe/StarSprites";
import { Sheet } from "@/components/universe/contact/sheetGeometry";
import {
  createCoverMaterial,
  createDustMaterial,
  createSheetMaterial,
} from "@/components/universe/contact/bookMaterials";
import { drawFoil, drawPages, type InkRect } from "@/components/universe/contact/pageTextures";

interface Props {
  motion: MutableRefObject<UniverseMotion>;
  textures: StarTextures;
  reduced: boolean;
  /** DOM layer holding the real links; each is placed over its writing. */
  linkLayer: HTMLElement | null;
  /** Id of the link under the pointer or focused, or null. */
  hoveredLink: MutableRefObject<string | null>;
  /** The book has come to rest (or has left that state again). */
  onLinksLive: (live: boolean) => void;
}

const T = B.thickness;
const N = B.turningLeaves;
const COVER_W = B.pageWidth + B.overhang;
const TH = B.coverThickness;
const HALF_TAN = Math.tan(MathUtils.degToRad(UNIVERSE_CAMERA.fov / 2));

/** Everything the book is made of, built once. */
function buildBook() {
  const root = new Group();
  const add = (mesh: Mesh, parent: Group = root) => {
    mesh.frustumCulled = false;
    mesh.renderOrder = 10;
    mesh.raycast = () => {};
    parent.add(mesh);
    return mesh;
  };

  // Pages: one solid half that stays, and the leaves that turn over from it.
  const block = new Sheet(0, 0.5);
  const blockMat = createSheetMaterial(14);
  add(new Mesh(block.geometry, blockMat));
  const leaves = Array.from({ length: N }, (_, i) => {
    // i = 0 is the first to turn: the one next to the front cover.
    const uHi = 1 - (0.5 * i) / N;
    const sheet = new Sheet(uHi - 0.5 / N, uHi);
    const material = createSheetMaterial(1);
    add(new Mesh(sheet.geometry, material));
    return { sheet, material };
  });

  // Covers and spine.
  const frontGeo = new RoundedBoxGeometry(COVER_W, COVER_H, TH, 2, TH * 0.4);
  const frontMat = createCoverMaterial(0, COVER_W, COVER_H);
  const backMat = createCoverMaterial(1, COVER_W, COVER_H);
  const hinge = new Group();
  root.add(hinge);
  add(new Mesh(frontGeo, frontMat), hinge).position.set(COVER_W / 2, 0, TH / 2);
  add(new Mesh(frontGeo, backMat)).position.set(COVER_W / 2, 0, -TH / 2);

  const spineW = T + TH * 2;
  const spineGeo = new BoxGeometry(spineW, COVER_H, TH, 14, 1, 1);
  const p = spineGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = Math.cos((p.getX(i) / spineW) * Math.PI);
    p.setZ(i, p.getZ(i) - TH / 2 - 0.004 - (p.getZ(i) < 0 ? k * 0.1 : 0)); // gently rounded back
  }
  spineGeo.computeVertexNormals();
  const spineMat = createCoverMaterial(2, spineW, COVER_H);
  const spine = add(new Mesh(spineGeo, spineMat));

  return {
    root, hinge, spine, block, blockMat, leaves, covers: [frontMat, backMat, spineMat],
    dispose() {
      block.dispose();
      blockMat.dispose();
      leaves.forEach((l) => (l.sheet.dispose(), l.material.dispose()));
      frontGeo.dispose();
      spineGeo.dispose();
      [frontMat, backMat, spineMat].forEach((m) => m.dispose());
    },
  };
}

function buildDust() {
  const count = 26;
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const r = (k: number) => {
      const v = Math.sin((i + 1) * k) * 43758.5453;
      return v - Math.floor(v);
    };
    pos.set([(r(12.9) - 0.5) * 5.4, (r(78.2) - 0.5) * 3.6, 0], i * 3);
    seed.set([r(37.7), r(91.3)], i * 2);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("aSeed", new BufferAttribute(seed, 2));
  return g;
}

/**
 * The contact book. Its whole pose (where it floats, how far the cover is
 * open, how far each page has turned) is a pure function of the scroll
 * progress `motion.contact`, so scrolling back plays it exactly in reverse.
 * Only the small idle float, the gold dust and a slight lean toward the
 * pointer run on their own, and they calm down as the book comes to rest.
 *
 * The contact details are ink on the page texture. Real, invisible links are
 * laid over the writing each frame, so mouse, touch and keyboard all work.
 */
export function ContactBook({
  motion,
  textures,
  reduced,
  linkLayer,
  hoveredLink,
  onLinksLive,
}: Props) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);

  const stage = useRef<Group>(null);
  const tilt = useRef<Group>(null);
  const halo = useRef<SpriteMaterial>(null);
  const live = useRef(false);
  const lean = useRef({ x: 0, y: 0 });
  const inkId = useRef<string | null>(null);

  const book = useMemo(buildBook, []);
  const dust = useMemo(buildDust, []);
  const dustMat = useMemo(createDustMaterial, []);
  useEffect(
    () => () => {
      book.dispose();
      dust.dispose();
      dustMat.dispose();
    },
    [book, dust, dustMat],
  );

  const aspect = size.width / Math.max(size.height, 1);
  const single = showsSinglePage(size.width, size.height);
  const [rects, setRects] = useState<InkRect[]>([]);

  // Cover foil: independent of fonts and screen shape.
  useEffect(() => {
    const foil = drawFoil(Math.min(8, gl.capabilities.getMaxAnisotropy()));
    book.covers.forEach((m) => (m.uniforms.uFoil.value = foil));
    return () => foil.dispose();
  }, [book, gl]);

  // The writing, once the handwriting font is ready. Uploaded and compiled
  // while the visitor is still among the stars, so the book enters smoothly.
  useEffect(() => {
    let alive = true;
    let pages: ReturnType<typeof drawPages> | null = null;
    const fonts = ["500 74px 'Caveat Env'", "700 98px 'Caveat Env'"].map((f) =>
      document.fonts.load(f, "Hussain@+0123456789"),
    );
    Promise.allSettled(fonts).then(() => {
      if (!alive) return;
      pages = drawPages(single, Math.min(8, gl.capabilities.getMaxAnisotropy()));
      const last = book.leaves[N - 1].material.uniforms;
      book.blockMat.uniforms.uInk.value = pages.right;
      book.blockMat.uniforms.uInkFace.value = 0;
      last.uInk.value = pages.left;
      last.uInkFace.value = 1;
      gl.initTexture(pages.left);
      gl.initTexture(pages.right);
      gl.compile(scene, camera);
      setRects(pages.rects);
      invalidate();
    });
    return () => {
      alive = false;
      pages?.left.dispose();
      pages?.right.dispose();
    };
  }, [book, gl, scene, camera, single, invalidate]);

  const curve = useMemo(makeCurve, []);
  const v = useMemo(() => new Vector3(), []);

  useFrame((state, delta) => {
    const group = stage.current;
    const inner = tilt.current;
    if (!group || !inner) return;
    const p = motion.current.contact;

    const setLive = (next: boolean) => {
      if (live.current === next) return;
      live.current = next;
      onLinksLive(next);
    };
    group.visible = p > S.enter[0];
    if (!group.visible) return setLive(false);

    const enter = easeOut(phase(p, S.enter));
    const cover = easeInOut(phase(p, S.cover));
    const pages = phase(p, S.pages);
    const settle = easeInOut(phase(p, S.settle));
    const open = easeInOut(phase(p, [S.cover[0], S.pages[1]]));

    // ----- Pose of the pages -----
    book.block.pose(0, open);
    let over = 0; // the page currently lifting off / coming down over each surface
    book.leaves.forEach(({ sheet, material }, i) => {
      const turn = leafTurn(pages, i);
      sheet.pose(turn, open);
      const u = material.uniforms;
      u.uOpen.value = open;
      shade(u.uShade.value[0], i === 0 ? cover : over);
      shade(u.uShade.value[1], i + 1 < N ? 1 - leafTurn(pages, i + 1) : 1);
      over = turn;
    });
    book.blockMat.uniforms.uOpen.value = open;
    shade(book.blockMat.uniforms.uShade.value[0], over);

    const h = frontHinge(open);
    book.hinge.position.set(h.x, 0, h.z);
    book.hinge.rotation.y = -Math.PI * cover;
    book.spine.position.set(h.x / 2, 0, h.z / 2);
    book.spine.rotation.y = Math.PI / 2 - (open * Math.PI) / 2;

    // ----- Framing for this screen -----
    const halfH = HALF_TAN * B.distance;
    const halfW = halfH * aspect;
    const { near, far, shiftY } = frameBook(halfW, halfH, size.width, size.height);
    const scale = MathUtils.lerp(far, near, settle);
    // Shut, the book is centred on its cover; open, on its gutter (or, on a
    // phone, on the page that carries the writing).
    const gutter = T / 2;
    const centreShut = -B.pageWidth / 2;
    const centreOpen = MathUtils.lerp(gutter, single ? gutter - B.pageWidth / 2 : gutter, settle);
    inner.children[0].position.x = MathUtils.lerp(centreShut, centreOpen, cover);

    const t = reduced ? 0 : state.clock.elapsedTime;
    const calm = 1 - 0.75 * settle;
    const opening = Math.sin(Math.PI * Math.min(1, pages * 0.5 + cover * 0.5));
    const outside = halfW + COVER_W * far * 1.1;
    // The camera drifts and follows the pointer; the book keeps a little of
    // that parallax, but its page stays put enough to read.
    group.position.set(
      camera.position.x * 0.9 + (1 - enter) * outside,
      camera.position.y * 0.9 + shiftY - opening * (1 - settle) * halfH * 0.1 + Math.sin(t * 0.9) * 0.2 * calm + Math.sin((1 - enter) * 2.4) * halfH * 0.22,
      camera.position.z - B.distance,
    );
    inner.scale.setScalar(scale);

    const l = lean.current;
    const follow = reduced || state.pointer.lengthSq() > 2 ? 0 : 1;
    l.x = MathUtils.damp(l.x, state.pointer.x * follow, 3, delta);
    l.y = MathUtils.damp(l.y, state.pointer.y * follow, 3, delta);
    inner.rotation.set(
      -0.16 - 0.16 * enter * (1 - settle) - 0.14 * opening - l.y * 0.03 + Math.sin(t * 0.7) * 0.02 * calm,
      MathUtils.lerp(1.15, 0.42, enter) * (1 - cover) + 0.1 * (cover - settle) + l.x * 0.045,
      MathUtils.lerp(0.34, 0.07, enter) * (1 - settle) + Math.sin(t * 0.55) * 0.015 * calm,
    );

    const glow = halo.current;
    if (glow) glow.opacity = 0.17 * enter + 0.05 * settle;
    dustMat.uniforms.uTime.value = t;
    dustMat.uniforms.uPx.value = gl.getPixelRatio();
    dustMat.uniforms.uAlpha.value = reduced ? 0 : 0.55 * easeInOut(phase(p, [0.6, 0.85]));

    // ----- Hovered writing -----
    if (hoveredLink.current) inkId.current = hoveredLink.current;
    const r = rects.find((x) => x.id === inkId.current);
    const leftU = book.leaves[N - 1].material.uniforms;
    const rightU = book.blockMat.uniforms;
    for (const [u, page] of [[leftU, "left"], [rightU, "right"]] as const) {
      const on = r?.page === page;
      if (on) u.uHover.value.set(r.x0, r.y0, r.x1, r.y1);
      const goal = on && hoveredLink.current === r.id && live.current ? 1 : 0;
      u.uHoverK.value = reduced ? goal : MathUtils.damp(u.uHoverK.value, goal, 9, delta);
    }

    // ----- Lay the real links over the writing -----
    const nowLive = p >= S.linksLive;
    if (nowLive && linkLayer) {
      group.updateWorldMatrix(true, true);
      camera.updateMatrixWorld();
      for (const page of ["left", "right"] as const) {
        sheetCurve(0.5, page === "left" ? 1 : 0, open, 0.5, curve);
        for (const rect of rects) {
          if (rect.page !== page) continue;
          const el = linkLayer.querySelector<HTMLElement>(`[data-link="${rect.id}"]`);
          if (!el) continue;
          let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
          for (const qx of [rect.x0, rect.x1])
            for (const qy of [rect.y0, rect.y1]) {
              const s = (page === "left" ? 1 - qx : qx) * COLS;
              const i = Math.min(COLS - 1, Math.floor(s));
              const f = s - i;
              v.set(
                MathUtils.lerp(curve[i].x, curve[i + 1].x, f),
                (0.5 - qy) * B.pageHeight,
                MathUtils.lerp(curve[i].z, curve[i + 1].z, f),
              );
              book.root.localToWorld(v).project(camera);
              const sx = ((v.x + 1) / 2) * size.width;
              const sy = ((1 - v.y) / 2) * size.height;
              x0 = Math.min(x0, sx);
              x1 = Math.max(x1, sx);
              y0 = Math.min(y0, sy);
              y1 = Math.max(y1, sy);
            }
          el.style.transform = `translate(${x0.toFixed(1)}px, ${y0.toFixed(1)}px)`;
          el.style.width = `${(x1 - x0).toFixed(1)}px`;
          el.style.height = `${(y1 - y0).toFixed(1)}px`;
        }
      }
    }
    setLive(nowLive && rects.length > 0);
  });

  return (
    <>
      <group ref={stage} visible={false}>
        <sprite position={[0, 0, -3]} scale={34} renderOrder={5} raycast={() => null}>
          <spriteMaterial ref={halo} map={textures.glow} color="#ffe3b4" transparent opacity={0} depthTest={false} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
        </sprite>
        <group ref={tilt}>
          <group>
            <primitive object={book.root} />
          </group>
          <points geometry={dust} material={dustMat} frustumCulled={false} renderOrder={12} raycast={() => null} />
        </group>
      </group>
    </>
  );
}

/**
 * Shadow of a page (or the cover) that has lifted `turn` of the way off the
 * surface below: it reaches as far as the page still overhangs, and is gone
 * once the page stands upright.
 */
function shade(out: { set: (x: number, y: number) => unknown }, turn: number) {
  const angle = Math.PI * Math.min(1, Math.max(0, turn));
  const reach = Math.max(0, Math.cos(angle));
  out.set(reach, 0.55 * easeInOut(Math.min(1, reach * 1.6)));
}
