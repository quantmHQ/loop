import { anchors } from '@mdsvex/plugin-anchors';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vite';

import { toc } from './src/lib/toc.ts';

export default defineConfig({
  plugins: [
    // Content is .svx and never a route: mdsvex compiles the Svelte markup
    // the pages carry, and sveltekit() keeps its default extensions so no .md
    // can become a page by landing under routes/.
    mdsvex({ extensions: ['.svx'], heading_ids: true, plugins: [anchors()], parse_plugins: [toc()] }),
    sveltekit({
      // adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
      // If your environment is not supported, or you settled on a specific environment, switch out the adapter.
      // See https://svelte.dev/docs/kit/adapters for more information about adapters.
      adapter: adapter(),
    }),
  ],
  // Resolves @quantm.io/ui from source: no dist/ exists for its `types` and
  // `svelte` conditions to point at, so @quantm/source maps every export into
  // libs/ui/src/lib/. The arrays replace Vite's defaults, so the defaults are
  // restated; client and ssr differ only in browser against node.
  // vite-plugin-svelte appends `svelte` itself, and customConditions in
  // tsconfig.base.json is the compiler-side twin.
  environments: {
    client: {
      resolve: { conditions: ['module', 'browser', 'development|production', '@quantm/source'] },
    },
    ssr: {
      resolve: { conditions: ['module', 'node', 'development|production', '@quantm/source'] },
    },
  },
});
