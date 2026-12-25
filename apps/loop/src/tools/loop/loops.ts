import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { ServerContext, ToolCallback } from '@modelcontextprotocol/server';

import { type Keys, markdown, ranker, type RankerSource } from '~/core';

import { entries, type Entry } from './entries';
import type { Space } from './leap';
import { type Kind, LOOPS_SCHEMA, type LoopsOutput } from './schemas';

type Roots = (ctx: ServerContext) => Promise<Pick<Space, 'dirs'>>;

interface Leaf {
  id: string;
  entry: Entry;
  keys: Keys;
  body: string;
}

const source = (id: string, keys: Keys, body: string): RankerSource => ({
  id,
  title: keys.title ?? '',
  desc: keys.description ?? '',
  body: [
    ...Object.entries(keys)
      .filter(([key]) => key !== 'title' && key !== 'description')
      .map(([, value]) => value),
    body,
  ].join(' '),
});

const kind = (keys: Keys): Kind => (keys.kind === 'inline' ? 'inline' : 'agent');

const run =
  (roots: Roots): ToolCallback<typeof LOOPS_SCHEMA> =>
  async ({ query }, ctx) => {
    const leaves: [string, Leaf][] = entries.scan((await roots(ctx)).dirs).flatMap(entry => {
      const id = entry.at.join('/');
      const { keys, body } = markdown.meta(readFileSync(join(entry.root, entry.file), 'utf8'));

      return Object.keys(keys).length === 0 ? [] : [[id, { id, entry, keys, body }]];
    });
    const pages = new Map(leaves);
    const docs = ranker.build([...pages.values()].map(({ id, keys, body }) => source(id, keys, body)));
    const matches = ranker.rank(docs, query, pages.size).flatMap(hit => {
      const leaf = pages.get(hit.id);

      return leaf === undefined
        ? []
        : [{ leap: leaf.entry.leap, about: leaf.keys.description ?? '', kind: kind(leaf.keys) }];
    });

    return {
      content: [{ type: 'text', text: JSON.stringify({ matches }) }],
      structuredContent: { matches } satisfies LoopsOutput,
    };
  };

export const loops = { run };
