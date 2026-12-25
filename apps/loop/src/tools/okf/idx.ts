import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve as absolute } from 'node:path';

import { config } from '~/config';
import { CLAIM, files, markdown, ranker, type RankedDoc, type Ref, type Section, type Sheet } from '~/core';

export type { Ref, Section };

export interface Page extends Sheet {
  kind: string;
  donts: string;
  parent?: string;
  to: string[];
  adrs: string[];
}

export interface Bundle {
  root: string;
  pages: Page[];
  docs: RankedDoc[];
  at: Map<string, Page>;
  log: string;
}

const LINK = /\]\(([^)\s]+)\)/g;

interface Linked {
  to: string[];
  adrs: string[];
}

const links = (body: string, file: string, root: string, docs: string): Linked => {
  const to = new Set<string>();
  const adrs = new Set<string>();
  const prefix = relative(root, docs);

  for (const match of body.matchAll(LINK)) {
    const target = match[1].split('#')[0];

    if (target === '' || /^[a-z]+:/i.test(target)) continue;

    const rel = relative(root, absolute(dirname(file), target));

    if (!rel.startsWith('..')) {
      to.add(rel.replace(/\.md$/, ''));
      continue;
    }

    const first = rel.startsWith(`${prefix}/`) ? rel.slice(prefix.length + 1).split('/')[0] : undefined;

    if (first !== undefined && CLAIM.test(first)) adrs.add(first);
  }

  return { to: [...to], adrs: [...adrs] };
};

const page = (file: string, root: string, docs: string): Page => {
  const sheet = markdown.page(file, root);
  const linked = links(sheet.body, file, root, docs);

  return {
    ...sheet,
    kind: sheet.keys.type ?? '',
    donts: sheet.keys.donts ?? '',
    parent: sheet.keys.parent,
    to: linked.to,
    adrs: linked.adrs,
  };
};

const specs = (root: string): Map<string, string> => {
  const out = new Map<string, string>();
  const file = join(root, 'index.md');

  if (!existsSync(file)) return out;

  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^- \[([^\]]+)\]\((?:[^)]*\/)?specs\/[^)]+\)\s+[—-]\s+(.*)$/.exec(line);

    if (match?.[1] !== undefined && match[2] !== undefined) out.set(match[1], match[2].trim());
  }

  return out;
};

const RESERVED = new Set(['index.md', 'log.md']);

const build = (root: string): Bundle => {
  const log = join(root, 'log.md');
  const docs = config.load().adrs.path;
  const pages = files
    .tree(root)
    .filter(file => !RESERVED.has(basename(file.path)))
    .map(file => page(file.path, root, docs))
    .filter(p => p.kind !== '');
  const desc = specs(root);

  for (const p of pages) {
    const slug = /(?:^|\/)specs\/(.+)$/.exec(p.id)?.[1];

    if (p.kind === 'Spec' && p.desc === '' && slug !== undefined) p.desc = desc.get(slug) ?? '';
  }

  return {
    root,
    pages,
    docs: ranker.build(pages),
    at: new Map(pages.map(p => [p.id, p])),
    log: existsSync(log) ? readFileSync(log, 'utf8') : '',
  };
};

const load = files.keep(() => config.load().okf.path, 'okf bundle not found', build);

const resolve = (bundle: Bundle, input: string): Page | undefined => {
  const id = input
    .trim()
    .replace(/^\.\//, '')
    .replace(/^adrs\//, '')
    .replace(/\.md$/, '')
    .replace(/\/$/, '');

  return bundle.at.get(id) ?? bundle.at.get(`${id}/index`);
};

const label = (leaf: Page): string => (leaf.kind === '' ? 'Page' : leaf.kind);

export const idx = { load, resolve, label };
