import { discountPercent, formatPrice, savings } from "@/lib/format";
import { cn } from "@/lib/utils";

type PriceProps = { price: number; compareAtPrice?: number; className?: string };

export function DiscountBadge({ price, compareAtPrice, className }: PriceProps) {
  const percent = discountPercent(price, compareAtPrice);
  if (!percent) return null;
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-full bg-sale-soft px-3 font-semibold text-sale text-sm",
        className,
      )}
    >
      -{percent}%
    </span>
  );
}

export function SavingsPill({ price, compareAtPrice, className }: PriceProps) {
  const amount = savings(price, compareAtPrice);
  if (!amount) return null;
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-full bg-success-soft px-3 font-semibold text-success text-sm",
        className,
      )}
    >
      You save {formatPrice(amount)}
    </span>
  );
}
