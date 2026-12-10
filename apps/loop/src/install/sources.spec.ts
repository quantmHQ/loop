import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { diff, read, write } from './sources.js';

const base = mkdtempSync(join(tmpdir(), 'quantm-sources-'));

afterAll(() => rmSync(base, { recursive: true, force: true }));

describe('sources', () => {
  it('reads paths', () => {
    const file = join(base, 'read.toml');

    writeFileSync(file, '[okf]\npath = "wiki"\n\n[adrs]\npath = "records"\n');

    expect(read(file)).toEqual({ okf: 'wiki', adrs: 'records' });
  });

  it('treats defaults as no change when no file exists', () => {
    expect(diff(join(base, 'none.toml'), { okf: '.okfs', adrs: 'docs' })).toEqual({});
  });

  it('writes only changed keys and keeps the rest', () => {
    const file = join(base, 'keep.toml');

    writeFileSync(file, '[adrs.claim.filesystem.padding]\nstrategy = "calendar"\nrecord = 2\n');

    expect(write(file, { okf: 'wiki' })).toBe(true);

    const text = readFileSync(file, 'utf8');

    expect(text).toContain('padding');
    expect(text).toContain('calendar');
    expect(read(file).okf).toBe('wiki');
  });

  it('writes nothing when unchanged', () => {
    const file = join(base, 'same.toml');

    writeFileSync(file, '[okf]\npath = "wiki"\n');

    expect(write(file, { okf: 'wiki' })).toBe(false);
  });
});
