"use client";

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { fold } from "./page-fold";
import styles from "./JourneyDiary.module.css";

const DURATION = 950;

export interface FlipBookHandle {
  turn: (step: 1 | -1) => void;
}

interface Turning {
  /** The sheet between spread i and spread i + 1. */
  i: number;
  step: 1 | -1;
}

/**
 * A two-page book. Every page stays mounted; turning only changes styles, so
 * whatever is on a page moves with the paper and typed text is never lost.
 */
export function FlipBook({
  spreads, spread, onSpread, ref,
}: {
  spreads: [ReactNode, ReactNode][];
  spread: number;
  onSpread: (next: number) => void;
  ref?: Ref<FlipBookHandle>;
}) {
  const book = useRef<HTMLDivElement>(null);
  const pages = useRef<(HTMLDivElement | null)[]>([]);
  const shadeFront = useRef<HTMLDivElement>(null);
  const shadeBack = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const frame = useRef(0);
  const [turning, setTurning] = useState<Turning | null>(null);
  const busy = useRef(false);
  const last = spreads.length - 1;

  const draw = useCallback((t: number, i: number) => {
    progress.current = t;
    const front = pages.current[2 * i + 1];
    const back = pages.current[2 * i + 2];
    if (!front || !back || !shadeFront.current || !shadeBack.current) return;
    const w = front.offsetWidth;
    const h = front.offsetHeight;
    const g = fold(t, w, h);
    const lift = Math.sin(Math.PI * t);
    front.style.clipPath = g.front;
    back.style.clipPath = g.back;
    back.style.transform = g.backTransform;

    // Shadow cast on the page underneath, just beyond the fold.
    const s = shadeFront.current.style;
    s.clipPath = "none";
    s.background = `linear-gradient(${g.shade.angle}deg, transparent ${g.shade.at}px, rgb(40 24 12 / ${0.34 * lift}) ${g.shade.at}px, transparent ${g.shade.at + 70}px)`;

    // Light and dark on the curled flap. It shares the back page's shape.
    const b = shadeBack.current.style;
    b.clipPath = g.back;
    b.transform = g.backTransform;
    // In the back page's own coordinates the fold is mirrored.
    b.background = `linear-gradient(${-g.shade.angle}deg, transparent ${g.shade.at - 90}px, rgb(255 255 255 / ${0.55 * lift}) ${g.shade.at - 30}px, rgb(40 24 12 / ${0.28 * lift}) ${g.shade.at}px, transparent ${g.shade.at}px)`;
  }, []);

  const finish = useCallback((turn: Turning, completed: boolean) => {
    busy.current = false;
    setTurning(null);
    if (completed) onSpread(turn.step === 1 ? turn.i + 1 : turn.i);
  }, [onSpread]);

  /** Animate from the current position to flat on one side or the other. */
  const settle = useCallback((turn: Turning, completed: boolean) => {
    const from = progress.current;
    const to = (turn.step === 1) === completed ? 1 : 0;
    const time = DURATION * Math.max(0.35, Math.abs(to - from));
    const start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / time);
      const eased = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      draw(from + (to - from) * eased, turn.i);
      if (k < 1) frame.current = requestAnimationFrame(tick);
      else finish(turn, completed);
    };
    frame.current = requestAnimationFrame(tick);
  }, [draw, finish]);

  const begin = useCallback((step: 1 | -1): Turning | null => {
    const i = step === 1 ? spread : spread - 1;
    if (busy.current || i < 0 || i >= last) return null;
    busy.current = true;
    progress.current = step === 1 ? 0.001 : 1;
    const turn = { i, step };
    setTurning(turn);
    return turn;
  }, [spread, last]);

  useImperativeHandle(ref, () => ({
    turn(step) {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        onSpread(Math.min(last, Math.max(0, spread + step)));
        return;
      }
      const turn = begin(step);
      if (turn) frame.current = requestAnimationFrame(() => settle(turn, true));
    },
  }), [begin, settle, onSpread, spread, last]);

  // Position the moving sheet before the browser paints it.
  useLayoutEffect(() => {
    if (turning) draw(progress.current, turning.i);
  }, [turning, draw]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  /** Drag a bottom corner; a plain click turns the page too. */
  const grab = (down: React.PointerEvent<HTMLDivElement>) => {
    const step = down.currentTarget.dataset.step === "1" ? 1 : -1;
    const turn = begin(step);
    const box = book.current?.getBoundingClientRect();
    if (!turn || !box) return;
    const half = box.width / 2;
    let moved = false;
    let at = progress.current;
    const move = (e: PointerEvent) => {
      moved ||= Math.abs(e.clientX - down.clientX) > 6;
      if (!moved) return;
      const x = Math.min(1, Math.max(-1, (e.clientX - box.left - half) / half));
      at = Math.acos(x) / Math.PI;
      draw(at, turn.i);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      settle(turn, !moved || (step === 1 ? at > 0.4 : at < 0.6));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  // Which pages are on show: page 2n is the left of spread n, 2n + 1 its right.
  const view = (n: number): { className: string; hidden: boolean; z: number } => {
    const s = Math.floor(n / 2);
    const isLeft = n % 2 === 0;
    const side = isLeft ? styles.left : styles.right;
    if (turning) {
      const { i } = turning;
      if (n === 2 * i + 1) return { className: `${styles.right} ${styles.lifting}`, hidden: false, z: 3 };
      if (n === 2 * i + 2) return { className: `${styles.right} ${styles.flap}`, hidden: false, z: 5 };
      if (n === 2 * i || n === 2 * i + 3) return { className: side, hidden: false, z: 1 };
      return { className: side, hidden: true, z: 0 };
    }
    return { className: side, hidden: s !== spread, z: 1 };
  };

  return (
    <div className={styles.book}>
      <div ref={book} className={styles.spreadArea}>
        {spreads.flat().map((content, n) => {
          const v = view(n);
          return (
            <div
              key={n}
              ref={(el) => { pages.current[n] = el; }}
              className={`${styles.page} ${v.className}`}
              style={v.hidden ? { visibility: "hidden", zIndex: 0 } : { zIndex: v.z, cursor: (n % 2 ? spread < last : spread > 0) ? "pointer" : undefined }}
              inert={v.hidden || turning !== null}
              // React keeps the element; drop the fold styles once it is flat again.
              data-flat={turning && (n === 2 * turning.i + 1 || n === 2 * turning.i + 2) ? undefined : ""}
            >
              {content}
            </div>
          );
        })}
        <div ref={shadeFront} className={`${styles.shade} ${styles.right}`} style={{ zIndex: 2, display: turning ? "block" : "none" }} />
        <div ref={shadeBack} className={`${styles.shade} ${styles.right} ${styles.flap}`} style={{ zIndex: 6, display: turning ? "block" : "none" }} />
        {spread > 0 && <div className={`${styles.corner} ${styles.cornerLeft}`} data-step="-1" onPointerDown={grab} title="Drag to turn back" />}
        {spread < last && <div className={`${styles.corner} ${styles.cornerRight}`} data-step="1" onPointerDown={grab} title="Drag to turn the page" />}
      </div>
    </div>
  );
}
