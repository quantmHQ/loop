import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { sources } from './sources';

const base = mkdtempSync(join(tmpdir(), 'quantm-sources-'));

afterAll(() => rmSync(base, { recursive: true, force: true }));

describe('sources', () => {
  it('reads paths', () => {
    const file = join(base, 'read.toml');

    writeFileSync(file, '[okf]\npath = "wiki"\n\n[adrs]\npath = "records"\n');

    expect(sources.read(file)).toEqual({ okf: 'wiki', adrs: 'records' });
  });

  it('warns, naming file and key, on a value it cannot use instead of dropping it silently', () => {
    const file = join(base, 'bad.toml');
    const warn = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    writeFileSync(file, '[okf]\npath = 5\n[adrs]\npath = "records"\n');

    expect(sources.read(file)).toEqual({ adrs: 'records' });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining(`${file}: okf.path must be a non-empty string`));

    warn.mockRestore();
  });

  it('treats defaults as no change when no file exists', () => {
    expect(sources.diff(join(base, 'none.toml'), { okf: '.okfs', adrs: 'docs' })).toEqual({});
  });

  it('writes only changed keys and keeps the rest', () => {
    const file = join(base, 'keep.toml');

    writeFileSync(file, '[adrs.claim.filesystem.padding]\nstrategy = "calendar"\nrecord = 2\n');

    expect(sources.write(file, { okf: 'wiki' }, '0.0.26')).toBe(true);

    const text = readFileSync(file, 'utf8');

    expect(text).toContain('padding');
    expect(text).toContain('calendar');
    expect(sources.read(file).okf).toBe('wiki');
  });

  it('stamps the install marker when only it differs', () => {
    const file = join(base, 'same.toml');

    writeFileSync(file, '[okf]\npath = "wiki"\n');

    expect(sources.write(file, { okf: 'wiki' }, '0.0.26')).toBe(true);
    expect(sources.read(file)).toEqual({ okf: 'wiki' });
    expect(sources.write(file, { okf: 'wiki' }, '0.0.26')).toBe(false);
  });

  it('marks the stamped version', () => {
    const file = join(base, 'mark.toml');

    sources.write(file, {}, '0.0.26');

    expect(sources.marked(file, '0.0.26')).toBe(true);
    expect(sources.marked(file, '0.0.27')).toBe(false);
    expect(sources.marked(join(base, 'none.toml'), '0.0.26')).toBe(false);
  });

  it('reads the stamped version, undefined when absent or not a string', () => {
    const file = join(base, 'stamp.toml');

    expect(sources.stamped(file)).toBeUndefined();

    sources.write(file, {}, '0.0.26');

    expect(sources.stamped(file)).toBe('0.0.26');

    writeFileSync(file, '[install]\nversion = 1\n');

    expect(sources.stamped(file)).toBeUndefined();
  });
});
