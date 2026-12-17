import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Sora } from "next/font/google";
import NextTopLoader from "nextjs-toploader";
import { preconnect } from "react-dom";

import { AppProviders } from "@/providers/app-providers";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

import "./globals.css";

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
};

/**
 * Product photos are served from the API's own host (absolute `media_url`s). Opening that
 * connection (DNS + TCP + TLS, ~0.6 s from Pakistan) as soon as the HTML arrives, instead of when
 * the first <img> is parsed, gets every product photo on screen that much sooner. Only for a public
 * https API host: a local or internal URL gains nothing.
 */
function mediaOrigin(): string | null {
  try {
    const u = new URL(process.env.API_URL ?? "");
    return u.protocol === "https:" ? u.origin : null;
  } catch {
    return null;
  }
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  const media = mediaOrigin();
  if (media) preconnect(media); // no crossOrigin: plain <img> requests use the credentialed connection
  return (
    <html
      lang="en"
      className={cn("h-full antialiased font-sans", sora.variable, jakarta.variable)}
    >
      <body className="flex min-h-full flex-col">
        <NextTopLoader color="#532093" height={3} showSpinner={false} />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
