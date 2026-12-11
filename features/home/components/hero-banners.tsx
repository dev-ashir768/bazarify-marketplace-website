import type { Banner } from "@/types/catalog";
import { cn } from "@/lib/utils";

import { BannerCarousel } from "./banner-carousel";

type HeroBannersProps = {
  hero: Banner[];
  side: [Banner[], Banner[]];
  children?: React.ReactNode;
};

/** Same aspect ratios as live banners (hero 1283×447, side 414×300). */
function BannerPlaceholder({
  className,
  label,
}: {
  className?: string;
  label: string;
}) {
  return (
    <div
      role="presentation"
      aria-label={label}
      className={cn(
        "overflow-hidden rounded-xl bg-surface md:rounded-2xl",
        className,
      )}
    />
  );
}

export function HeroBanners({ hero, side, children }: HeroBannersProps) {
  return (
    // Stacked (phones/tablets): hero → side banners → trust badges.
    // lg+: hero with the badges under it on the left, side banners spanning both rows on the right.
    <div className="grid gap-4 lg:grid-cols-[1283fr_414fr] lg:grid-rows-[auto_auto] xl:gap-6">
      {hero.length > 0 ? (
        <BannerCarousel
          slides={hero}
          label="Featured collections"
          sizes="(min-width: 1024px) 72vw, 100vw"
          priority
          className="lg:col-start-1 lg:row-start-1"
        />
      ) : (
        <BannerPlaceholder
          label="Featured collections placeholder"
          className="aspect-[1283/447] lg:col-start-1 lg:row-start-1"
        />
      )}

      <div className="grid grid-cols-2 gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:grid-cols-1 lg:grid-rows-2 xl:gap-6">
        {side.map((slides, index) =>
          slides.length > 0 ? (
            <BannerCarousel
              key={slides[0]?.id ?? index}
              slides={slides}
              label={index === 0 ? "Top offers" : "More offers"}
              sizes="(min-width: 1024px) 24vw, 50vw"
              slideClassName="aspect-[414/300] lg:aspect-auto lg:h-full"
              className="lg:h-full"
              delay={index === 0 ? 4000 : 4600}
            />
          ) : (
            <BannerPlaceholder
              key={index}
              label={index === 0 ? "Top offers placeholder" : "More offers placeholder"}
              className="aspect-[414/300] lg:aspect-auto lg:h-full lg:min-h-0"
            />
          ),
        )}
      </div>

      {children && <div className="lg:col-start-1 lg:row-start-2">{children}</div>}
    </div>
  );
}
