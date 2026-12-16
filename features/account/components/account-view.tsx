"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOutIcon, MapPinIcon, PackageIcon, UserIcon } from "lucide-react";

import { OutlinedInput } from "@/components/shared/outlined-field";
import { OutlinedSelect } from "@/components/shared/outlined-select";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { useCities } from "@/features/cart/hooks/use-cities";
import { ApiError } from "@/lib/api/client";
import { formatDate, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  changePassword,
  createAddress,
  deleteAddress,
  listAddresses,
  listMyOrders,
  updateAddress,
  updateProfile,
  type Address,
  type Me,
} from "@/services/account.service";

import { Avatar } from "./avatar";
import { accountKeys, useAccount, useSetSession, useSignOut } from "../hooks";

const TABS = [
  { id: "orders", label: "My orders", Icon: PackageIcon },
  { id: "profile", label: "Profile", Icon: UserIcon },
  { id: "addresses", label: "Addresses", Icon: MapPinIcon },
] as const;
type Tab = (typeof TABS)[number]["id"];

const msg = (e: unknown) => (e instanceof ApiError && e.status < 500 ? e.message : "Something went wrong. Please try again.");

export function AccountView() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, isLoading } = useAccount();
  const signOut = useSignOut();
  const tab: Tab = TABS.some((t) => t.id === params.get("tab")) ? (params.get("tab") as Tab) : "orders";

  if (isLoading) return <div aria-busy="true" className="mt-6 h-96 animate-pulse rounded-3xl bg-surface" />;
  if (!user) {
    return (
      <section className="mx-auto mt-6 max-w-md space-y-4 rounded-3xl bg-surface p-8 text-center">
        <h1 className="text-2xl font-semibold text-ink">Sign in to your account</h1>
        <p className="text-sm text-ink-muted">See your orders, saved addresses and checkout faster.</p>
        <Link href={routes.login(routes.account)} className="inline-flex h-12.5 w-full items-center justify-center rounded-md bg-brand text-base font-medium text-white">
          Sign in
        </Link>
      </section>
    );
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="space-y-4 rounded-3xl bg-surface p-5 lg:self-start">
        <div className="flex items-center gap-3">
          <Avatar user={user} className="size-12 text-lg" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink">{user.full_name || "Welcome"}</p>
            <p className="truncate text-sm text-ink-muted">{user.email}</p>
          </div>
        </div>
        <nav aria-label="Account" className="flex gap-1 lg:flex-col">
          {TABS.map(({ id, label, Icon }) => (
            <Link
              key={id}
              href={`${routes.account}?tab=${id}`}
              scroll={false}
              aria-current={tab === id ? "page" : undefined}
              className={cn(
                "flex flex-1 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-white lg:flex-none",
                tab === id && "bg-white text-brand",
              )}
            >
              <Icon className="size-4" /> {label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          disabled={signOut.isPending}
          onClick={() => signOut.mutate(undefined, { onSettled: () => router.replace(routes.home) })}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-sale hover:bg-white"
        >
          <LogOutIcon className="size-4" /> Sign out
        </button>
      </aside>

      <div className="min-w-0">
        {tab === "orders" && <Orders />}
        {tab === "profile" && <Profile user={user} />}
        {tab === "addresses" && <Addresses />}
      </div>
    </div>
  );
}

function Card({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="space-y-5 rounded-3xl bg-surface p-5 xl:p-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-ink">{title}</h1>
        {action}
      </div>
      {children}
    </section>
  );
}

function Orders() {
  const q = useQuery({ queryKey: accountKeys.orders, queryFn: listMyOrders });
  return (
    <Card title="My orders">
      {q.isPending ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-white" />
          ))}
        </div>
      ) : q.isError ? (
        <p className="text-sm text-sale">We couldn&apos;t load your orders. Please refresh.</p>
      ) : q.data.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink-muted">
          No orders yet. <Link href={routes.home} className="font-medium text-brand hover:underline">Start shopping</Link>
        </p>
      ) : (
        <ul className="space-y-3">
          {q.data.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4">
              <div>
                <p className="font-semibold text-ink">{o.number}</p>
                <p className="text-xs text-ink-muted">
                  {formatDate(o.created_at)} · {o.city}
                </p>
              </div>
              <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand capitalize">
                {o.status.replace(/_/g, " ")}
              </span>
              <p className="font-semibold text-ink">{formatPrice(Number(o.grand_total))}</p>
              <Link
                href={`${routes.trackOrder}?number=${encodeURIComponent(o.number)}&mine=1`}
                className="text-sm font-medium text-brand hover:underline"
              >
                Details
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Profile({ user }: { user: Me }) {
  const setSession = useSetSession();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: updateProfile,
    onSuccess: (me) => {
      setSession(me);
      setError(null);
      setOk("Saved");
    },
    onError: (e) => {
      setOk(null);
      setError(msg(e));
    },
  });
  const pw = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      setOk(user.has_password ? "Password changed" : "Password set");
      setError(null);
      setSession({ ...user, has_password: true });
    },
    onError: (e) => {
      setOk(null);
      setError(msg(e));
    },
  });

  return (
    <div className="space-y-6">
      <Card title="Profile">
        <form
          key={`${user.full_name}|${user.phone}`}
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            save.mutate({ full_name: String(d.get("name") ?? "").trim(), phone: String(d.get("phone") ?? "").trim() });
          }}
          className="grid max-w-xl gap-5"
        >
          <OutlinedInput label="Full name" name="name" defaultValue={user.full_name ?? ""} maxLength={100} autoComplete="name" />
          <OutlinedInput label="Email" name="email" value={user.email} readOnly disabled title="Your email cannot be changed" />
          <OutlinedInput label="Mobile number" name="phone" type="tel" defaultValue={user.phone ?? ""} autoComplete="tel" placeholder="03001234567" />
          <p className="-mt-3 text-xs text-ink-muted">Used to prefill checkout and for delivery updates.</p>
          <Button type="submit" disabled={save.isPending} className="h-12 w-fit rounded-md bg-brand px-8 text-white">
            {save.isPending ? "Saving…" : "Save changes"}
          </Button>
        </form>
      </Card>

      <Card title={user.has_password ? "Change password" : "Set a password"}>
        {!user.has_password && (
          <p className="text-sm text-ink-muted">You signed up with Google. Add a password if you also want to sign in with your email.</p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const d = new FormData(form);
            pw.mutate(
              { current_password: user.has_password ? String(d.get("current")) : null, new_password: String(d.get("next")) },
              { onSuccess: () => form.reset() },
            );
          }}
          className="grid max-w-xl gap-5"
        >
          {user.has_password && <OutlinedInput label="Current password" name="current" type="password" required autoComplete="current-password" />}
          <OutlinedInput label="New password" name="next" type="password" required minLength={8} autoComplete="new-password" />
          <Button type="submit" disabled={pw.isPending} className="h-12 w-fit rounded-md bg-brand px-8 text-white">
            {pw.isPending ? "Saving…" : user.has_password ? "Change password" : "Set password"}
          </Button>
        </form>
      </Card>
      {(error || ok) && (
        <p role={error ? "alert" : "status"} className={cn("text-sm", error ? "text-sale" : "text-brand")}>
          {error ?? ok}
        </p>
      )}
    </div>
  );
}

function Addresses() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: accountKeys.addresses, queryFn: listAddresses });
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: accountKeys.addresses });
  const del = useMutation({ mutationFn: deleteAddress, onSuccess: refresh });
  const makeDefault = useMutation({ mutationFn: (id: string) => updateAddress(id, { is_default: true }), onSuccess: refresh });
  const full = (q.data?.length ?? 0) >= 10;

  return (
    <Card
      title="Saved addresses"
      action={
        !editing && (
          <Button type="button" disabled={full} onClick={() => setEditing("new")} className="h-10 rounded-md bg-brand px-5 text-white">
            Add address
          </Button>
        )
      }
    >
      {editing && (
        <AddressForm
          address={editing === "new" ? null : editing}
          onDone={() => {
            setEditing(null);
            void refresh();
          }}
          onCancel={() => setEditing(null)}
        />
      )}
      {q.isPending ? (
        <div className="h-24 animate-pulse rounded-xl bg-white" />
      ) : q.data?.length === 0 && !editing ? (
        <p className="py-8 text-center text-sm text-ink-muted">No saved addresses yet.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {q.data?.map((a) => (
            <li key={a.id} className="space-y-1 rounded-xl bg-white p-4 text-sm">
              <p className="flex items-center gap-2 font-semibold text-ink">
                {a.label || a.name}
                {a.is_default && <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs text-brand">Default</span>}
              </p>
              <p className="text-ink-muted">{a.name} · {a.phone}</p>
              <p className="text-ink-muted">{a.address_line}, {a.city}</p>
              <div className="flex gap-4 pt-2 text-xs font-medium">
                <button type="button" onClick={() => setEditing(a)} className="text-brand hover:underline">Edit</button>
                {!a.is_default && (
                  <button type="button" onClick={() => makeDefault.mutate(a.id)} className="text-brand hover:underline">Make default</button>
                )}
                <button type="button" onClick={() => confirm("Delete this address?") && del.mutate(a.id)} className="text-sale hover:underline">Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function AddressForm({ address, onDone, onCancel }: { address: Address | null; onDone: () => void; onCancel: () => void }) {
  const { cities, isLoading } = useCities();
  const [city, setCity] = useState(address?.city ?? "");
  const [error, setError] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: (v: { label: string; name: string; phone: string; address_line: string }) => {
      const body = { ...v, label: v.label || null, city };
      return address ? updateAddress(address.id, body) : createAddress({ ...body, is_default: false });
    },
    onSuccess: onDone,
    onError: (e) => setError(msg(e)),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!city) return setError("Select your city");
        const d = new FormData(e.currentTarget);
        save.mutate({
          label: String(d.get("label") ?? "").trim(),
          name: String(d.get("name") ?? "").trim(),
          phone: String(d.get("phone") ?? "").trim(),
          address_line: String(d.get("address_line") ?? "").trim(),
        });
      }}
      className="grid gap-5 rounded-xl bg-white p-5 sm:grid-cols-2"
    >
      <OutlinedInput label="Label (Home, Office…)" name="label" defaultValue={address?.label ?? ""} maxLength={40} />
      <OutlinedInput label="Full name" name="name" required defaultValue={address?.name ?? ""} autoComplete="name" />
      <OutlinedInput label="Mobile number" name="phone" type="tel" required defaultValue={address?.phone ?? ""} autoComplete="tel" />
      <OutlinedSelect
        label="City"
        name="city"
        options={cities}
        value={city}
        onChange={setCity}
        placeholder={isLoading ? "Loading cities…" : "Select or type your city"}
      />
      <OutlinedInput label="Address" name="address_line" required minLength={8} defaultValue={address?.address_line ?? ""} className="sm:col-span-2" autoComplete="street-address" />
      {error && <p role="alert" className="text-sm text-sale sm:col-span-2">{error}</p>}
      <div className="flex gap-3 sm:col-span-2">
        <Button type="submit" disabled={save.isPending} className="h-11 rounded-md bg-brand px-6 text-white">
          {save.isPending ? "Saving…" : "Save address"}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel} className="h-11 px-6">Cancel</Button>
      </div>
    </form>
  );
}
