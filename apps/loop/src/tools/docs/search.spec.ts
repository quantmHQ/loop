import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { SEARCH_SCHEMA, search } from './search';

const base = mkdtempSync(join(tmpdir(), 'quantm-docs-search-'));
const root = join(base, 'docs');

mkdirSync(root, { recursive: true });

const file = (path: string, text: string): void => {
  mkdirSync(join(root, path, '..'), { recursive: true });
  writeFileSync(join(root, path), text);
};

file(
  '261210-01-alpha/01-brief.md',
  '---\ntitle: Invite Pipeline\ndescription: Resend the invite email\n---\n\n# Invite\n\n## Implementation References\n\n- `apps/api/src/invite.ts:12`\n',
);
file(
  '261210-02-beta/01-brief.md',
  '---\ntitle: Prisma Standards\ndescription: Migration naming\n---\n\n# Prisma\n\n## Implementation References\n\n- `libs/db/missing.sql`\n',
);
process.chdir(base);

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

describe('docs search', () => {
  afterAll(() => {
    process.chdir(tmpdir());
    rmSync(base, { recursive: true, force: true });
  });

  it('ranks keywords', () => {
    expect(hits(run({ query: 'invite email resend' }))[0]).toBe('261210-01-alpha');
    expect(hits(run({ query: 'prisma migration naming' }))[0]).toBe('261210-02-beta');
  });

  it('honours the limit', () => {
    expect(hits(run({ query: 'invite prisma', limit: 1 }))).toHaveLength(1);
  });

  it('maps a repo path to the record that cites it', () => {
    const found = run({ path: 'apps/api/src/invite.ts' });

    expect(found).toContain('261210-01-alpha');
    expect(found).toContain('`apps/api/src/invite.ts`');
  });

  it('flags a reference whose path is gone', () => {
    expect(run({ path: 'libs/db/missing.sql' })).toContain('(missing)');
  });

  it('probes a reference from the project root, not the cwd', () => {
    file('../apps/api/src/invite.ts', '');
    mkdirSync(join(base, '.agents', 'quantm'), { recursive: true });
    process.chdir(root);

    expect(run({ path: 'apps/api/src/invite.ts' })).not.toContain('(missing)');

    process.chdir(base);
  });

  it('falls back to a name search when nothing references the path', () => {
    expect(run({ path: 'apps/nothing/here.ts' })).toContain('by name');
  });

  it('returns no matches on unrelated text', () => {
    expect(run({ query: 'zzzznope' })).toBe('no matches');
  });

  it('rejects query and path together', () => {
    expect(() => SEARCH_SCHEMA.parse({ query: 'a', path: 'b' })).toThrow();
  });
});
