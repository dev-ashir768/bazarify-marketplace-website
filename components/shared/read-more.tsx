"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type ReadMoreProps = {
  text: string;
  lines?: number;
  className?: string;
  fadeFrom?: string;
};

export function ReadMore({ text, lines = 3, className, fadeFrom = "from-white" }: ReadMoreProps) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const contentRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;

    const measure = () => {
      const styles = getComputedStyle(el);
      const lineHeight = Number.parseFloat(styles.lineHeight);
      if (!Number.isFinite(lineHeight) || lineHeight <= 0) return;

      const prev = {
        display: el.style.display,
        orient: el.style.webkitBoxOrient,
        clamp: el.style.webkitLineClamp,
        overflow: el.style.overflow,
      };
      el.style.display = "block";
      el.style.webkitBoxOrient = "";
      el.style.webkitLineClamp = "unset";
      el.style.overflow = "visible";
      const fullHeight = el.scrollHeight;
      el.style.display = prev.display;
      el.style.webkitBoxOrient = prev.orient;
      el.style.webkitLineClamp = prev.clamp;
      el.style.overflow = prev.overflow;

      setOverflows(fullHeight > lineHeight * lines + 1);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text, lines, expanded]);

  return (
    <div className={cn(className)}>
      <div className="relative">
        <p
          ref={contentRef}
          className={cn("wrap-break-word transition-all duration-300 ease-out", expanded && "animate-in fade-in-0")}
          style={
            expanded
              ? undefined
              : {
                  display: "-webkit-box",
                  WebkitBoxOrient: "vertical",
                  WebkitLineClamp: lines,
                  overflow: "hidden",
                }
          }
        >
          {text}
        </p>

        {overflows && !expanded && (
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-linear-to-t to-transparent",
              fadeFrom,
            )}
          />
        )}
      </div>

      {overflows && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1.5 text-sm font-semibold text-brand transition-colors hover:text-brand/80"
        >
          {expanded ? "Read less" : "Read more"}
        </button>
      )}
    </div>
  );
}
