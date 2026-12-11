"use client";

import { MinusIcon, PlusIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type QuantityStepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
};

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  size = "md",
  className,
}: QuantityStepperProps) {
  const btn = cn(
    "grid place-items-center rounded-lg transition-colors hover:bg-white disabled:cursor-not-allowed",
    {
      sm: "size-6 hover:bg-transparent hover:text-brand",
      md: "size-9",
      lg: "size-11 rounded-full",
    }[size],
  );
  return (
    <div
      className={cn(
        "inline-flex items-center justify-center gap-1 md:rounded-lg rounded-md bg-surface p-1",
        {
          sm: "h-9 gap-2.5 rounded-lg px-2.5 2xl:h-10.5 2xl:gap-3 2xl:rounded-[10px] 2xl:px-3 sm:w-auto w-full",
          md: "h-11 xl:h-12 sm:w-auto w-full",
          lg: "h-14.5 gap-2 px-2 sm:w-auto w-full",
        }[size],
        className,
      )}
    >
      <button type="button" aria-label="Decrease quantity" className={btn} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <MinusIcon className="size-4" />
      </button>
      <output aria-live="polite" className={cn("min-w-6 text-center text-sm font-medium", size === "sm" && "min-w-3 2xl:text-base", size === "lg" && "2xl:text-lg")}>
        {value}
      </output>
      <button type="button" aria-label="Increase quantity" className={btn} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <PlusIcon className="size-4" />
      </button>
    </div>
  );
}
