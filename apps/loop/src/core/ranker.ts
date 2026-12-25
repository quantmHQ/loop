export interface RankedDoc {
  id: string;
  title: string[];
  desc: string[];
  path: string[];
  body: string[];
}

export interface Hit {
  id: string;
  score: number;
}

/** The fields the ranker reads; any page-shaped value satisfies it. */
export interface RankerSource {
  id: string;
  title: string;
  desc: string;
  body: string;
}

type Field = 'title' | 'desc' | 'path' | 'body';

const FIELDS: Field[] = ['title', 'desc', 'path', 'body'];
const WEIGHT: Record<Field, number> = { title: 4, desc: 2.5, path: 2, body: 1 };
const CAP: Record<Field, number> = { title: 2, desc: 3, path: 2, body: 5 };
const TOKEN = /[^\p{L}\p{N}]+/u;

const tokenize = (text: string): string[] =>
  text
    .toLowerCase()
    .split(TOKEN)
    .filter(token => token !== '');

const count = (tokens: string[], term: string): number => {
  // Terms of 4+ characters also match by prefix; shorter terms match exactly.
  const prefix = [...term].length >= 4;
  let n = 0;

  for (const token of tokens) if (token === term || (prefix && token.startsWith(term))) n += 1;

  return n;
};

const build = (pages: RankerSource[]): RankedDoc[] =>
  pages.map(page => ({
    id: page.id,
    title: tokenize(page.title),
    desc: tokenize(page.desc),
    path: tokenize(page.id),
    body: tokenize(page.body),
  }));

/** Port of okf's `pkg/okf/search.go` ranking: IDF times capped, field-weighted term frequency. */
const rank = (docs: RankedDoc[], query: string, limit: number): Hit[] => {
  const terms = tokenize(query).slice(0, 50);

  if (terms.length === 0 || docs.length === 0) return [];

  const total = docs.length;
  const freq = new Map<string, number>();

  for (const term of new Set(terms))
    freq.set(term, docs.filter(doc => FIELDS.some(f => count(doc[f], term) > 0)).length);

  const hits: Hit[] = [];

  for (const doc of docs) {
    let score = 0;

    for (const term of terms) {
      const df = freq.get(term) ?? 0;

      if (df === 0) continue;

      let tf = 0;

      for (const f of FIELDS) {
        const n = count(doc[f], term);

        if (n > 0) tf += Math.min(n, CAP[f]) * WEIGHT[f];
      }

      if (tf > 0) score += tf * Math.log(1 + (total - df + 0.5) / (df + 0.5));
    }

    if (score > 0) hits.push({ id: doc.id, score: Math.round(score * 100) / 100 });
  }

  return hits.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1)).slice(0, limit);
};

export const ranker = { build, rank };
