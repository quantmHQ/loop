import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { datafile } from './datafile';

describe('datafile record', () => {
  it('narrows a parsed table and answers undefined for anything else, arrays included', () => {
    const table = { pass: 'pnpm exec nx test loop' };

    expect(datafile.record(table)).toBe(table);
    expect(datafile.record(['a'])).toBeUndefined();
    expect(datafile.record(null)).toBeUndefined();
    expect(datafile.record('text')).toBeUndefined();
    expect(datafile.record(undefined)).toBeUndefined();
  });
});

describe('datafile read', () => {
  const dir = mkdtempSync(join(tmpdir(), 'quantm-datafile-'));
  let warned: string[] = [];

  const fresh = (): void => {
    warned = [];
  };

  beforeAll(() => mkdirSync(dir, { recursive: true }));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  beforeEach(fresh);

  it('reads toml where only toml exists', () => {
    writeFileSync(join(dir, 'thing.toml'), 'key = "toml"\n');

    const hit = datafile.read(dir, 'thing', m => warned.push(m));

    expect(hit?.file).toBe(join(dir, 'thing.toml'));
    expect(hit?.data).toEqual({ key: 'toml' });
    expect(warned).toEqual([]);
  });

  it('reads yaml where only yaml exists', () => {
    writeFileSync(join(dir, 'other.yaml'), 'key: yaml\n');

    const hit = datafile.read(dir, 'other', m => warned.push(m));

    expect(hit?.file).toBe(join(dir, 'other.yaml'));
    expect(hit?.data).toEqual({ key: 'yaml' });
  });

  it('toml outranks yaml when both exist', () => {
    writeFileSync(join(dir, 'both.toml'), 'key = "toml"\n');
    writeFileSync(join(dir, 'both.yaml'), 'key: yaml\n');

    const hit = datafile.read(dir, 'both', m => warned.push(m));

    expect(hit?.file).toBe(join(dir, 'both.toml'));
    expect(hit?.data).toEqual({ key: 'toml' });
    expect(warned).toEqual([]);
  });

  it('a malformed toml shadows a valid yaml — warns and returns undefined', () => {
    writeFileSync(join(dir, 'broken.toml'), 'broken = [');
    writeFileSync(join(dir, 'broken.yaml'), 'key: yaml\n');

    const hit = datafile.read(dir, 'broken', m => warned.push(m));

    expect(hit).toBeUndefined();
    expect(warned).toHaveLength(1);
    expect(warned[0]).toContain(join(dir, 'broken.toml'));
  });

  it('answers undefined without a warning when no file exists', () => {
    expect(datafile.read(dir, 'ghost', m => warned.push(m))).toBeUndefined();
    expect(warned).toEqual([]);
  });
});
