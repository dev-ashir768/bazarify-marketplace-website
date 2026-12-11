import type { NextConfig } from "next";

const API_URL = (process.env.API_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "");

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
