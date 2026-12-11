"use client";

import { usePathname, useSearchParams } from "next/navigation";

import { routes } from "@/config/routes";

type SearchQueryInputProps = Omit<React.ComponentProps<"input">, "defaultValue" | "name" | "type">;

export function SearchQueryInput(props: SearchQueryInputProps) {
  const pathname = usePathname();
  const query = useSearchParams().get("q") ?? "";
  const value = pathname === routes.search() ? query : "";

  return <SearchFieldInput key={value} defaultValue={value} {...props} />;
}

export function SearchFieldInput(props: Omit<React.ComponentProps<"input">, "name" | "type">) {
  return <input name="q" type="search" enterKeyHint="search" autoComplete="off" {...props} />;
}
