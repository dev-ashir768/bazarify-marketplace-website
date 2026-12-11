"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShoppingCartIcon } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";

import { routes } from "@/config/routes";
import { useStoreHydrated } from "@/hooks/use-store-hydrated";
import {
  shippingSchema,
  type ShippingDetails,
  type ShippingFormInput,
} from "@/schemas/checkout.schema";

import { ApiError } from "@/lib/api/client";

import { calculateTotals, useCartStore } from "../cart-store";
import { usePlaceOrder } from "../hooks/use-place-order";
import { useQuote } from "../hooks/use-quote";
import { OrderPanel } from "./order-panel";
import { ShippingForm } from "./shipping-form";

const emptyShipping: ShippingFormInput = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  city: "" as ShippingFormInput["city"],
  address: "",
};

export function CheckoutView() {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const hydrated = useStoreHydrated(useCartStore);
  const placeOrder = usePlaceOrder();
  const quote = useQuote(items);
  // One key per checkout attempt: retries/double clicks reuse it, so only one order is created.
  const [attemptKey, setAttemptKey] = useState<string | null>(null);

  const form = useForm<ShippingFormInput, unknown, ShippingDetails>({
    resolver: zodResolver(shippingSchema),
    defaultValues: emptyShipping,
    mode: "onTouched",
  });

  if (!hydrated) {
    return <div aria-busy="true" className="h-150 animate-pulse rounded-3xl bg-surface" />;
  }

  if (items.length === 0 && !placeOrder.isSuccess) {
    return (
      <div className="grid place-items-center gap-4 rounded-3xl bg-surface px-6 py-20 text-center">
        <ShoppingCartIcon className="size-12 text-brand" strokeWidth={1.5} />
        <h1 className="text-2xl font-semibold">Your cart is empty</h1>
        <p className="text-ink-muted">Browse the marketplace and add something you love.</p>
        <Link href={routes.home} className="inline-flex h-14.5 items-center justify-center md:rounded-lg rounded-md bg-brand px-6 text-base min-w-80 font-medium text-white">
          Continue Shopping
        </Link>
      </div>
    );
  }

  const blocked = quote.problems.size > 0 || !quote.data;

  const onSubmit = form.handleSubmit((shipping) => {
    if (blocked) return;
    const key = attemptKey ?? crypto.randomUUID();
    setAttemptKey(key);
    placeOrder.mutate(
      {
        items,
        shipping,
        paymentMethod: "cod",
        expectedTotal: quote.data?.grand_total,
        idempotencyKey: key,
      },
      {
        onSuccess: (order) => router.push(routes.checkoutSuccess(order.id, order.trackingToken)),
        // Refused (409: prices/stock changed) => the next submit is a new attempt. Other errors keep
        // the key, so retrying after a lost response can't create a second order.
        onError: (e) => {
          if (e instanceof ApiError && e.status === 409) setAttemptKey(null);
        },
      },
    );
  });

  const errorMessage =
    placeOrder.error instanceof ApiError && placeOrder.error.status < 500
      ? placeOrder.error.message
      : "We couldn't place your order. Please try again.";

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={onSubmit}
        className="grid items-start gap-8 lg:grid-cols-[minmax(0,780px)_minmax(0,850px)] lg:justify-between"
      >
        <ShippingForm />
        <div className="space-y-3">
          <OrderPanel
            items={items}
            totals={quote.totals ?? calculateTotals(items)}
            estimated={!quote.totals}
            problems={quote.problems}
            submitting={placeOrder.isPending || placeOrder.isSuccess}
            disabled={blocked}
          />
          {quote.problems.size > 0 && (
            <p role="alert" className="text-sm text-sale">
              Some items can&apos;t be ordered right now. Remove them or change the quantity to continue.
            </p>
          )}
          {quote.isError && (
            <p role="alert" className="text-sm text-sale">
              We couldn&apos;t check prices and delivery right now. Please try again shortly.
            </p>
          )}
          {placeOrder.isError && (
            <p role="alert" className="text-sm text-sale">
              {errorMessage}
            </p>
          )}
        </div>
      </form>
    </FormProvider>
  );
}
