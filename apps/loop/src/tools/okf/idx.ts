import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve as absolute, basename, dirname, join, relative } from 'node:path';

import { loadConfig } from '../../config.js';
import { type Doc, ranker } from './ranker.js';

export interface Section {
  name: string;
  line: number;
  text: string;
}

export interface Ref {
  path: string;
  line?: string;
  note: string;
}

export interface Page {
  id: string;
  path: string;
  kind: string;
  title: string;
  desc: string;
  donts: string;
  parent?: string;
  body: string;
  sections: Section[];
  to: string[];
  adrs: string[];
  refs: Ref[];
}

export interface Index {
  root: string;
  pages: Page[];
  docs: Doc[];
  at: Map<string, Page>;
  log: string;
}

const FRONT = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const LINK = /\]\(([^)\s]+)\)/g;
const BULLET = /^- `([^`]+)`/;
const SUFFIX = /:(\d+(?:-\d+)?)$/;
const NOTE = /^\s*[—-]\s*(.*)$/;
const HEADING = /^## (.+)$/;
const FENCE = /^\s*(```|~~~)/;

const strip = (value: string): string => value.replace(/^["']/, '').replace(/["']$/, '');

/** Splits flat frontmatter keys from the body; block scalars degrade to empty values. */
const meta = (text: string): { keys: Record<string, string>; body: string } => {
  const match = FRONT.exec(text);

  if (match === null) return { keys: {}, body: text };

  const keys: Record<string, string> = {};

  for (const line of (match[1] ?? '').split(/\r?\n/)) {
    const at = line.indexOf(':');

    if (at < 0) continue;

    keys[line.slice(0, at).trim()] = strip(line.slice(at + 1).trim());
  }

  return { keys, body: text.slice(match[0].length) };
};

/** H2 sections outside code fences; each keeps its heading line. */
const split = (body: string): Section[] => {
  const lines = body.split(/\r?\n/);
  const out: Section[] = [];
  let fence = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';

    if (FENCE.test(line)) fence = !fence;

    const heading = fence ? null : HEADING.exec(line);

    if (heading?.[1] !== undefined) out.push({ name: heading[1].trim(), line: i + 1, text: '' });
  }

  for (let i = 0; i < out.length; i += 1) {
    const section = out[i];

    if (section === undefined) continue;

    const next = out[i + 1];
    const start = section.line - 1;
    const end = next === undefined ? lines.length : next.line - 1;

    section.text = lines.slice(start, end).join('\n').trimEnd();
  }

  return out;
};

/** A link into the records root names a record: the first segment under it, claim-shaped. */
const record = (rel: string): string | undefined => {
  const config = loadConfig();
  const prefix = relative(config.okf.path, config.adrs.path);

  if (prefix === '' || !rel.startsWith(`${prefix}/`)) return undefined;

  const first = rel.slice(prefix.length + 1).split('/')[0];

  return first !== undefined && /^\d+(?:-\d+)?-/.test(first) ? first : undefined;
};

/** Bundle-internal links become page ids, links into the records root become cited ADRs. */
const links = (body: string, path: string, root: string): { to: string[]; adrs: string[] } => {
  const to = new Set<string>();
  const adrs = new Set<string>();

  for (const match of body.matchAll(LINK)) {
    const target = (match[1] ?? '').split('#')[0] ?? '';

    if (target === '' || /^[a-z]+:/i.test(target)) continue;

    const rel = relative(root, absolute(dirname(path), target));

    if (!rel.startsWith('..')) {
      to.add(rel.replace(/\.md$/, ''));
      continue;
    }

    const adr = record(rel) ?? /(?:^|\/)src\/(\d{5}-[^/]+)\//.exec(rel)?.[1];

    if (adr !== undefined) adrs.add(adr);
  }

  return { to: [...to], adrs: [...adrs] };
};

/** Reads the `Implementation References` section — its name is the authoring contract; a renamed heading yields no refs. */
const refs = (sections: Section[]): Ref[] => {
  const section = sections.find((s) => s.name === 'Implementation References');

  if (section === undefined) return [];

  return section.text.split(/\r?\n/).flatMap((line) => {
    const bullet = BULLET.exec(line);

    if (bullet?.[1] === undefined) return [];

    const raw = bullet[1];
    const suffix = SUFFIX.exec(raw);
    const note = NOTE.exec(line.slice(bullet[0].length))?.[1] ?? '';

    return [
      { path: suffix === null ? raw : raw.slice(0, -suffix[0].length), line: suffix?.[1], note },
    ];
  });
};

const page = (file: string, root: string): Page => {
  const { keys, body } = meta(readFileSync(file, 'utf8'));
  const id = relative(root, file).replace(/\.md$/, '');
  const sections = split(body);
  const linked = links(body, file, root);

  return {
    id,
    path: file,
    kind: keys.type ?? '',
    title: keys.title ?? /^# (.+)$/m.exec(body)?.[1] ?? id,
    desc: keys.description ?? '',
    donts: keys.donts ?? '',
    parent: keys.parent,
    body,
    sections,
    to: linked.to,
    adrs: linked.adrs,
    refs: refs(sections),
  };
};

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? walk(join(dir, entry.name))
      : entry.name.endsWith('.md')
        ? [join(dir, entry.name)]
        : [],
  );

/** Spec pages carry no description; the catalog holds one line each. */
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

/** The configured OKF bundle root; the walk-up default lives in config. */
const find = (): string => loadConfig().okf.path;

let cache: { stamp: string; idx: Index } | undefined;

const stamp = (root: string): string => {
  const files = [join(root, 'index.md'), ...walk(root)].filter((file) => existsSync(file));

  return files.map((f) => `${f}:${statSync(f).mtimeMs}`).join('|');
};

/** OKF reserved names: index is the catalog, log is the log tool's data. A file without `type` is not a concept. */
const RESERVED = new Set(['index.md', 'log.md']);

const build = (root: string): Index => {
  const log = join(root, 'log.md');
  const pages = walk(root)
    .filter((file) => !RESERVED.has(basename(file)))
    .map((file) => page(file, root))
    .filter((p) => p.kind !== '');
  const desc = specs(root);

  for (const p of pages) {
    const slug = /(?:^|\/)specs\/(.+)$/.exec(p.id)?.[1];

    if (p.kind === 'Spec' && p.desc === '' && slug !== undefined) p.desc = desc.get(slug) ?? '';
  }

  return {
    root,
    pages,
    docs: ranker.build(pages),
    at: new Map(pages.map((p) => [p.id, p])),
    log: existsSync(log) ? readFileSync(log, 'utf8') : '',
  };
};

/**
 * Loads the index, rebuilding when any probed file moved — a compile can rewrite
 * the bundle while a session is live. The mtime sweep runs on every load; it costs
 * far less than the reparse it guards.
 */
const load = (): Index => {
  const root = find();

  if (!existsSync(root)) throw new Error(`okf bundle not found: ${root}`);

  const now = `${root}|${stamp(root)}`;

  if (cache?.stamp !== now) cache = { stamp: now, idx: build(root) };

  return cache.idx;
};

/** Resolves the id, treating a folder as its index page. */
const resolve = (idx: Index, input: string): Page | undefined => {
  const id = input
    .trim()
    .replace(/^\.\//, '')
    .replace(/^adrs\//, '')
    .replace(/\.md$/, '')
    .replace(/\/$/, '');

  return idx.at.get(id) ?? idx.at.get(`${id}/index`);
};

const trim = (path: string): string => path.trim().replace(/\/+$/, '');

/** A reference covers a path when they are equal, the reference is a parent, or the path is a parent. */
const covers = (ref: Ref, path: string): boolean => {
  const a = trim(ref.path);
  const b = trim(path);

  return a === b || b.startsWith(`${a}/`) || a.startsWith(`${b}/`);
};

/** Probes a reference from the project root. */
const exists = (_idx: Index, path: string): boolean =>
  existsSync(absolute(loadConfig().root, path));

export const idx = { load, resolve, covers, exists };
