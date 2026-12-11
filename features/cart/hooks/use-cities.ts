"use client";

import { useQuery } from "@tanstack/react-query";

import { getCheckoutCities } from "@/services/order.service";

/** Delivery cities for checkout (empty until the API answers). */
const EMPTY: string[] = [];

export function useCities() {
  const query = useQuery({
    queryKey: ["checkout", "cities"],
    queryFn: getCheckoutCities,
    staleTime: 60 * 60_000,
    gcTime: 6 * 60 * 60_000,
  });
  return { cities: query.data?.cities ?? EMPTY, isLoading: query.isLoading, isError: query.isError, refetch: query.refetch };
}
