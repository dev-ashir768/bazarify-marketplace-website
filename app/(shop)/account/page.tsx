import { Suspense } from "react";
import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { routes } from "@/config/routes";
import { AccountView } from "@/features/account/components/account-view";

export const metadata: Metadata = { title: "My account" };

export default function AccountPage() {
  return (
    <div className="container py-10">
      <Breadcrumbs items={[{ label: "Marketplace", href: routes.home }, { label: "My account" }]} />
      <Suspense fallback={<div aria-busy="true" className="mt-6 h-96 animate-pulse rounded-3xl bg-surface" />}>
        <AccountView />
      </Suspense>
    </div>
  );
}
