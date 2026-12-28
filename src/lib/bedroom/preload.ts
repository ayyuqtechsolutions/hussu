/**
 * The 3D scene is a separate chunk. Importing it also starts the GLB download
 * (see BedroomModel), so calling this early makes the later transition instant.
 */
export const loadBedroomScene = () =>
  import("@/components/bedroom/BedroomScene");

/** Respect data-saver: prefetch is skipped, the scene still loads on the first scroll. */
export function canPrefetch(): boolean {
  if (typeof navigator === "undefined") return false;
  const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !c?.saveData;
}
