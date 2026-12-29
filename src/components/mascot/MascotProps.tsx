"use client";

import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import { Box3, Group, Mesh, Vector3, type Object3D } from "three";
import { MASCOT as M } from "@/config/mascot";
import { WARDROBE_DOORS } from "@/config/bedroomObjects";
import { useInteraction } from "@/hooks/useInteraction";
import type { InteractionStore } from "@/lib/bedroom/interactionStore";
import { createOutfits, createPen, createScreenplay, createTextbook, disposeTree } from "@/lib/mascot/props";
import { mascotWorld } from "@/lib/mascot/world";
import { prefersReducedMotion } from "@/lib/motion";
import type { BedroomObjectRegistry } from "@/types/bedroom";

/** The parts of a notebook that are its pen: everything small lying on it. */
function findPen(notebook: Object3D | undefined): Object3D[] {
  const pen: Object3D[] = [];
  const box = new Box3();
  notebook?.traverse((o) => {
    if ((o as Mesh).isMesh && box.setFromObject(o).getSize(new Vector3()).length() < 0.16) pen.push(o);
  });
  return pen;
}

/**
 * The things added to the room for the mascot. On the free front edge of the
 * PC desk: a screenplay with a pen, a small film camera, a textbook. Inside
 * the wardrobe: cartoon clothes, seen only while its doors are open. They are
 * additions; nothing that belongs to the room is moved or changed, and none
 * of them can be hovered or clicked.
 */
export function MascotProps({ registry, store }: { registry: BedroomObjectRegistry; store: InteractionStore }) {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const active = useInteraction(store, (s) => s.activeId);

  const desk = useMemo(() => {
    const root = new Group();
    const y = M.room.deskHeight;
    const D = M.deskProps;

    const script = createScreenplay();
    script.position.set(D.screenplay.x, y, D.screenplay.z);
    script.rotation.y = -Math.PI / 2; // facing the chair
    const pen = createPen();
    pen.position.set(D.screenplay.x + 0.055, y + 0.019, D.screenplay.z + 0.01);
    pen.rotation.x = Math.PI / 2;
    const book = createTextbook();
    book.open(0);
    book.root.position.set(D.textbook.x + 0.075, y + 0.002, D.textbook.z);
    book.root.rotation.y = Math.PI;

    // The camera is a small copy of the film camera from the creative desk; it shares its geometry.
    const camera = new Group();
    const source = registry.get("SCRIPT_FILM_CAMERA");
    if (source) {
      const copy = source.clone(true);
      copy.position.set(0, 0, 0);
      copy.traverse((o) => {
        o.name = "";
        o.userData = {};
        if ((o as Mesh).isMesh) (o as Mesh).raycast = () => {};
      });
      camera.add(copy);
      camera.scale.setScalar(D.camera.scale);
      camera.position.set(D.camera.x, y, D.camera.z);
    }
    root.add(script, pen, book.root, camera);
    return { root, pen, book: book.root, own: [script, pen, book.root] };
  }, [registry]);

  // The pens that already lie on the study notebook and the creative desk's notebook.
  const pens = useMemo(
    () => ({ study: findPen(registry.get("STUDY_NOTEBOOK_OPEN")), script: findPen(registry.get("SCRIPT_NOTEBOOK")) }),
    [registry],
  );

  const outfits = useMemo(() => {
    const o = createOutfits();
    o.root.position.set(-2.04, 1.875, -1.815);
    o.show(0, 0);
    return o;
  }, []);

  useEffect(() => {
    const redraw = () => {
      const { pen } = mascotWorld.holding;
      desk.pen.visible = pen !== "desk";
      pens.study.forEach((o) => (o.visible = pen !== "study"));
      pens.script.forEach((o) => (o.visible = pen !== "script"));
      desk.book.visible = !mascotWorld.holding.textbook;
      gl.shadowMap.needsUpdate = true;
      invalidate();
    };
    mascotWorld.redrawRoom = redraw;
    redraw();
    return () => {
      mascotWorld.redrawRoom = () => {};
    };
  }, [desk, pens, gl, invalidate]);
  useEffect(() => () => desk.own.forEach(disposeTree), [desk]);
  useEffect(() => () => disposeTree(outfits.root), [outfits]);

  // The clothes follow the doors: they spring out once these have opened, and
  // tuck themselves away before they shut.
  useEffect(() => {
    if (active !== "wardrobe") return;
    const door = registry.get(WARDROBE_DOORS.right);
    if (!door) return;
    const shut = door.quaternion.clone();
    const state = { k: 0 };
    const draw = () => {
      outfits.show(state.k, performance.now() / 1000);
      invalidate();
    };
    const quick = prefersReducedMotion();
    let tween: gsap.core.Tween | null = null;
    const wait = () => {
      if (tween || door.quaternion.angleTo(shut) < 0.75) return;
      tween = gsap.to(state, { k: 1, duration: quick ? 0.01 : 1.7, ease: "none", onUpdate: draw });
      gsap.ticker.remove(wait);
    };
    gsap.ticker.add(wait);
    return () => {
      gsap.ticker.remove(wait);
      tween?.kill();
      if (state.k > 0) gsap.to(state, { k: 0, duration: quick ? 0.01 : 0.3, ease: "none", onUpdate: draw, onComplete: draw });
    };
  }, [active, registry, outfits, invalidate]);

  return (
    <>
      <primitive object={desk.root} />
      <primitive object={outfits.root} />
    </>
  );
}
