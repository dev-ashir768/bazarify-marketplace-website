import { ImageOffIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Shown when a product has no usable photo (the vendor removed it, or it failed our checks). */
export function NoImage({ className, label = "No image" }: { className?: string; label?: string }) {
  return (
    <div
      role="img"
      aria-label="No image available"
      className={cn("flex size-full flex-col items-center justify-center gap-1.5 bg-surface text-ink-muted", className)}
    >
      <ImageOffIcon className="size-7 opacity-60" aria-hidden />
      <span className="text-xs">{label}</span>
    </div>
  );
}
