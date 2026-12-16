"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { OutlinedInput } from "@/components/shared/outlined-field";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { ApiError } from "@/lib/api/client";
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

  return (
    <section className="mx-auto mt-6 max-w-md space-y-6 rounded-3xl bg-surface p-6 xl:p-10">
      <div className="space-y-1 text-center">
        <h1 className="text-2xl font-semibold text-ink">{mode === "in" ? "Welcome back" : "Create your account"}</h1>
        <p className="text-sm text-ink-muted">
          {mode === "in" ? "Sign in to see your orders and check out faster." : "Save your details and track every order."}
        </p>
      </div>

      <GoogleButton onSignedIn={done} onError={setError} />
      {GOOGLE_CLIENT_ID && (
        <div className="flex items-center gap-3 text-xs text-ink-muted">
          <span className="h-px flex-1 bg-ink/15" /> or <span className="h-px flex-1 bg-ink/15" />
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4" noValidate={false}>
        {mode === "up" && <OutlinedInput label="Full name" name="name" autoComplete="name" maxLength={100} />}
        <OutlinedInput label="Email" name="email" type="email" required autoComplete="email" error={fields.email} />
        <OutlinedInput
          label="Password"
          name="password"
          type="password"
          required
          minLength={mode === "up" ? 8 : undefined}
          autoComplete={mode === "in" ? "current-password" : "new-password"}
          error={fields.password}
        />
        {error && (
          <p role="alert" className="text-sm text-sale">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy} className="h-12.5 w-full rounded-md bg-brand text-base font-medium text-white">
          {busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}
        </Button>
      </form>

      <p className="text-center text-sm text-ink-muted">
        {mode === "in" ? "New here?" : "Already have an account?"}{" "}
        <button
          type="button"
          onClick={() => {
            setMode(mode === "in" ? "up" : "in");
            setError(null);
            setFields({});
          }}
          className="font-medium text-brand hover:underline"
        >
          {mode === "in" ? "Create an account" : "Sign in"}
        </button>
      </p>
      <p className="text-center text-xs text-ink-muted">You can still check out as a guest — no account needed.</p>
    </section>
  );
}
