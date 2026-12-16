"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EyeIcon, EyeOffIcon, MapPinIcon, PackageCheckIcon, ZapIcon } from "lucide-react";

import { OutlinedInput } from "@/components/shared/outlined-field";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { signInWithPassword, signUp } from "@/services/account.service";

import { useSetSession } from "../hooks";
import { GOOGLE_CLIENT_ID, GoogleButton } from "./google-button";

/** Only same-site paths: never bounce a shopper to an address from the URL. */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : routes.account;
}

export function AuthForm({ next }: { next?: string }) {
  const router = useRouter();
  const setSession = useSetSession();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const target = safeNext(next);

  const done = () => router.replace(target);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const email = String(d.get("email") ?? "").trim();
    const password = String(d.get("password") ?? "");
    setBusy(true);
    setError(null);
    setFields({});
    try {
      const me =
        mode === "in"
          ? await signInWithPassword(email, password)
          : await signUp({ email, password, full_name: String(d.get("name") ?? "").trim() || undefined });
      setSession(me);
      done();
    } catch (err) {
      if (err instanceof ApiError) {
        setFields(err.fields ?? {});
        setError(err.status < 500 ? err.message : "Something went wrong. Please try again.");
      } else setError("Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  const perks = [
    { Icon: PackageCheckIcon, title: "Track every order", text: "See status and history in one place." },
    { Icon: MapPinIcon, title: "Saved addresses", text: "Your delivery details, ready at checkout." },
    { Icon: ZapIcon, title: "Faster checkout", text: "No retyping your name and phone." },
  ];

  return (
    <section className="mx-auto mt-6 grid max-w-4xl overflow-hidden rounded-3xl bg-surface lg:grid-cols-[2fr_3fr]">
      <aside className="hidden flex-col justify-between gap-10 bg-brand p-10 text-white lg:flex">
        <div className="space-y-3">
          <h2 className="text-3xl leading-tight font-semibold">Shop smarter with your Bazarify account</h2>
          <p className="text-sm text-white/75">Genuine products from trusted local stores, delivered to your door.</p>
        </div>
        <ul className="space-y-5">
          {perks.map(({ Icon, title, text }) => (
            <li key={title} className="flex gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15">
                <Icon className="size-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">{title}</span>
                <span className="block text-sm text-white/75">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </aside>

      <div className="flex items-center justify-center p-5 sm:p-10">
      <div className="w-full max-w-[400px] space-y-6">
        <div className="grid grid-cols-2 rounded-full bg-white p-1 text-sm font-medium" role="tablist">
          {(["in", "up"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m);
                setError(null);
                setFields({});
              }}
              className={cn("h-10 rounded-full transition-colors", mode === m ? "bg-brand text-white" : "text-ink-muted hover:text-ink")}
            >
              {m === "in" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-ink">{mode === "in" ? "Welcome back" : "Join Bazarify"}</h1>
          <p className="text-sm text-ink-muted">
            {mode === "in" ? "Sign in to see your orders and check out faster." : "Create an account in a few seconds."}
          </p>
        </div>

        <GoogleButton onSignedIn={done} onError={setError} />
        {GOOGLE_CLIENT_ID && (
          <div className="flex items-center gap-3 text-[11px] leading-none font-medium tracking-wide whitespace-nowrap text-ink-muted uppercase">
            <span className="h-px flex-1 bg-ink/15" /> or with email <span className="h-px flex-1 bg-ink/15" />
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          {mode === "up" && <OutlinedInput label="Full name" name="name" autoComplete="name" maxLength={100} className="[&_input]:bg-white" />}
          <OutlinedInput label="Email" name="email" type="email" required autoComplete="email" error={fields.email} />
          <div className="relative">
            <OutlinedInput
              label="Password"
              name="password"
              type={show ? "text" : "password"}
              required
              minLength={mode === "up" ? 8 : undefined}
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              error={fields.password}
              className="[&_input]:pr-12"
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? "Hide password" : "Show password"}
              className="absolute top-[calc(0.5rem+1.5625rem)] right-3 -translate-y-1/2 text-ink-muted hover:text-ink"
            >
              {show ? <EyeOffIcon className="size-5" /> : <EyeIcon className="size-5" />}
            </button>
          </div>
          {mode === "up" && <p className="-mt-2 text-xs text-ink-muted">At least 8 characters.</p>}
          {error && (
            <p role="alert" className="rounded-md bg-sale-soft px-3 py-2 text-sm text-sale">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy} className="h-12.5 w-full rounded-md bg-brand text-base font-medium text-white">
            {busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}
          </Button>
        </form>

        <p className="text-center text-xs text-ink-muted">You can still check out as a guest — no account needed.</p>
      </div>
      </div>
    </section>
  );
}
