"use client";

import { useRef, useState } from "react";
import Form from "next/form";
import Link from "next/link";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { ArrowUpRightIcon, ClockIcon, SearchIcon, XIcon } from "lucide-react";

import { routes } from "@/config/routes";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/catalog";

const RECENT_KEY = "bazarify:recent-searches";
const RECENT_LIMIT = 6;

function readRecent(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function writeRecent(list: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
  }
}

type MobileSearchProps = {
  categories: Pick<Category, "id" | "name">[];
  className?: string;
};

export function MobileSearch({ categories, className }: MobileSearchProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const remember = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recent.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, RECENT_LIMIT);
    setRecent(next);
    writeRecent(next);
  };

  const clearRecent = () => {
    setRecent([]);
    writeRecent([]);
  };

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setRecent(readRecent());
          setQuery("");
        }
        setOpen(next);
      }}
    >
      <DialogPrimitive.Trigger
        aria-label="Search products"
        className={cn(
          "grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-surface",
          className,
        )}
      >
        <SearchIcon className="size-5" strokeWidth={1.75} />
      </DialogPrimitive.Trigger>

      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-ink/30 backdrop-blur-[2px] transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <DialogPrimitive.Popup
          initialFocus={inputRef}
          className="fixed inset-x-0 top-0 z-50 flex max-h-dvh flex-col overflow-y-auto rounded-b-3xl bg-white pb-6 shadow-[0_12px_40px_rgba(10,6,18,0.18)] transition-[transform,opacity] duration-200 ease-out data-ending-style:-translate-y-4 data-ending-style:opacity-0 data-starting-style:-translate-y-4 data-starting-style:opacity-0"
        >
          <DialogPrimitive.Title className="sr-only">Search products</DialogPrimitive.Title>

          {/* Search row */}
          <div className="sticky top-0 flex items-center gap-2 bg-white px-4 pt-4 pb-3">
            <Form
              role="search"
              action={routes.search()}
              onSubmit={(event) => {
                if (!query.trim()) {
                  event.preventDefault();
                  return;
                }
                remember(query);
                setOpen(false);
              }}
              className="relative flex-1"
            >
              <input
                ref={inputRef}
                name="q"
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                aria-label="Search products"
                placeholder="What are you shopping for?"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-12 w-full rounded-full bg-surface pr-14 pl-5 text-base text-ink outline-none placeholder:text-ink-muted focus-visible:ring-2 focus-visible:ring-brand/40 [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
              />
              {/* Same round brand button as the desktop bar. Once something is typed it becomes a clear (×) button;
                  the search then runs from the keyboard's Search/Enter key. */}
              {query ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-sm transition-colors hover:text-sale"
                >
                  <XIcon className="size-4" strokeWidth={2.25} />
                </button>
              ) : (
                <button
                  type="submit"
                  aria-label="Search"
                  className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-brand text-white transition-colors hover:bg-brand/90"
                >
                  <SearchIcon className="size-4" strokeWidth={2} />
                </button>
              )}
            </Form>
          </div>

          {/* Recent searches */}
          {recent.length > 0 && (
            <section aria-labelledby="recent-searches" className="px-4 pt-3">
              <div className="mb-2 flex items-center justify-between">
                <h2 id="recent-searches" className="text-sm font-semibold text-ink">
                  Recent searches
                </h2>
                <button type="button" onClick={clearRecent} className="text-xs font-medium text-ink-muted hover:text-sale">
                  Clear
                </button>
              </div>
              <ul>
                {recent.map((term) => (
                  <li key={term}>
                    <Link
                      href={routes.search(term)}
                      onClick={() => {
                        remember(term);
                        setOpen(false);
                      }}
                      className="flex items-center gap-3 rounded-xl px-1 py-2.5 text-sm text-ink transition-colors hover:bg-surface"
                    >
                      <ClockIcon className="size-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
                      <span className="flex-1 truncate">{term}</span>
                      <ArrowUpRightIcon className="size-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Popular categories */}
          {categories.length > 0 && (
            <section aria-labelledby="popular-categories" className="px-4 pt-4">
              <h2 id="popular-categories" className="mb-3 text-sm font-semibold text-ink">
                Popular categories
              </h2>
              <ul className="flex flex-wrap gap-2">
                {categories.map((category) => (
                  <li key={category.id}>
                    <Link
                      href={routes.search(category.name)}
                      onClick={() => {
                        remember(category.name);
                        setOpen(false);
                      }}
                      className="inline-flex h-9 items-center rounded-full bg-surface px-4 text-sm text-ink transition-colors hover:bg-brand/10 hover:text-brand"
                    >
                      {category.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
