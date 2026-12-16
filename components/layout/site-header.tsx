import { getCategories } from "@/services/catalog.service";

import { HeaderActions } from "./header-actions";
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
    <header className="sticky top-0 z-40 bg-white shadow-[0_4px_25px_rgba(0,0,0,0.05)]">
      <div className="container flex h-16 items-center gap-4 md:h-20">
        <Logo className="shrink-0" />
        <SearchBar className="hidden min-w-0 md:mx-auto md:block md:max-w-170 md:flex-1" />
        <div className="ml-auto flex items-center md:ml-0">
          <MobileSearch
            categories={categories.filter((c) => !c.parentId).map(({ id, name }) => ({ id, name }))}
            className="md:hidden"
          />
          <HeaderActions />
        </div>
      </div>
    </header>
  );
}
