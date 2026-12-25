import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { config } from '~/config';
import { CLAIM, files, markdown, ranker, type RankedDoc, type Ref, type Sheet } from '~/core';

export interface Document extends Omit<Sheet, 'keys'> {
  record: string;
}

export interface Dossier {
  id: string;
  path: string;
  slug: string;
  title: string;
  desc: string;
  documents: Document[];
  refs: Ref[];
}

export interface Index {
  root: string;
  records: Dossier[];
  documents: Document[];
  docs: RankedDoc[];
  at: Map<string, Dossier | Document>;
}

const slug = (name: string): string => CLAIM.exec(name)?.[2] ?? name;

const document = (file: string, record: string, root: string): Document => ({ ...markdown.page(file, root), record });

const entry = (dir: string, name: string): Dossier => ({
  id: name,
  path: join(dir, name),
  slug: slug(name),
  title: name,
  desc: '',
  documents: [],
  refs: [],
});

const shelf = (root: string): Dossier[] =>
  readdirSync(root, { withFileTypes: true })
    .filter(e => !e.name.startsWith('.'))
    .flatMap(e => {
      if (e.isDirectory()) {
        if (CLAIM.exec(e.name) === null) return [];

        const dossier = entry(root, e.name);

        dossier.documents = readdirSync(join(root, e.name))
          .filter(f => f.endsWith('.md'))
          .sort()
          .map(f => document(join(root, e.name, f), dossier.id, root));

        return [dossier];
      }

      if (!e.name.endsWith('.md') || CLAIM.exec(e.name.replace(/\.md$/, '')) === null) return [];

      const dossier = entry(root, e.name.replace(/\.md$/, ''));

      dossier.documents = [document(join(root, e.name), dossier.id, root)];

      return [dossier];
    })
    .sort((a, b) => a.id.localeCompare(b.id));

const fill = (records: Dossier[]): void => {
  for (const dossier of records) {
    dossier.title = dossier.documents[0]?.title ?? dossier.id;
    dossier.desc = dossier.documents.find(d => d.desc !== '')?.desc ?? '';
    dossier.refs = dossier.documents.flatMap(d => d.refs);
  }
};

const flat = (records: Dossier[]): Document[] =>
  records.flatMap(dossier => {
    const head: Document = {
      id: dossier.id,
      path: dossier.path,
      record: dossier.id,
      title: dossier.title,
      desc: dossier.desc,
      body: dossier.documents.map(d => d.body).join('\n'),
      sections: [],
      refs: dossier.refs,
    };

    return [head, ...dossier.documents];
  });

const build = (root: string): Index => {
  const records = shelf(root);

  fill(records);

  const documents = records.flatMap(r => r.documents);
  const at = new Map<string, Dossier | Document>();

  for (const dossier of records) at.set(dossier.id, dossier);
  for (const doc of documents) at.set(doc.id, doc);

  return { root, records, documents, docs: ranker.build(flat(records)), at };
};

const load = files.keep(() => config.load().adrs.path, 'records not found', build);

const resolve = (index: Index, input: string): Dossier | Document | undefined => {
  const id = input.trim().replace(/^\.\//, '').replace(/\.md$/, '').replace(/\/$/, '');

  return index.at.get(id);
};

export const idx = { load, resolve };
