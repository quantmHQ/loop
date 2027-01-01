import { SHOW_SCHEMA, show } from './show';

const ctx = {} as Parameters<typeof show.run>[1];

interface Text {
  text: string;
}

interface Shown {
  content: Text[];
  isError?: boolean;
}

interface Input {
  page: string;
  section?: string;
  full?: boolean;
}

const run = (input: Input): Shown => show.run(input, ctx) as unknown as Shown;

const text = (input: Input): string => run(input).content[0]?.text ?? '';

describe('show', () => {
  it('resolves a folder to its index page', () => {
    expect(text({ page: 'wiki/domains/auth' }).split('\n')[0]).toContain('wiki/domains/auth/index');
  });

  it('returns an outline, not the body', () => {
    const found = text({ page: 'wiki/domains/auth' });

    expect(found).toContain('Sections');
    expect(found).toContain('Subsystems');
    expect(found).not.toContain('## Problem');
  });

  it('returns one section verbatim', () => {
    const found = text({ page: 'wiki/domains/grading-engine/booklet', section: 'Anti-patterns' });

    expect(found.startsWith('## Anti-patterns')).toBe(true);
    expect(found).not.toContain('## Problem');
  });

  it('returns the whole body only with full', () => {
    const page = 'wiki/domains/auth/jwt-authentication';
    const outline = text({ page });
    const full = text({ page, full: true });

    expect(outline.length).toBeLessThan(full.length);
    expect(full).toContain('## Problem');
  });

  it('reports an unknown page as not_found', () => {
    const found = run({ page: 'wiki/domains/nope' });

    expect(found.isError).toBe(true);
    expect(found.content[0]?.text).toBe('not_found: wiki/domains/nope');
  });

  it('hints the valid sections on a section miss', () => {
    const found = run({ page: 'wiki/domains/auth', section: 'Nope' });

    expect(found.isError).toBe(true);
    expect(found.content[0]?.text).toContain('not_found: wiki/domains/auth#Nope — sections:');
    expect(found.content[0]?.text).toContain('Subsystems');
  });

  it('rejects section and full together', () => {
    expect(() => SHOW_SCHEMA.parse({ page: 'wiki/domains/auth', section: 'Problem', full: true })).toThrow();
  });
});
