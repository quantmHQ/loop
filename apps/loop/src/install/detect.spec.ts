import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { type Spot, detect } from './detect';

const dirs: string[] = [];

const fresh = (): Spot => {
  const home = mkdtempSync(join(tmpdir(), 'quantm-detect-home-'));
  const cwd = mkdtempSync(join(tmpdir(), 'quantm-detect-cwd-'));

  dirs.push(home, cwd);

  return { home, cwd, path: '' };
};

afterAll(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

describe('detect', () => {
  it('finds nothing in an empty home', () => {
    expect(detect.harness(fresh())).toEqual([]);
  });

  it('detects harnesses by directory', () => {
    const spot = fresh();

    mkdirSync(join(spot.home, '.claude'));
    mkdirSync(join(spot.home, '.cursor'));

    expect(detect.harness(spot)).toEqual(['claude', 'cursor']);
  });

  it('detects a harness by binary on PATH', () => {
    const spot = fresh();
    const bin = join(spot.home, 'bin');

    mkdirSync(bin);
    writeFileSync(join(bin, 'opencode'), '');

    expect(detect.harness({ ...spot, path: bin })).toEqual(['opencode']);
  });
});

describe('antigravity', () => {
  it('finds nothing in an empty spot', () => {
    expect(detect.agy(fresh())).toBe(false);
  });

  it('detects the agy binary on PATH', () => {
    const spot = fresh();
    const bin = join(spot.home, 'bin');

    mkdirSync(bin);
    writeFileSync(join(bin, 'agy'), '');

    expect(detect.agy({ ...spot, path: bin })).toBe(true);
  });

  it('detects the gemini config directory', () => {
    const spot = fresh();

    mkdirSync(join(spot.home, '.gemini', 'config'), { recursive: true });

    expect(detect.agy(spot)).toBe(true);
  });
});
