"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useForm } from "react-hook-form";

import { OutlinedInput } from "@/components/shared/outlined-field";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { type AuthFormValues, signInSchema, signUpSchema } from "@/schemas/auth.schema";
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
  const target = safeNext(next);
  const form = useForm<AuthFormValues>({
    resolver: zodResolver(mode === "in" ? signInSchema : signUpSchema),
    mode: "onTouched",
    defaultValues: { name: "", email: "", password: "" },
  });
  const { register, handleSubmit, setError: setFieldError, clearErrors, formState } = form;
  const errors = formState.errors;

  const done = () => router.replace(target);

  const switchMode = (m: "in" | "up") => {
    setMode(m);
    setError(null);
    clearErrors();
  };

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    setBusy(true);
    setError(null);
    try {
      const me =
        mode === "in"
          ? await signInWithPassword(email, password)
          : await signUp({ email, password, full_name: name?.trim() || undefined });
      setSession(me);
      done();
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [field, message] of Object.entries(err.fields ?? {})) {
          if (field === "email" || field === "password") setFieldError(field, { message });
        }
        setError(err.status < 500 ? err.message : "Something went wrong. Please try again.");
      } else setError("Something went wrong. Please try again.");
      setBusy(false);
    }
  });

  return (
    <section className="mx-auto mt-6 max-w-md overflow-hidden rounded-3xl bg-surface">
      <div className="flex items-center justify-center p-5 sm:p-10">
      <div className="w-full max-w-100 space-y-6">
        <div className="grid grid-cols-2 rounded-full bg-white p-1 text-sm font-medium" role="tablist">
          {(["in", "up"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => switchMode(m)}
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

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {mode === "up" && <OutlinedInput label="Full name" autoComplete="name" maxLength={100} error={errors.name?.message} className="[&_input]:bg-white" {...register("name")} />}
          <OutlinedInput label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
          <div className="relative">
            <OutlinedInput
              label="Password"
              type={show ? "text" : "password"}
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              error={errors.password?.message}
              className="[&_input]:pr-12"
              {...register("password")}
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
          {mode === "up" && !errors.password && (
            <p className="-mt-2 text-xs text-ink-muted">At least 8 characters, with a letter and a number.</p>
          )}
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
