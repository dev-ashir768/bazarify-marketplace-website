"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import { cn } from "@/lib/utils";

import { NoImage } from "./no-image";
import { ZoomLens } from "./zoom-lens";
import type { ProductImage } from "@/types/catalog";

type ProductGalleryProps = {
  images: ProductImage[];
  /**
   * "side": thumbnail column beside the image from `sm` up (product page, Figma).
   * "bottom": always a thumbnail row under the image (narrow places like quick view).
   */
  thumbnails?: "side" | "bottom";
};

const photoClass = "object-contain mix-blend-multiply";

export function ProductGallery({ images: allImages, thumbnails = "side" }: ProductGalleryProps) {
  const side = thumbnails === "side";
  const [api, setApi] = useState<CarouselApi>();
  const [active, setActive] = useState(0);
  const [broken, setBroken] = useState<ReadonlySet<string>>(() => new Set());
  const markBroken = (url: string) => setBroken((prev) => new Set(prev).add(url));
  const listRef = useRef<HTMLUListElement>(null);

  const images = allImages.filter((image) => !broken.has(image.url));
  const count = images.length;

  useEffect(() => {
    if (!api) return;
    const onSelect = () => {
      const index = api.selectedScrollSnap();
      setActive(index);

      const list = listRef.current;
      const item = list?.children[index] as HTMLElement | undefined;
      if (!list || !item) return;
      const listBox = list.getBoundingClientRect();
      const itemBox = item.getBoundingClientRect();
      const top = itemBox.top - listBox.top + list.scrollTop;
      const left = itemBox.left - listBox.left + list.scrollLeft;

      if (list.scrollHeight > list.clientHeight) {
        if (top < list.scrollTop) list.scrollTo({ top, behavior: "smooth" });
        else if (top + itemBox.height > list.scrollTop + list.clientHeight)
          list.scrollTo({ top: top + itemBox.height - list.clientHeight, behavior: "smooth" });
      } else if (list.scrollWidth > list.clientWidth) {
        if (left < list.scrollLeft) list.scrollTo({ left, behavior: "smooth" });
        else if (left + itemBox.width > list.scrollLeft + list.clientWidth)
          list.scrollTo({ left: left + itemBox.width - list.clientWidth, behavior: "smooth" });
      }
    };
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

  if (count === 0) return <NoImage className="aspect-square rounded-xl" label="No image available" />;

  const arrow =
    "absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow-[0_2px_10px_rgba(10,6,18,0.15)] backdrop-blur-sm transition-[transform,background-color,color] hover:scale-105 hover:bg-white hover:text-brand focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none active:scale-95 2xl:size-11.5";

  return (
    <div className={cn("relative flex flex-col-reverse gap-3", side && count > 1 && "sm:pl-[calc(19.5%+20px)] 2xl:pl-38.75")}>
      {count > 1 && (
        <ul
          ref={listRef}
          aria-label="Product image thumbnails"
          className={cn(
            "flex snap-x gap-3 overflow-x-auto scrollbar-none [&::-webkit-scrollbar]:hidden",
            side &&
              "sm:absolute sm:inset-y-0 sm:left-0 sm:w-[19.5%] sm:snap-y sm:flex-col sm:gap-4 sm:overflow-x-hidden sm:overflow-y-auto 2xl:w-30.25 2xl:gap-8",
          )}
        >
          {images.map((image, index) => (
            <li
              key={image.url + index}
              className={cn(
                "w-[calc((100%-36px)/4)] shrink-0 snap-start",
                side && "sm:h-[calc((100%-48px)/4)] sm:w-full 2xl:h-[calc((100%-96px)/4)]",
              )}
            >
              <button
                type="button"
                aria-label={`Show image ${index + 1}`}
                aria-current={index === active}
                onClick={() => api?.scrollTo(index)}
                className={cn(
                  "relative block aspect-121/119 w-full overflow-hidden rounded-xl bg-surface outline-2 -outline-offset-2 outline-transparent transition",
                  side && "sm:aspect-auto sm:h-full",
                  index === active ? "outline-brand" : "opacity-70 hover:opacity-100",
                )}
              >
                <Image
                  src={image.url}
                  alt=""
                  fill
                  sizes="121px"
                  className={photoClass}
                  onError={() => markBroken(image.url)}
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Carousel
        setApi={setApi}
        opts={{ loop: count > 1 }}
        aria-label="Product images"
        className="flex-1 overflow-hidden rounded-2xl bg-surface 2xl:rounded-[22px]"
      >
        <CarouselContent className="ml-0">
          {images.map((image, index) => (
            <CarouselItem key={image.url + index} className="pl-0">
              <ZoomLens src={image.url} className="aspect-622/572">
                <Image
                  src={image.url}
                  alt={image.alt}
                  fill
                  priority={index === 0}
                  sizes="(min-width: 1024px) 33vw, 100vw"
                  className={photoClass}
                  onError={() => markBroken(image.url)}
                />
              </ZoomLens>
            </CarouselItem>
          ))}
        </CarouselContent>
        {count > 1 && (
          <>
            <button type="button" aria-label="Previous image" onClick={() => api?.scrollPrev()} className={cn(arrow, "left-3 sm:left-4 2xl:left-5")}>
              <ChevronLeftIcon className="size-5 -translate-x-px 2xl:size-6" strokeWidth={2.25} />
            </button>
            <button type="button" aria-label="Next image" onClick={() => api?.scrollNext()} className={cn(arrow, "right-3 sm:right-4 2xl:right-5")}>
              <ChevronRightIcon className="size-5 translate-x-px 2xl:size-6" strokeWidth={2.25} />
            </button>
          </>
        )}
      </Carousel>
    </div>
  );
}
