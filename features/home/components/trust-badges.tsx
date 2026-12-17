import { BadgeCheckIcon, TagIcon, TruckIcon, type LucideIcon } from "lucide-react";

const items: { title: string; text: string; Icon: LucideIcon }[] = [
  { title: "Verified Sellers", text: "Every store is checked.", Icon: BadgeCheckIcon },
  { title: "Best Price Promise", text: "No hidden charges.", Icon: TagIcon },
  { title: "Fast Delivery", text: "Delivered to your doorstep.", Icon: TruckIcon },
];

export function TrustBadges() {
  return (
    <ul className="grid grid-cols-3 gap-3 2xl:gap-6">
      {items.map(({ title, text, Icon }) => (
        <li
          key={title}
          className="flex flex-col items-center justify-start gap-2 rounded-xl bg-surface p-3 text-center sm:flex-row sm:gap-3 sm:text-left md:rounded-2xl 2xl:min-h-30 2xl:gap-4 2xl:p-4"
        >
          <span className="grid shrink-0 place-items-center rounded-lg bg-[#fcfcfc] text-brand size-11 xl:size-12 2xl:size-16">
            <Icon className="size-6 xl:size-7 2xl:size-10" strokeWidth={1.5} />
          </span>
          <span className="w-full">
            <span className="block mb-0.5 text-xs leading-tight font-semibold text-ink sm:text-sm 2xl:mb-1 2xl:text-lg">{title}</span>
            <span className="hidden text-xs text-ink-muted sm:block 2xl:text-base">{text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
