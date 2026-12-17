"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartIcon, ShoppingCartIcon, UserIcon } from "lucide-react";

import { routes } from "@/config/routes";
import { Avatar } from "@/features/account/components/avatar";
import { useAccount } from "@/features/account/hooks";
import { selectCartCount, useCartStore } from "@/features/cart/cart-store";
import { useWishlistStore } from "@/features/wishlist/wishlist-store";
import { cn } from "@/lib/utils";

function CountBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="absolute -top-2 -right-2.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-brand-accent px-1 text-[10px] leading-none font-semibold text-white ring-2 ring-white">
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function HeaderActions() {
  return (
    <Suspense fallback={<HeaderLinks pathname={null} />}>
      <HeaderLinksWithPathname />
    </Suspense>
  );
}

function HeaderLinksWithPathname() {
  return <HeaderLinks pathname={usePathname()} />;
}

function HeaderLinks({ pathname }: { pathname: string | null }) {
  const cartCount = useCartStore(selectCartCount);
  const wishlistCount = useWishlistStore((state) => state.ids.length);

  const { user } = useAccount();
  const firstName = (user?.full_name ?? user?.email ?? "").split(/[\s@]/)[0];

  const links = [
    { href: routes.wishlist, label: "Wishlist", Icon: HeartIcon, count: wishlistCount },
    { href: routes.cart, label: "My Cart", Icon: ShoppingCartIcon, count: cartCount },
    user
    ? { href: routes.account, label: firstName || "Account", Icon: UserIcon, count: 0, avatar: user }
    : { href: routes.login(), label: "Sign in", Icon: UserIcon, count: 0 },
  ];

  return (
    <nav aria-label="Account" className="flex items-center gap-0.5">
      {links.map(({ href, label, Icon, count, avatar }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex h-10 min-w-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-sm text-ink transition-colors hover:bg-surface md:h-11 md:min-w-11 md:px-4 2xl:h-14.5 2xl:min-w-14.5 2xl:px-6 2xl:text-base",
              active && "bg-surface text-brand",
            )}
          >
            <span className="relative">
              {avatar ? <Avatar user={avatar} className="size-7" /> : <Icon className="size-5" strokeWidth={1.75} />}
              <CountBadge count={count} />
            </span>
            <span className="hidden lg:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
