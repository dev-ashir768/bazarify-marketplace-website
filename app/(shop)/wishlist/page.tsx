import type { Metadata } from "next";

import { WishlistView } from "@/features/wishlist/components/wishlist-view";

export const metadata: Metadata = { title: "My Wishlist" };

export default function WishlistPage() {
  return (
    <div className="container py-8 xl:py-12">
      <WishlistView />
    </div>
  );
}
