import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';

const ORIGIN = 'https://quantm.io';

/**
 * Legacy and shorthand path redirects (`301`). Redirects live in the Node hook
 * because Firebase App Hosting ignores `firebase.json` `hosting.redirects` and
 * `apphosting.yaml` provides no redirect schema.
 */
const REDIRECTS: Record<string, string> = {
  '/flight-record': '/all-you-need-is-a-design-document',
  '/privacy': '/legal/privacy-policy',
  '/terms': '/legal/terms-of-service',
};

const strip = (path: string): string => (path.length > 1 ? path.replace(/\/+$/, '') || '/' : path);

/**
 * Canonicalizes host and trailing slashes and applies retired-route redirects
 * before SvelteKit resolves routes.
 *
 * - **Host:** Redirects `www.quantm.io` (from Cloud Run `x-forwarded-host`) to apex with stripped path in one hop.
 * - **Trailing slash:** Strips non-root trailing slashes to match SvelteKit's `trailingSlash = 'never'` default.
 * - **Retired routes:** Applies {@link REDIRECTS} after slash canonicalization.
 */
export const handle: Handle = ({ event, resolve }) => {
  const forwarded = event.request.headers.get('x-forwarded-host');
  const raw = (forwarded?.split(',')[0] ?? event.url.hostname).trim().toLowerCase();
  const host = raw.split(':')[0];
  const path = strip(event.url.pathname);

  if (host === 'www.quantm.io') {
    redirect(301, `${ORIGIN}${path}${event.url.search}`);
  }

  if (path !== event.url.pathname) {
    redirect(301, `${path}${event.url.search}`);
  }

  const target = REDIRECTS[path];
  if (target) {
    redirect(301, `${target}${event.url.search}`);
  }

  return resolve(event);
};
