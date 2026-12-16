"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { PackageSearchIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { ApiError } from "@/lib/api/client";
import { formatDate, formatPrice } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { getMyOrder } from "@/services/account.service";
import { trackOrder, type TrackedOrder } from "@/services/order.service";

const statusLabel: Record<string, string> = {
  placed: "Order placed",
  processing: "Being prepared",
  partially_shipped: "Partly shipped",
  shipped: "Shipped",
  partially_delivered: "Partly delivered",
  delivered: "Delivered",
  cancelled: "Cancelled",
  action_required: "We're looking into it",
  // vendor parts
  pending_submission: "Being sent to the seller",
  submitted: "Sent to the seller",
  confirmed: "Confirmed by the seller",
  failed: "We're looking into it",
  returned: "Returned",
};
const label = (s: string) => statusLabel[s] ?? s.replace(/_/g, " ");

/**
 * Guest order tracking. Opened from the confirmation link (number + token in the URL), or by
 * typing the order number and the phone number used at checkout.
 */
export function TrackOrderView() {
  const params = useSearchParams();
  const router = useRouter();
  const number = params.get("number")?.trim() ?? "";
  const token = params.get("token") ?? undefined;
  const [phone, setPhone] = useState<string | undefined>();

  // Opened from "My orders": the signed-in shopper's own order, no phone or token needed.
  const mine = params.get("mine") === "1";
  const auth = token ? { token } : phone ? { phone } : null;
  const query = useQuery({
    queryKey: [...queryKeys.orders.detail(number), mine ? "mine" : auth],
    queryFn: () => (mine ? getMyOrder(number) : trackOrder(number, auth!)),
    enabled: Boolean(number && (mine || auth)),
    retry: false,
  });

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const n = String(data.get("number") ?? "").trim().toUpperCase();
    setPhone(String(data.get("phone") ?? "").replace(/[\s-]/g, ""));
    router.replace(`${routes.trackOrder}?number=${encodeURIComponent(n)}`);
  };

  if (query.data) return <OrderDetails order={query.data} />;

  const notFound = query.error instanceof ApiError && [401, 403, 404].includes(query.error.status);

  return (
    <section className="mx-auto mt-6 max-w-xl space-y-6 rounded-3xl bg-surface p-6 xl:p-10">
      <div className="space-y-2 text-center">
        <PackageSearchIcon className="mx-auto size-12 text-brand" strokeWidth={1.5} />
        <h1 className="text-2xl font-semibold text-ink">Track your order</h1>
        <p className="text-sm text-ink-muted">Enter your order number and the phone number you ordered with.</p>
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Order number" name="number" defaultValue={number} placeholder="e.g. BZ-7K2M9Q" />
        <Field label="Phone number" name="phone" type="tel" placeholder="03001234567" />
        {query.isError && (
          <p role="alert" className="text-sm text-sale">
            {notFound
              ? "We couldn't find an order with these details. Check the number and phone and try again."
              : "Something went wrong. Please try again."}
          </p>
        )}
        <Button
          type="submit"
          disabled={query.isFetching}
          className="h-12.5 w-full rounded-md bg-brand text-base font-medium text-white"
        >
          {query.isFetching ? "Looking up…" : "Track order"}
        </Button>
      </form>
    </section>
  );
}

function Field(props: { label: string; name: string; type?: string; placeholder?: string; defaultValue?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-ink">{props.label}</span>
      <input
        required
        name={props.name}
        type={props.type ?? "text"}
        placeholder={props.placeholder}
        defaultValue={props.defaultValue}
        className="h-12 w-full rounded-md border border-ink/15 bg-white px-4 text-base outline-none focus:border-brand"
      />
    </label>
  );
}

function OrderDetails({ order }: { order: TrackedOrder }) {
  const cancelled = order.status === "cancelled";
  return (
    <section className="mx-auto mt-6 max-w-3xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Order {order.number}</h1>
          <p className="text-sm text-ink-muted">
            Placed {formatDate(order.created_at)} · Cash on delivery · {order.city}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-4 py-1.5 text-sm font-semibold",
            cancelled ? "bg-sale-soft text-sale" : "bg-brand/10 text-brand",
          )}
        >
          {label(order.status)}
        </span>
      </header>

      {order.parts.map((part) => (
        <div key={part.number} className="space-y-4 rounded-2xl bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-ink">Sold by {part.vendor_name}</p>
            <p className="text-sm text-ink-muted">
              {label(part.state)}
              {part.tracking_number && <> · Tracking no. {part.tracking_number}</>}
            </p>
          </div>
          <ul className="space-y-3">
            {part.items.map((item, i) => (
              <li key={i} className="flex items-center gap-3">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-white">
                  {item.image_url && <Image src={item.image_url} alt={item.title} fill sizes="56px" className="object-cover" />}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-ink">{item.title}</p>
                  <p className="text-xs text-ink-muted">Qty {item.quantity}</p>
                </div>
                <p className="text-sm font-semibold text-ink">{formatPrice(Number(item.line_total))}</p>
              </li>
            ))}
          </ul>
          <p className="text-right text-sm text-ink-muted">
            Delivery {formatPrice(Number(part.delivery_fee))} · Pay on delivery{" "}
            <strong className="text-ink">{formatPrice(Number(part.cod_amount))}</strong>
          </p>
        </div>
      ))}

      <dl className="space-y-2 rounded-2xl bg-surface p-5 text-sm">
        <Row label="Items" value={formatPrice(Number(order.items_total))} />
        <Row label="Delivery" value={formatPrice(Number(order.delivery_total))} />
        <Row label="Total to pay" value={formatPrice(Number(order.grand_total))} strong />
      </dl>

      {order.history.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-ink">History</h2>
          <ol className="space-y-2 border-l-2 border-brand/20 pl-4">
            {[...order.history].reverse().map((h, i) => (
              <li key={i} className="text-sm">
                <span className="font-medium text-ink">{label(h.to_state)}</span>
                <span className="text-ink-muted"> · {formatDate(h.created_at)}</span>
                {h.note && <p className="text-ink-muted">{h.note}</p>}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className={strong ? "font-semibold text-ink" : "text-ink-muted"}>{label}</dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  );
}
