import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { SHOW_SCHEMA, show } from './show.js';

const base = mkdtempSync(join(tmpdir(), 'quantm-docs-show-'));
const root = join(base, 'docs');

mkdirSync(root, { recursive: true });

const file = (path: string, text: string): void => {
  mkdirSync(join(root, path, '..'), { recursive: true });
  writeFileSync(join(root, path), text);
};

file(
  '20261210-01-alpha/01-brief.md',
  '---\ntitle: Alpha Brief\ndescription: The pitch\n---\n\n# Alpha\n\n## Problem\n\nThe problem.\n\n## Solution\n\nThe fix.\n',
);
file('20261210-01-alpha/02-plan.md', '---\ntitle: Alpha Plan\n---\n\n# Plan\n\n## Steps\n\nOne step.\n');
file('00002-beta.md', '---\ntitle: Beta Note\n---\n\n# Beta\n\n## Notes\n\nFlat record.\n');
process.chdir(base);

const ctx = {} as Parameters<typeof show>[1];

interface Shown {
  content: { text: string }[];
  isError?: boolean;
}

const run = (input: { page: string; section?: string; full?: boolean }): Shown => show(input, ctx) as unknown as Shown;

const text = (input: { page: string; section?: string; full?: boolean }): string => run(input).content[0]?.text ?? '';

describe('docs show', () => {
  afterAll(() => {
    process.chdir(tmpdir());
    rmSync(base, { recursive: true, force: true });
  });

  it('outlines a record with its documents', () => {
    const found = text({ page: '20261210-01-alpha' });

    expect(found).toContain('[Record]');
    expect(found).toContain('20261210-01-alpha/01-brief');
    expect(found).toContain('20261210-01-alpha/02-plan');
    expect(found).toContain('Problem');
    expect(found).not.toContain('The problem.');
  });

  it('outlines a document', () => {
    const found = text({ page: '20261210-01-alpha/02-plan' });

    expect(found).toContain('[Document]');
    expect(found).toContain('Steps');
    expect(found).not.toContain('One step.');
  });

  it('tolerates .md and a trailing slash', () => {
    expect(text({ page: '20261210-01-alpha/02-plan.md' })).toContain('Alpha Plan');
    expect(text({ page: '20261210-01-alpha/' })).toContain('[Record]');
  });

  it('returns one section verbatim', () => {
    const found = text({ page: '20261210-01-alpha/01-brief', section: 'Solution' });

    expect(found).toContain('## Solution');
    expect(found).not.toContain('## Problem');
  });

  it('returns the whole body only with full', () => {
    const outline = text({ page: '20261210-01-alpha/01-brief' });
    const full = text({ page: '20261210-01-alpha/01-brief', full: true });

    expect(outline.length).toBeLessThan(full.length);
    expect(full).toContain('The problem.');
  });

  it('reads a flat record', () => {
    expect(text({ page: '00002-beta' })).toContain('Beta Note');
  });

  it('reports an unknown page as not_found', () => {
    const found = run({ page: '20261210-09-nope' });

    expect(found.isError).toBe(true);
    expect(found.content[0]?.text).toBe('not_found: 20261210-09-nope');
  });

  it('hints the valid sections on a section miss', () => {
    const found = run({ page: '20261210-01-alpha/01-brief', section: 'Nope' });

    expect(found.isError).toBe(true);
    expect(found.content[0]?.text).toContain('not_found: 20261210-01-alpha/01-brief#Nope — sections:');
    expect(found.content[0]?.text).toContain('Solution');
  });

  it('rejects section and full together', () => {
    expect(() => SHOW_SCHEMA.parse({ page: '20261210-01-alpha', section: 'Problem', full: true })).toThrow();
  });
});
