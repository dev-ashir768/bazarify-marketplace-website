import { Suspense } from "react";
import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { routes } from "@/config/routes";
import { TrackOrderView } from "@/features/orders/components/track-order-view";

export const metadata: Metadata = { title: "Track your order" };

export default function TrackOrderPage() {
  return (
    <div className="container py-10">
      <Breadcrumbs items={[{ label: "Marketplace", href: routes.home }, { label: "Track your order" }]} />
      <Suspense fallback={<div aria-busy="true" className="mt-6 h-96 animate-pulse rounded-3xl bg-surface" />}>
        <TrackOrderView />
      </Suspense>
    </div>
  );
}
