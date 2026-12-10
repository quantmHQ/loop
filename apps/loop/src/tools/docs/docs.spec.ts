import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { DOCS_SCHEMA, docs } from './docs.js';

const base = mkdtempSync(join(tmpdir(), 'quantm-docs-dispatch-'));
const root = join(base, 'docs');

mkdirSync(root, { recursive: true });

mkdirSync(join(root, '20261210-01-alpha'), { recursive: true });
writeFileSync(
  join(root, '20261210-01-alpha', '01-brief.md'),
  '---\ntitle: Alpha\ndescription: First record\n---\n\n# Alpha\n\n## Problem\n\nA claim.\n',
);
process.chdir(base);

const ctx = {} as Parameters<typeof docs>[1];

describe('docs', () => {
  afterAll(() => {
    process.chdir(tmpdir());
    rmSync(base, { recursive: true, force: true });
  });

  it('rejects zero or two modes', () => {
    expect(DOCS_SCHEMA.safeParse({}).success).toBe(false);
    expect(
      DOCS_SCHEMA.safeParse({ next: { name: 'demo' }, show: { page: '20261210-01-alpha' } })
        .success,
    ).toBe(false);
  });

  it('dispatches one mode', () => {
    const shown = docs({ show: { page: '20261210-01-alpha' } }, ctx) as unknown as {
      content: { text: string }[];
    };

    expect(shown.content[0]?.text).toContain('20261210-01-alpha');
  });
});
