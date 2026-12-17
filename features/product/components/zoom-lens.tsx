"use client";

import { useState, type PointerEvent, type ReactNode } from "react";

import { cn } from "@/lib/utils";

type ZoomLensProps = {
  /** Image shown magnified while the mouse hovers. */
  src: string;
  children: ReactNode;
  /** How many times the photo is enlarged. */
  zoom?: number;
  className?: string;
};

/**
 * Hover magnifier for product photos. Mouse only (touch keeps swiping the
 * carousel); the overlay never takes pointer events so dragging still works.
 */
export function ZoomLens({ src, children, zoom = 2.5, className }: ZoomLensProps) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.buttons !== 0) {
      setPos(null);
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((event.clientX - box.left) / box.width) * 100));
    const y = Math.min(100, Math.max(0, ((event.clientY - box.top) / box.height) * 100));
    setPos({ x, y });
  };

  return (
    <div
      className={cn("relative", pos && "cursor-zoom-in", className)}
      onPointerMove={move}
      onPointerLeave={() => setPos(null)}
      onPointerDown={() => setPos(null)}
    >
      {children}
      {pos && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-[5] overflow-hidden bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt=""
            draggable={false}
            className="size-full object-contain mix-blend-multiply"
            style={{ transform: `scale(${zoom})`, transformOrigin: `${pos.x}% ${pos.y}%` }}
          />
        </div>
      )}
    </div>
  );
}
