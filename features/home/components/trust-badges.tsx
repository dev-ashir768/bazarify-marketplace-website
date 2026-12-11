import { BadgeCheckIcon, TagIcon, TruckIcon, type LucideIcon } from "lucide-react";

const items: { title: string; text: string; Icon: LucideIcon }[] = [
  { title: "Verified Sellers", text: "Every store is checked.", Icon: BadgeCheckIcon },
  { title: "Best Price Promise", text: "No hidden charges.", Icon: TagIcon },
  { title: "Fast Delivery", text: "Delivered to your doorstep.", Icon: TruckIcon },
];

export function TrustBadges() {
  return (
    <ul className="grid grid-cols-3 gap-4 xl:gap-6">
      {items.map(({ title, text, Icon }) => (
        <li
          key={title}
          className="flex flex-col items-center justify-start 2xl:gap-2 gap-4 md:rounded-2xl rounded-xl bg-surface text-center sm:flex-row sm:text-left xl:min-h-30 p-3 2xl:p-4"
        >
          <span className="grid shrink-0 place-items-center rounded-lg bg-[#fcfcfc] text-brand h-16 w-16 2xl:w-18">
            <Icon className="size-8 xl:size-10" strokeWidth={1.5} />
          </span>
          <span className="w-full">
            <span className="block text-xs leading-tight font-semibold text-ink sm:text-sm xl:text-lg mb-1">{title}</span>
            <span className="hidden text-xs text-ink-muted sm:block xl:text-base">{text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
