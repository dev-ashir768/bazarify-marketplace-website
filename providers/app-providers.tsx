import { QueryProvider } from "./query-provider";
import { StoreHydration } from "./store-hydration";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <StoreHydration />
      {children}
    </QueryProvider>
  );
}
