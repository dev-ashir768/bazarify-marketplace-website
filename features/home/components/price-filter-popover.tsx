"use client";

import { useState } from "react";
import { ChevronDownIcon } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

export type PriceRange = { min?: number; max?: number };

type PriceFilterPopoverProps = {
  bounds: { min: number; max: number };
  value: PriceRange;
  onApply: (value: PriceRange) => void;
  triggerClassName?: string;
};

const STEP = 100;
const format = (n: number) => n.toLocaleString("en-PK");
const parse = (text: string) => Number(text.replace(/[^\d]/g, "")) || 0;

export function PriceFilterPopover({ bounds, value, onApply, triggerClassName }: PriceFilterPopoverProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<[number, number]>([bounds.min, bounds.max]);
  const active = value.min !== undefined || value.max !== undefined;

  const clamp = (n: number) => Math.min(bounds.max, Math.max(bounds.min, n));

  const setSide = (index: 0 | 1, next: number) =>
    setDraft(([lo, hi]) => (index === 0 ? [clamp(Math.min(next, hi)), hi] : [lo, clamp(Math.max(next, lo))]));

  const apply = () => {
    const [lo, hi] = draft;
    onApply({
      min: lo > bounds.min ? lo : undefined,
      max: hi < bounds.max ? hi : undefined,
    });
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft([value.min ?? bounds.min, value.max ?? bounds.max]);
        setOpen(next);
      }}
    >
      <PopoverTrigger className={cn(triggerClassName, active && "text-brand")}>
        Price
        <ChevronDownIcon className={cn("size-4 transition-transform md:size-5.5", open && "rotate-180")} />
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={10}
        className="w-[min(320px,calc(100vw-2rem))] gap-5 rounded-[20px] bg-white p-5 shadow-[0_8px_30px_rgba(10,6,18,0.12)] ring-0"
      >
        <Slider
          aria-label="Price range"
          min={bounds.min}
          max={bounds.max}
          step={STEP}
          value={draft}
          onValueChange={(next) => {
            if (Array.isArray(next)) setDraft([next[0], next[1]]);
          }}
          className="px-1 py-2 **:data-[slot=slider-range]:bg-brand **:data-[slot=slider-thumb]:size-7 **:data-[slot=slider-thumb]:border- **:data-[slot=slider-thumb]:bg-brand **:data-[slot=slider-thumb]:ring-brand/20 **:data-[slot=slider-track]:h-0.5 **:data-[slot=slider-track]:bg-brand/25 cursor-grab"
        />

        <div className="flex items-center gap-3">
          <PriceInput label="Minimum price" value={draft[0]} onCommit={(n) => setSide(0, n)} />
          <span className="text-sm text-ink-muted">to</span>
          <PriceInput label="Maximum price" value={draft[1]} onCommit={(n) => setSide(1, n)} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setDraft([bounds.min, bounds.max])}
            className="inline-flex h-14.5 items-center justify-center md:rounded-lg rounded-md bg-surface hover:bg-surface/70 px-6 text-base font-medium text-ink"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={apply}
            className="inline-flex h-14.5 items-center justify-center md:rounded-lg rounded-md bg-brand px-6 text-base font-medium text-white"
          >
            Done
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function PriceInput({ label, value, onCommit }: { label: string; value: number; onCommit: (n: number) => void }) {
  const [text, setText] = useState<string | null>(null);

  const commit = () => {
    if (text !== null) onCommit(parse(text));
    setText(null);
  };

  return (
    <input
      aria-label={label}
      inputMode="numeric"
      value={text ?? format(value)}
      onChange={(e) => setText(e.target.value.replace(/[^\d]/g, ""))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commit();
        }
      }}

      className="h-12 w-full min-w-0 md:rounded-lg rounded-md border border-ink/25 text-center text-base text-ink outline-none transition-colors focus:border-brand"
    />
  );
}
