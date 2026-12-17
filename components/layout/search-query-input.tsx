"use client";

import { useEffect, useId, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { SearchIcon } from "lucide-react";

import { routes } from "@/config/routes";
import { api, type Schemas } from "@/lib/api/client";
import { cn } from "@/lib/utils";

type SearchQueryInputProps = Omit<React.ComponentProps<"input">, "defaultValue" | "name" | "type">;

export function SearchQueryInput(props: SearchQueryInputProps) {
  const pathname = usePathname();
  const query = useSearchParams().get("q") ?? "";
  const value = pathname === routes.search() ? query : "";

  return <SearchFieldInput key={value} defaultValue={value} {...props} />;
}

function useDebounced(value: string, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

/** Search box with phrase suggestions ("prayer mat" → "prayer mat for kids"), mined from real product titles. */
export function SearchFieldInput({
  defaultValue,
  className,
  onChange,
  onFocus,
  onBlur,
  onKeyDown,
  ...props
}: Omit<React.ComponentProps<"input">, "name" | "type">) {
  const router = useRouter();
  const listId = useId();
  const [value, setValue] = useState(String(defaultValue ?? ""));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const term = useDebounced(value.trim(), 180);

  const { data } = useQuery({
    queryKey: ["search-suggest", term],
    queryFn: () => api<Schemas["SuggestResponse"]>("/products/suggest", { query: { q: term, limit: 4 } }),
    enabled: term.length >= 2,
    staleTime: 5 * 60_000,
  });
  const phrases = term.length >= 2 ? (data?.phrases ?? []).slice(0, 8) : [];
  const showList = open && phrases.length > 0;

  const go = (q: string) => {
    setOpen(false);
    setValue(q);
    router.push(`${routes.search()}?q=${encodeURIComponent(q)}`);
  };

  return (
    <>
      <input
        name="q"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        {...props}
        className={className}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setActive(-1);
          setOpen(true);
          onChange?.(e);
        }}
        onFocus={(e) => {
          setOpen(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setOpen(false);
          onBlur?.(e);
        }}
        onKeyDown={(e) => {
          if (showList && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            const step = e.key === "ArrowDown" ? 1 : -1;
            setActive((i) => ((i + 1 + step + phrases.length + 1) % (phrases.length + 1)) - 1);
          } else if (e.key === "Enter" && showList && active >= 0) {
            e.preventDefault();
            go(phrases[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
          onKeyDown?.(e);
        }}
      />
      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-black/5 bg-white py-2 shadow-[0_12px_32px_rgba(10,6,18,0.12)]"
        >
          {phrases.map((phrase, i) => (
            <li key={phrase} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
              <button
                type="button"
                tabIndex={-1}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(phrase)}
                className={cn(
                  "flex w-full items-center gap-3 px-5 py-2.5 text-left text-sm text-ink transition-colors hover:bg-surface 2xl:text-base",
                  i === active && "bg-surface",
                )}
              >
                <SearchIcon className="size-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
                <span className="truncate">{phrase}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
