declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/**
 * Queues a gtag command. Pushes `args` as a single entry — the arguments array
 * itself, matching the stub in Google's snippet — and gtag.js drains the queue
 * once it loads. Without a dataLayer (GA never mounted: no consent or no ID)
 * the call is silently dropped.
 */
export function gtag(...args: unknown[]): void {
  if (window.dataLayer) {
    window.dataLayer.push(args);
  }
}
