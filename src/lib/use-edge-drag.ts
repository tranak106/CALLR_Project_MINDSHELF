"use client";

import {
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from "react";
import {
  EDGE_GAP,
  parsePosition,
  positionFromPixels,
  snapToEdge,
  type FloatPosition,
} from "./edge-position";

// Moving less than this still counts as a click, so a shaky tap works.
const DRAG_THRESHOLD = 6;

interface Grab {
  pointerId: number;
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
  moved: boolean;
}

const viewportSize = () => ({
  width: document.documentElement.clientWidth,
  height: document.documentElement.clientHeight,
});

// Only this button writes its position, so there is nothing to listen for.
const subscribe = () => () => {};

function readSaved(storageKey: string) {
  try {
    return window.localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

/**
 * Lets a fixed button be dragged with a mouse, pen or finger. It follows the
 * pointer, then slides to the nearest screen edge on release, and the spot is
 * remembered under `storageKey`.
 */
export function useEdgeDrag(storageKey: string, initial: FloatPosition) {
  const saved = useSyncExternalStore(
    subscribe,
    () => readSaved(storageKey),
    () => null,
  );
  const savedPosition = useMemo(() => parsePosition(saved), [saved]);
  const [moved, setMoved] = useState<FloatPosition | null>(null);
  const position = moved ?? savedPosition ?? initial;
  const [phase, setPhase] = useState<"idle" | "dragging" | "settling">("idle");
  const grabRef = useRef<Grab | null>(null);
  const suppressClickRef = useRef(false);

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    grabRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      moved: false,
    };
    suppressClickRef.current = false;
    // Keeps the drag alive when the pointer passes over a lesson iframe.
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const grab = grabRef.current;
    if (!grab || grab.pointerId !== event.pointerId) return;
    if (!grab.moved) {
      const distance = Math.hypot(event.clientX - grab.startX, event.clientY - grab.startY);
      if (distance < DRAG_THRESHOLD) return;
      grab.moved = true;
      setPhase("dragging");
    }
    setMoved(
      positionFromPixels(
        event.clientX - grab.offsetX,
        event.clientY - grab.offsetY,
        viewportSize(),
        event.currentTarget.getBoundingClientRect(),
      ),
    );
  };

  const endDrag = (event: PointerEvent<HTMLElement>) => {
    const grab = grabRef.current;
    if (!grab || grab.pointerId !== event.pointerId) return;
    grabRef.current = null;
    if (!grab.moved) return;

    suppressClickRef.current = true;
    const settled = snapToEdge(
      position,
      viewportSize(),
      event.currentTarget.getBoundingClientRect(),
    );
    setMoved(settled);
    setPhase("settling");
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(settled));
    } catch {}
  };

  // Letting go after a drag also fires a click, which must not press the
  // button. Keyboard presses have detail 0 and always go through.
  const onClickCapture = (event: MouseEvent<HTMLElement>) => {
    if (!suppressClickRef.current || event.detail === 0) return;
    suppressClickRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const style: CSSProperties = {
    left: `calc(${EDGE_GAP}px + (100% - ${EDGE_GAP * 2}px) * ${position.x})`,
    top: `calc(${EDGE_GAP}px + (100% - ${EDGE_GAP * 2}px) * ${position.y})`,
    translate: `${-position.x * 100}% ${-position.y * 100}%`,
  };

  return {
    phase,
    dragProps: {
      style,
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onClickCapture,
    },
  };
}
