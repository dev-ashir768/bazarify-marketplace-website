"use client";

import { useEffect, useRef, useState } from "react";

import { useSetSession } from "../hooks";
import { signInWithGoogle, type Me } from "@/services/account.service";

type Gis = {
  accounts: {
    id: {
      initialize: (c: {
        client_id: string;
        callback: (r: { credential: string }) => void;
        nonce?: string;
        ux_mode?: "popup";
        use_fedcm_for_prompt?: boolean;
      }) => void;
      renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
    };
  };
};
declare global {
  interface Window {
    google?: Gis;
  }
}

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const SRC = "https://accounts.google.com/gsi/client";

function loadGis(): Promise<Gis> {
  return new Promise((resolve, reject) => {
    if (window.google) return resolve(window.google);
    let el = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
    if (!el) {
      el = document.createElement("script");
      el.src = SRC;
      el.async = true;
      document.head.appendChild(el);
    }
    el.addEventListener("load", () => (window.google ? resolve(window.google) : reject(new Error("gis"))));
    el.addEventListener("error", () => reject(new Error("gis")));
  });
}

/** Google's own "Continue with Google" button. Renders nothing when no client id is configured. */
export function GoogleButton({
  onSignedIn,
  onError,
}: {
  onSignedIn?: (me: Me) => void;
  onError?: (message: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const setSession = useSetSession();
  const [failed, setFailed] = useState(false);
  // Latest callbacks without re-initialising Google's button on every render.
  const cb = useRef({ onSignedIn, onError, setSession });
  useEffect(() => {
    cb.current = { onSignedIn, onError, setSession };
  });

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    loadGis()
      .then((g) => {
        if (cancelled || !box.current) return;
        g.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          ux_mode: "popup",
          callback: ({ credential }) => {
            signInWithGoogle(credential)
              .then((me) => {
                cb.current.setSession(me);
                cb.current.onSignedIn?.(me);
              })
              .catch((e: Error) => cb.current.onError?.(e.message || "Google sign-in failed. Please try again."));
          },
        });
        g.accounts.id.renderButton(box.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          width: Math.min(Math.floor(box.current.clientWidth) || 320, 400),
        });
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  if (!GOOGLE_CLIENT_ID) return null;
  if (failed) {
    return <p className="text-center text-sm text-ink-muted">Google sign-in is unavailable right now.</p>;
  }
  // Looks like our own buttons; Google's real (invisible) button sits on top and receives the click.
  return (
    <div className="group relative h-12.5 w-full">
      <div
        aria-hidden
        className="pointer-events-none flex h-full w-full items-center justify-center gap-3 rounded-md border border-ink/25 bg-white text-base font-medium text-ink transition-colors group-hover:bg-surface group-has-[iframe:focus-visible]:border-brand"
      >
        <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.2 5.6c4.3-4 6.8-9.9 6.8-17z" />
          <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-2.9-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.1z" />
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.2-5.6c-2 1.4-4.6 2.2-8.7 2.2-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
        </svg>
        Continue with Google
      </div>
      <div
        ref={box}
        className="absolute inset-x-0 top-0 flex h-11 origin-top scale-y-[1.14] justify-center overflow-hidden opacity-[0.01]"
      />
    </div>
  );
}
