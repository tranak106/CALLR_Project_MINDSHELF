"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";

interface RotatableBookcaseProps {
  children: ReactNode;
}

const DEFAULT_ROT = { x: 3, y: -6 };
const CABINET_DEPTH_PX = 136;

/**
 * Interactive deep 3D wooden bookcase wrapper.
 * Drag horizontally or vertically (or use the nudge buttons) to rotate the
 * entire bookcase in 3D space and inspect the deep walnut walls and book depth.
 */
export function RotatableBookcase({ children }: RotatableBookcaseProps) {
  const [rot, setRot] = useState(DEFAULT_ROT);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    baseX: number;
    baseY: number;
    moved: boolean;
  } | null>(null);

  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseX: rot.x,
      baseY: rot.y,
      moved: false,
    };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) > 6) {
      d.moved = true;
      setIsDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (d.moved) {
      setRot({
        y: clamp(d.baseY + dx * 0.09, -24, 24),
        x: clamp(d.baseX - dy * 0.06, -12, 14),
      });
    }
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (d.moved && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setIsDragging(false);
  };

  const nudgeY = (delta: number) => setRot((r) => ({ ...r, y: clamp(r.y + delta, -24, 24) }));
  const isDefault = rot.x === DEFAULT_ROT.x && rot.y === DEFAULT_ROT.y;

  return (
    <div>
      {/* Compact 3D rotation bar */}
      <div className="relative z-30 mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="label">Drag the bookcase to rotate in 3D · Hover a book to pull it out</p>
        <div className="flex items-center gap-1.5" role="group" aria-label="3D shelf rotation">
          <button
            type="button"
            onClick={() => nudgeY(-9)}
            aria-label="Rotate shelf left"
            className="label rounded-full border border-rule-strong bg-panel px-3 py-1 text-ink hover:border-ink"
          >
            ⟲ Left
          </button>
          <button
            type="button"
            onClick={() => setRot(DEFAULT_ROT)}
            disabled={isDefault}
            className="label rounded-full border border-rule-strong bg-panel px-3 py-1 text-ink hover:border-ink disabled:opacity-45"
          >
            Reset 3D
          </button>
          <button
            type="button"
            onClick={() => nudgeY(9)}
            aria-label="Rotate shelf right"
            className="label rounded-full border border-rule-strong bg-panel px-3 py-1 text-ink hover:border-ink"
          >
            Right ⟳
          </button>
        </div>
      </div>

      {/* 3D Perspective Stage */}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{ perspective: "2000px", perspectiveOrigin: "50% 44%" }}
        className={["py-1 select-none", isDragging ? "cursor-grabbing" : "cursor-grab"].join(" ")}
      >
        {/* Deep 3D Walnut Cabinet Assembly */}
        <div
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`,
            transition: isDragging ? "none" : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
            borderColor: "#3c281c",
            backgroundColor: "#0e0906",
            boxShadow: "0 30px 64px -18px rgba(0,0,0,0.75)",
          }}
          className="relative rounded-md border-[10px]"
        >
          {/* Deep 3D Recessed Back Wall */}
          <div
            aria-hidden="true"
            style={{
              inset: "-10px",
              transform: `translateZ(-${CABINET_DEPTH_PX}px)`,
              background: "linear-gradient(180deg, #090604 0%, #140d09 100%)",
            }}
            className="pointer-events-none absolute"
          />

          {/* Deep 3D Outer Left Walnut Side Panel (extends backward into -Z) */}
          <div
            aria-hidden="true"
            style={{
              width: `${CABINET_DEPTH_PX}px`,
              top: "-10px",
              bottom: "-10px",
              left: "-10px",
              transformOrigin: "left center",
              transform: "rotateY(90deg)",
              background: "linear-gradient(90deg, #553b2a 0%, #3a271b 55%, #1b110b 100%)",
              boxShadow: "inset 0 0 24px rgba(0,0,0,0.65)",
            }}
            className="pointer-events-none absolute"
          />

          {/* Deep 3D Outer Right Walnut Side Panel (extends backward into -Z) */}
          <div
            aria-hidden="true"
            style={{
              width: `${CABINET_DEPTH_PX}px`,
              top: "-10px",
              bottom: "-10px",
              right: "-10px",
              transformOrigin: "right center",
              transform: "rotateY(-90deg)",
              background: "linear-gradient(270deg, #553b2a 0%, #3a271b 55%, #1b110b 100%)",
              boxShadow: "inset 0 0 24px rgba(0,0,0,0.65)",
            }}
            className="pointer-events-none absolute"
          />

          {/* Deep 3D Outer Top Walnut Crown (extends backward into -Z) */}
          <div
            aria-hidden="true"
            style={{
              height: `${CABINET_DEPTH_PX}px`,
              left: "-10px",
              right: "-10px",
              top: "-10px",
              transformOrigin: "top center",
              transform: "rotateX(90deg)",
              background: "linear-gradient(180deg, #5b402e 0%, #1f140d 100%)",
            }}
            className="pointer-events-none absolute"
          />

          {/* Deep 3D Outer Bottom Walnut Base (extends backward into -Z) */}
          <div
            aria-hidden="true"
            style={{
              height: `${CABINET_DEPTH_PX}px`,
              left: "-10px",
              right: "-10px",
              bottom: "-10px",
              transformOrigin: "bottom center",
              transform: "rotateX(-90deg)",
              background: "linear-gradient(0deg, #3d291c 0%, #170f0a 100%)",
            }}
            className="pointer-events-none absolute"
          />

          {/* Shelf stages */}
          <div style={{ transformStyle: "preserve-3d" }}>{children}</div>
        </div>
      </div>
    </div>
  );
}
