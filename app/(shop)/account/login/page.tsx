import { Suspense } from "react";
import type { Metadata } from "next";

import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { routes } from "@/config/routes";
import { AuthForm } from "@/features/account/components/auth-form";

export const metadata: Metadata = { title: "Sign in" };

async function Form({ searchParams }: Pick<PageProps<"/account/login">, "searchParams">) {
  const { next } = await searchParams;
  return <AuthForm next={typeof next === "string" ? next : undefined} />;
}

export default function LoginPage({ searchParams }: PageProps<"/account/login">) {
  return (
    <div className="container py-10">
      <Breadcrumbs items={[{ label: "Marketplace", href: routes.home }, { label: "Sign in" }]} />
      <Suspense fallback={<div aria-busy="true" className="mx-auto mt-6 h-96 max-w-md animate-pulse rounded-3xl bg-surface" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
