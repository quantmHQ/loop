import { SEARCH_SCHEMA, search } from './search';

const ctx = {} as Parameters<typeof search.run>[1];

interface Input {
  query?: string;
  path?: string;
  limit?: number;
}

interface Text {
  text: string;
}

interface Output {
  content: Text[];
}

const run = (input: Input): string =>
  (search.run(input, ctx) as unknown as Output).content[0]?.text ?? '';

const hits = (text: string): string[] =>
  text
    .split('\n\n')
    .map(block => (block.split('\n')[0] ?? '').split(' ')[0] ?? '')
    .filter(id => id !== '');

describe('search', () => {
  it('ranks keywords against the stock oracle', () => {
    expect(hits(run({ query: 'invite email resend' }))[0]).toBe('wiki/domains/auth/invite-pipeline');
    expect(hits(run({ query: 'prisma migration naming' }))[0]).toBe('wiki/concepts/prisma-standards');
  });

  it('ranks the witness arms above the contract page', () => {
    const found = hits(run({ query: 'witness scoring contract' }));
    const arms = found.indexOf('wiki/domains/grading-engine/scoring-routes/witness-arms');
    const contract = found.indexOf('wiki/concepts/scoring-contract');

    expect(arms).toBeGreaterThanOrEqual(0);
    expect(arms).toBeLessThan(contract);
  });

  it('honours the limit', () => {
    expect(hits(run({ query: 'auth', limit: 2 }))).toHaveLength(2);
  });

  it('maps a repo path to every page that references it', () => {
    const found = run({ path: 'apps/api/src/modules/cortex/booklets/build.ts' });

    expect(found).toContain('wiki/domains/grading-engine/booklet');
    expect(found).toContain('`apps/api/src/modules/cortex/booklets/build.ts`');
  });

  it('flags a reference whose path is gone', () => {
    expect(run({ path: 'libs/tensors/prisma/sql/search.sql' })).toContain('(missing)');
  });

  it('falls back to a name search when nothing references the path', () => {
    expect(run({ path: 'apps/flywheel/src/main.ts' })).toContain('by name');
  });

  it('returns no matches on unrelated text', () => {
    expect(run({ query: 'zzzznope' })).toBe('no matches');
  });

  it('rejects query and path together', () => {
    expect(() => SEARCH_SCHEMA.parse({ query: 'a', path: 'b' })).toThrow();
  });
});
