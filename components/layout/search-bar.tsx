import { Suspense } from "react";
import Form from "next/form";
import { SearchIcon } from "lucide-react";

import { routes } from "@/config/routes";
import { cn } from "@/lib/utils";

import { SearchFieldInput, SearchQueryInput } from "./search-query-input";

const inputClass =
  "h-14.5 w-full rounded-full bg-surface pr-14 pl-6 text-base text-ink placeholder:text-base placeholder:text-ink-muted md:h-12 md:pl-5 md:text-sm md:placeholder:text-sm 2xl:h-14.5 2xl:pl-6 2xl:text-base 2xl:placeholder:text-base outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none [&::-webkit-search-results-button]:appearance-none";

type SearchBarProps = {
  placeholder?: string;
  className?: string;
};

export function SearchBar({
  placeholder = "What are you shopping for today?",
  className,
}: SearchBarProps) {
  return (
    <Form role="search" action={routes.search()} className={cn("relative w-full", className)}>
      <label htmlFor="site-search" className="sr-only">
        Search products
      </label>
      <Suspense fallback={<SearchFieldInput id="site-search" placeholder={placeholder} className={inputClass} />}>
        <SearchQueryInput id="site-search" placeholder={placeholder} className={inputClass} />
      </Suspense>
      <button
        type="submit"
        aria-label="Search"
        className="absolute top-1/2 grid -translate-y-1/2 place-items-center rounded-full bg-brand text-white transition-colors hover:bg-brand/90 right-2 size-11 md:size-9 2xl:size-11"
      >
        <SearchIcon className="size-4 lg:size-5 2xl:size-8" strokeWidth={1.5} />
      </button>
    </Form>
  );
}
