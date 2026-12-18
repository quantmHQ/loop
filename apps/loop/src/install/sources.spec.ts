import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { diff, marked, read, stamped, write } from './sources.js';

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

    expect(write(file, { okf: 'wiki' }, '0.0.26')).toBe(true);

    const text = readFileSync(file, 'utf8');

    expect(text).toContain('padding');
    expect(text).toContain('calendar');
    expect(read(file).okf).toBe('wiki');
  });

  it('stamps the install marker when only it differs', () => {
    const file = join(base, 'same.toml');

    writeFileSync(file, '[okf]\npath = "wiki"\n');

    expect(write(file, { okf: 'wiki' }, '0.0.26')).toBe(true);
    expect(read(file)).toEqual({ okf: 'wiki' });
    expect(write(file, { okf: 'wiki' }, '0.0.26')).toBe(false);
  });

  it('marks the stamped version', () => {
    const file = join(base, 'mark.toml');

    write(file, {}, '0.0.26');

    expect(marked(file, '0.0.26')).toBe(true);
    expect(marked(file, '0.0.27')).toBe(false);
    expect(marked(join(base, 'none.toml'), '0.0.26')).toBe(false);
  });

  it('reads the stamped version, undefined when absent or not a string', () => {
    const file = join(base, 'stamp.toml');

    expect(stamped(file)).toBeUndefined();

    write(file, {}, '0.0.26');

    expect(stamped(file)).toBe('0.0.26');

    writeFileSync(file, '[install]\nversion = 1\n');

    expect(stamped(file)).toBeUndefined();
  });
});
