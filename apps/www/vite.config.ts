import { anchors } from '@mdsvex/plugin-anchors';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vite';

import { toc } from './src/lib/toc.ts';

export default defineConfig({
  plugins: [
    mdsvex({ extensions: ['.svx'], heading_ids: true, plugins: [anchors()], parse_plugins: [toc()] }),
    sveltekit({
      adapter: adapter(),
    }),
  ],
  environments: {
    client: {
      resolve: { conditions: ['module', 'browser', 'development|production', '@quantm/source'] },
    },
    ssr: {
      resolve: { conditions: ['module', 'node', 'development|production', '@quantm/source'] },
    },
  },
});
