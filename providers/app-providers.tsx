import { WishlistSync } from "@/features/wishlist/wishlist-sync";

import { QueryProvider } from "./query-provider";
import { StoreHydration } from "./store-hydration";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <StoreHydration />
      <WishlistSync />
      {children}
    </QueryProvider>
  );
}
