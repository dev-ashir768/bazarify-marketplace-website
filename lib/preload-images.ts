/**
 * Warms the browser cache for images that are about to scroll into view, a few at a time and only
 * when the browser is idle, so scrolling never waits on the network or competes with visible work.
 */
const seen = new Set<string>();
const CONCURRENCY = 4;

export function preloadImages(urls: string[]) {
  if (typeof window === "undefined") return;
  const queue = urls.filter((u) => u && !seen.has(u));
  queue.forEach((u) => seen.add(u));
  const idle = (fn: () => void) => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(fn, { timeout: 1500 });
    else setTimeout(fn, 120);
  };

  const next = () => {
    const url = queue.shift();
    if (!url) return;
    const img = new Image();
    img.decoding = "async";
    img.onload = img.onerror = () => idle(next);
    img.src = url;
  };
  for (let i = 0; i < CONCURRENCY; i++) idle(next);
}
