"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";

interface RotatableBookcaseProps {
  children: ReactNode;
}

const DEFAULT_ROT = { x: 2, y: -5 };

/**
 * Interactive 3D wooden bookcase wrapper.
 * Drag horizontally or vertically (or use the nudge buttons) to rotate the
 * entire bookcase in 3D space. Ignores tiny drags (<6px) so clicking books
 * or shelf badges works seamlessly.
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
    // Let links/buttons still receive clicks; only start rotating after >6px movement.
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
        y: clamp(d.baseY + dx * 0.09, -22, 22),
        x: clamp(d.baseX - dy * 0.06, -10, 12),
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

  const nudgeY = (delta: number) => setRot((r) => ({ ...r, y: clamp(r.y + delta, -22, 22) }));
  const isDefault = rot.x === DEFAULT_ROT.x && rot.y === DEFAULT_ROT.y;

  return (
    <div>
      {/* 3D Rotation controls */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="label">Drag the bookcase to rotate in 3D</p>
        <div className="flex items-center gap-1.5" role="group" aria-label="3D shelf rotation">
          <button
            type="button"
            onClick={() => nudgeY(-8)}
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
            onClick={() => nudgeY(8)}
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
        style={{ perspective: "1800px", perspectiveOrigin: "50% 42%" }}
        className={[
          "py-2 select-none",
          isDragging ? "cursor-grabbing" : "cursor-grab",
        ].join(" ")}
      >
        {/* 3D Cabinet Assembly */}
        <div
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`,
            transition: isDragging ? "none" : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
            borderColor: "#3a271b",
            backgroundColor: "#140e0a",
            boxShadow: "0 28px 60px -18px rgba(0,0,0,0.7)",
          }}
          className="relative rounded-lg border-[10px]"
        >
          {/* 3D Outer Left Walnut Cabinet Side */}
          <div
            aria-hidden="true"
            style={{
              width: "56px",
              top: "-10px",
              bottom: "-10px",
              left: "-10px",
              transformOrigin: "left center",
              transform: "rotateY(-90deg)",
              background: "linear-gradient(90deg, #1d130d 0%, #3d2a1d 55%, #523928 100%)",
            }}
            className="pointer-events-none absolute"
          />
          {/* 3D Outer Right Walnut Cabinet Side */}
          <div
            aria-hidden="true"
            style={{
              width: "56px",
              top: "-10px",
              bottom: "-10px",
              right: "-10px",
              transformOrigin: "right center",
              transform: "rotateY(90deg)",
              background: "linear-gradient(270deg, #1d130d 0%, #3d2a1d 55%, #523928 100%)",
            }}
            className="pointer-events-none absolute"
          />
          {/* 3D Outer Top Walnut Crown */}
          <div
            aria-hidden="true"
            style={{
              height: "56px",
              left: "-10px",
              right: "-10px",
              top: "-10px",
              transformOrigin: "top center",
              transform: "rotateX(90deg)",
              background: "linear-gradient(180deg, #251911 0%, #563d2c 100%)",
            }}
            className="pointer-events-none absolute"
          />

          {/* Shelf rows */}
          <div style={{ transformStyle: "preserve-3d" }}>{children}</div>
        </div>
      </div>
    </div>
  );
}
