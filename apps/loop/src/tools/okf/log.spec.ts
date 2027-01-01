import { log } from './log';

const ctx = {} as Parameters<typeof log.run>[1];

interface Input {
  since?: string;
  adr?: string;
  limit?: number;
}

interface Text {
  text: string;
}

interface Output {
  content: Text[];
}

const run = (input: Input): string =>
  (log.run(input, ctx) as unknown as Output).content[0]?.text ?? '';

const entries = (text: string): string[] => text.split('\n\n').filter(block => block.startsWith('['));

describe('log', () => {
  it('renders one compile entry by ADR number', () => {
    const found = run({ adr: 'ADR-00196' });

    expect(found).toContain('00196-one-ocr-run');
    expect(found).toContain('updated (7)');
    expect(found).toContain('contradictions: 8');
  });

  it('accepts the folder slug', () => {
    expect(run({ adr: '00196-one-ocr-run' })).toBe(run({ adr: 'ADR-00196' }));
  });

  it('filters by date, newest first', () => {
    const found = entries(run({ since: '2026-11-30', limit: 5 }));

    expect(found.length).toBeGreaterThanOrEqual(5);

    const dates = found.map(block => block.slice(1, 11));

    expect([...dates].sort().reverse()).toEqual(dates);
    expect(dates.every(date => date >= '2026-11-30')).toBe(true);
  });

  it('defaults to ten entries', () => {
    expect(entries(run({})).length).toBeLessThanOrEqual(10);
  });

  it('reports no changes for an unknown ADR', () => {
    expect(run({ adr: 'ADR-99999' })).toBe('no changes');
  });
});
