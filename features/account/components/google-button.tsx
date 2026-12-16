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
          width: Math.min(box.current.clientWidth || 320, 400),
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
  return <div ref={box} className="flex min-h-10 w-full justify-center" />;
}
