import { anchors } from '@mdsvex/plugin-anchors';
import adapter from '@sveltejs/adapter-auto';
import { sveltekit } from '@sveltejs/kit/vite';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    mdsvex({ extensions: ['.md'], heading_ids: true, plugins: [anchors()] }),
    sveltekit({
      extensions: ['.svelte', '.md'],
      compilerOptions: {
        // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
        runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true),
      },

      // adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
      // If your environment is not supported, or you settled on a specific environment, switch out the adapter.
      // See https://svelte.dev/docs/kit/adapters for more information about adapters.
      adapter: adapter(),
      prerender: {
        entries: ['/', '/blog', '/blog/golang-channels', '/blog/golang-sync', '/flight-record'],
      },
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
