"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

/** Sticky header bar: flat at the top of the page, with a shadow once the page scrolls under it. */
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 bg-white transition-shadow duration-200",
        scrolled && "shadow-[0_4px_25px_rgba(0,0,0,0.05)]",
      )}
    >
      {children}
    </header>
  );
}
