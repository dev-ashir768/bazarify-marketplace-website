import { getCategories } from "@/services/catalog.service";

import { HeaderActions } from "./header-actions";
import { HeaderShell } from "./header-shell";
import { Logo } from "./logo";
import { MobileSearch } from "./mobile-search";
import { SearchBar } from "./search-bar";

/** Only the mobile search dropdown needs categories, so an API outage must not fail `next build`. */
async function headerCategories() {
  try {
    return await getCategories();
  } catch (e) {
    if (process.env.NEXT_PHASE === "phase-production-build") return [];
    throw e;
  }
}

export async function SiteHeader() {
  const categories = await headerCategories();

  return (
    <HeaderShell>
      <div className="container flex h-16 items-center gap-4 md:h-16 2xl:h-20">
        <Logo className="shrink-0" imageClassName="h-auto w-32 md:w-32 xl:w-36 2xl:w-42.5" />
        <SearchBar className="hidden min-w-0 md:mx-auto md:block md:max-w-170 md:flex-1" />
        <div className="ml-auto flex items-center md:ml-0">
          <MobileSearch
            categories={categories.filter((c) => !c.parentId).map(({ id, name }) => ({ id, name }))}
            className="md:hidden"
          />
          <HeaderActions />
        </div>
      </div>
    </HeaderShell>
  );
}
