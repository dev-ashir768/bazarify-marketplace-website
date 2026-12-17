import type { NextConfig } from "next";

const API_URL = (process.env.API_URL ?? "http://localhost:8003/api/v1").replace(/\/$/, "");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  // Browser calls and backend media (/api/v1/media/...) go through our own origin: no CORS,
  // and the API host never ends up in the client bundle.
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${API_URL}/:path*` }];
  },
  // Product images come from many vendor hosts, and the backend already serves sized
  // AVIF/WebP variants, so Next's optimizer would only add a second hop.
  images: { unoptimized: true },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  /**
   * Storefront Data Cache profiles (used by `"use cache"` + cacheLife in services/).
   * Admin mutations still bust tags immediately via POST /api/revalidate (expire: 0).
   *
   * stale     — client router can reuse without a network check
   * revalidate — server serves stale and refreshes in the background
   * expire    — without traffic, next hit waits for a fresh compute
   */
  cacheLife: {
    /** Home/browse shelves — change often via sync + ranking. */
    browse: {
      stale: 300,
      revalidate: 120,
      expire: 3600,
    },
    /** Product PDP + related — busted on edit; otherwise warm for the day. */
    product: {
      stale: 300,
      revalidate: 900,
      expire: 86400,
    },
    /** Stores / categories / banners / review summaries — mostly admin-driven. */
    shelf: {
      stale: 600,
      revalidate: 1800,
      expire: 86400,
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-DNS-Prefetch-Control", value: "on" }, ...securityHeaders],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
