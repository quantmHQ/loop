export interface RankedDoc {
  id: string;
  title: string[];
  desc: string[];
  at: string[];
  body: string[];
}

export interface Hit {
  id: string;
  score: number;
}

export interface RankerSource {
  id: string;
  title: string;
  desc: string;
  body: string;
}

type Field = 'title' | 'desc' | 'at' | 'body';

const FIELDS: Field[] = ['title', 'desc', 'at', 'body'];
const WEIGHT: Record<Field, number> = { title: 4, desc: 2.5, at: 2, body: 1 };
const CAP: Record<Field, number> = { title: 2, desc: 3, at: 2, body: 5 };
const TOKEN = /[^\p{L}\p{N}]+/u;

const tokenize = (text: string): string[] =>
  text
    .toLowerCase()
    .split(TOKEN)
    .filter(token => token !== '');

const count = (tokens: string[], term: string): number => {
  const prefix = Array.from(term).length >= 4;
  let n = 0;

  for (const token of tokens) if (token === term || (prefix && token.startsWith(term))) n += 1;

  return n;
};

const weigh = (doc: RankedDoc, term: string): number => {
  let tf = 0;

  for (const f of FIELDS) {
    const n = count(doc[f], term);

    if (n > 0) tf += Math.min(n, CAP[f]) * WEIGHT[f];
  }

  return tf;
};

const build = (pages: RankerSource[]): RankedDoc[] =>
  pages.map(page => ({
    id: page.id,
    title: tokenize(page.title),
    desc: tokenize(page.desc),
    at: tokenize(page.id),
    body: tokenize(page.body),
  }));

const rank = (docs: RankedDoc[], query: string, limit: number): Hit[] => {
  const terms = [...new Set(tokenize(query))].slice(0, 50);

  if (terms.length === 0 || docs.length === 0) return [];

  const total = docs.length;
  const freq = new Map<string, number>();
  const weighed: Map<string, number>[] = [];

  for (const doc of docs) {
    const tf = new Map<string, number>();

    for (const term of terms) {
      const n = weigh(doc, term);

      tf.set(term, n);

      if (n > 0) freq.set(term, (freq.get(term) ?? 0) + 1);
    }

    weighed.push(tf);
  }

  const hits: Hit[] = [];

  for (const [i, doc] of docs.entries()) {
    let score = 0;

    for (const term of terms) {
      const df = freq.get(term) ?? 0;
      const tf = weighed[i].get(term) ?? 0;

      if (tf > 0) score += tf * Math.log(1 + (total - df + 0.5) / (df + 0.5));
    }

    if (score > 0) hits.push({ id: doc.id, score: Math.round(score * 100) / 100 });
  }

  return hits.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, limit);
};

export const ranker = { build, rank };
