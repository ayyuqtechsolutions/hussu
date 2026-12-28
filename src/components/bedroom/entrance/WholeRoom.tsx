"use client";

import { useMemo, type ReactNode, type RefObject } from "react";
import { Vector3, type Group } from "three";

interface Props {
  /** Centre of the room (world space, at rest). Rotation and scale happen around it. */
  center: Vector3;
  /** The one object the arrival sequence animates. */
  pivot: RefObject<Group | null>;
  children: ReactNode;
}

/**
 * Wraps the complete bedroom GLB in a single rigid container:
 *
 *   pivot  (at the room's centre: the only node that is ever animated)
 *     └ offset  (moves the room back by its centre, so at rest the two cancel)
 *         └ the GLB scene, exactly as loaded
 *
 * At rest pivot + offset are an identity transform, so the room sits exactly
 * where it always has. The model's own hierarchy, transforms, geometry and
 * materials are never touched, which is what guarantees that the bed,
 * desks, wardrobe and everything else move together as one object.
 *
 * The vectors are memoised so a re-render never resets an animation in
 * progress (React Three Fiber only re-applies props that change).
 */
export function WholeRoom({ center, pivot, children }: Props) {
  const home = useMemo(() => center.clone(), [center]);
  const offset = useMemo(() => center.clone().negate(), [center]);
  return (
    <group ref={pivot} name="__WHOLE_ROOM_PIVOT" position={home}>
      <group name="__WHOLE_ROOM_OFFSET" position={offset}>
        {children}
      </group>
    </group>
  );
}
