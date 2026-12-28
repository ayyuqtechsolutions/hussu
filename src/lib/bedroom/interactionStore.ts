import { BEDROOM_OBJECTS } from "@/config/bedroomObjects";
import { emitMascotEvent } from "@/lib/mascot/mascotEvents";
import type {
  BedroomObjectId,
  InteractionState,
  PanelInset,
} from "@/types/interaction";

/**
 * The bedroom's interaction state, shared between the 3D scene (hover, click,
 * camera) and the DOM (info panel). It lives outside React so both React
 * roots (the page and the canvas) can use the same instance.
 *
 * Selecting an object also emits its mascot event; clearing emits "idle".
 */
export interface InteractionStore {
  getState(): InteractionState;
  subscribe(listener: () => void): () => void;
  setEnabled(enabled: boolean): void;
  setHovered(id: BedroomObjectId | null): void;
  select(id: BedroomObjectId): void;
  clear(): void;
  setPanelInset(inset: PanelInset | null): void;
}

export function createInteractionStore(): InteractionStore {
  let state: InteractionState = {
    enabled: false,
    hoveredId: null,
    activeId: null,
    panelInset: null,
  };
  const listeners = new Set<() => void>();

  const set = (patch: Partial<InteractionState>) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  };

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setEnabled(enabled) {
      if (state.enabled === enabled) return;
      set({ enabled, hoveredId: enabled ? state.hoveredId : null });
    },
    setHovered(id) {
      if (!state.enabled || state.hoveredId === id) return;
      set({ hoveredId: id });
    },
    select(id) {
      if (!state.enabled || state.activeId === id) return;
      set({ activeId: id, hoveredId: null });
      const { event, anchors } = BEDROOM_OBJECTS[id].mascot;
      emitMascotEvent({ type: event, objectId: id, anchors });
    },
    clear() {
      if (state.activeId === null) return;
      set({ activeId: null });
      emitMascotEvent({ type: "idle" });
    },
    setPanelInset(inset) {
      const a = state.panelInset;
      if (a === inset || (a && inset && a.edge === inset.edge && a.size === inset.size)) return;
      set({ panelInset: inset });
    },
  };
}
