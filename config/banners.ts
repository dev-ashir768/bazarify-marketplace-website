import type { HomeBanners } from "@/types/catalog";

/**
 * Built-in artwork, shown in any home page slot that has no banners uploaded from the admin
 * portal yet (or when the API can't be reached).
 */
export const fallbackBanners: HomeBanners = {
  hero: [
    { id: "bn_hero_1", image: "/images/banners/ayesha-collection.png", alt: "Ayesha Collection — Everyday elegance, for every you" },
    { id: "bn_hero_2", image: "/images/banners/ayesha-collection.png", alt: "Ayesha Collection — New arrivals" },
    { id: "bn_hero_3", image: "/images/banners/ayesha-collection.png", alt: "Ayesha Collection — Festive edit" },
  ],
  side: [
    [
      { id: "bn_jersey", image: "/images/banners/jersey.png", alt: "The Jersey collection" },
      { id: "bn_beat_2", image: "/images/banners/feel-every-beat.png", alt: "Feel every beat — new drop" },
    ],
    [
      { id: "bn_beat", image: "/images/banners/feel-every-beat.png", alt: "Feel every beat — powerful dynamic drivers" },
      { id: "bn_jersey_2", image: "/images/banners/jersey.png", alt: "The Jersey collection — match day" },
    ],
  ],
};
