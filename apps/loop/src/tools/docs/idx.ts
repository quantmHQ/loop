import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { loadConfig } from '../../config.js';
import { type Ref, type Section, meta, refs, split } from '../../core/markdown.js';
import { type Doc, ranker } from '../../core/ranker.js';

export interface Document {
  id: string;
  path: string;
  record: string;
  title: string;
  desc: string;
  body: string;
  sections: Section[];
  refs: Ref[];
}

export interface Record {
  id: string;
  path: string;
  slug: string;
  title: string;
  desc: string;
  documents: Document[];
}

export interface Index {
  root: string;
  records: Record[];
  documents: Document[];
  docs: Doc[];
  at: Map<string, Record | Document>;
}

/** Claim-named folder or file: `20261210-02-custom-config`, `00003-alpha`. */
const CLAIM = /^(\d+(?:-\d+)?|[0-9]{8}-\d+)-(.+)$/;

const slug = (name: string): string => CLAIM.exec(name)?.[2] ?? name;

const document = (file: string, record: string, root: string): Document => {
  const { keys, body } = meta(readFileSync(file, 'utf8'));
  const id = relative(root, file).replace(/\.md$/, '');
  const sections = split(body);

  return {
    id,
    path: file,
    record,
    title: keys.title ?? /^# (.+)$/m.exec(body)?.[1] ?? id,
    desc: keys.description ?? '',
    body,
    sections,
    refs: refs(sections),
  };
};

const entry = (dir: string, name: string): Record => {
  const path = join(dir, name);

  return { id: name, path, slug: slug(name), title: name, desc: '', documents: [] };
};

/** A record is a claim-named folder with its documents, or a claim-named file standing alone. */
const walk = (root: string): Record[] =>
  readdirSync(root, { withFileTypes: true })
    .filter((e) => !e.name.startsWith('.'))
    .flatMap((e) => {
      if (e.isDirectory()) {
        if (CLAIM.exec(e.name) === null) return [];

        const rec = entry(root, e.name);

        rec.documents = readdirSync(join(root, e.name))
          .filter((f) => f.endsWith('.md'))
          .sort()
          .map((f) => document(join(root, e.name, f), rec.id, root));

        return [rec];
      }

      if (!e.name.endsWith('.md') || CLAIM.exec(e.name.replace(/\.md$/, '')) === null) return [];

      const rec = entry(root, e.name.replace(/\.md$/, ''));

      rec.documents = [document(join(root, e.name), rec.id, root)];

      return [rec];
    })
    .sort((a, b) => (a.id < b.id ? -1 : 1));

/** A record speaks through its documents: first title and description win. */
const describe = (records: Record[]): void => {
  for (const rec of records) {
    rec.title = rec.documents[0]?.title ?? rec.id;
    rec.desc = rec.documents.find((d) => d.desc !== '')?.desc ?? '';
  }
};

/** Every record and document as one rankable page; the record ranks ahead of its documents. */
const flat = (records: Record[]): Document[] =>
  records.flatMap((rec) => {
    const head: Document = {
      id: rec.id,
      path: rec.path,
      record: rec.id,
      title: rec.title,
      desc: rec.desc,
      body: rec.documents.map((d) => d.body).join('\n'),
      sections: [],
      refs: rec.documents.flatMap((d) => d.refs),
    };

    return [head, ...rec.documents];
  });

const find = (): string => loadConfig().adrs.path;

let cache: { stamp: string; idx: Index } | undefined;

const walkFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? walkFiles(join(dir, e.name))
      : e.name.endsWith('.md')
        ? [join(dir, e.name)]
        : [],
  );

const stamp = (root: string): string =>
  walkFiles(root)
    .map((f) => `${f}:${statSync(f).mtimeMs}`)
    .join('|');

const build = (root: string): Index => {
  const records = walk(root);

  describe(records);

  const documents = records.flatMap((r) => r.documents);
  const at = new Map<string, Record | Document>();

  for (const rec of records) at.set(rec.id, rec);
  for (const doc of documents) at.set(doc.id, doc);

  return { root, records, documents, docs: ranker.build(flat(records)), at };
};

/** Loads the records index, rebuilding when any file moved. */
const load = (): Index => {
  const root = find();

  if (!existsSync(root)) throw new Error(`records not found: ${root}`);

  const now = `${root}|${stamp(root)}`;

  if (cache?.stamp !== now) cache = { stamp: now, idx: build(root) };

  return cache.idx;
};

/** Resolves a record or document id; `.md` and a trailing slash are tolerated. */
const resolve = (index: Index, input: string): Record | Document | undefined => {
  const id = input.trim().replace(/^\.\//, '').replace(/\.md$/, '').replace(/\/$/, '');

  return index.at.get(id);
};

const trim = (path: string): string => path.trim().replace(/\/+$/, '');

/** A reference covers a path when they are equal, the reference is a parent, or the path is a parent. */
const covers = (ref: Ref, path: string): boolean => {
  const a = trim(ref.path);
  const b = trim(path);

  return a === b || b.startsWith(`${a}/`) || a.startsWith(`${b}/`);
};

const exists = (path: string): boolean => existsSync(path);

export const idx = { load, resolve, covers, exists };
