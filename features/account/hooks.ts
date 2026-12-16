"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getMe, signOut, type Me } from "@/services/account.service";

export const accountKeys = {
  me: ["account", "me"] as const,
  addresses: ["account", "addresses"] as const,
  orders: ["account", "orders"] as const,
};

/** `user` is undefined while loading, null for a guest. */
export function useAccount() {
  const q = useQuery({ queryKey: accountKeys.me, queryFn: getMe, staleTime: 60_000, retry: false });
  return { user: q.data, isLoading: q.isPending, refetch: q.refetch };
}

/** Call after any sign-in: puts the profile in the cache and drops guest-era data. */
export function useSetSession() {
  const qc = useQueryClient();
  return (me: Me) => {
    qc.setQueryData(accountKeys.me, me);
    void qc.invalidateQueries({ queryKey: ["account"], predicate: (q) => q.queryKey[1] !== "me" });
  };
}

export function useSignOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: signOut,
    onSettled: () => {
      qc.setQueryData(accountKeys.me, null);
      qc.removeQueries({ queryKey: ["account"], predicate: (q) => q.queryKey[1] !== "me" });
    },
  });
}
