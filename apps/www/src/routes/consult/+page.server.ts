import { redirect } from '@sveltejs/kit';

import type { PageServerLoad } from './$types';

/** Opts out of global prerendering in `+layout.ts` to issue a server redirect. */
export const prerender = false;

/** Redirects `/consult` with `303` (avoiding permanent `301` caching on the booking slug) to Google Calendar. */
export const load: PageServerLoad = () => {
  redirect(303, 'https://calendar.app.google/ZqN6NiqBm6kfMrYN6', { external: true });
};
