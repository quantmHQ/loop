// oxlint-disable no-empty-function
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { config } from './config.js';

const base = mkdtempSync(join(tmpdir(), 'quantm-config-'));

const fresh = (name: string): string => {
  const dir = join(base, name);

  mkdirSync(dir, { recursive: true });

  return dir;
};

const write = (root: string, toml: string): void => {
  mkdirSync(join(root, '.agents', 'quantm'), { recursive: true });
  writeFileSync(join(root, 'quantm.toml'), toml);
};

const writeYaml = (root: string, yaml: string): void => {
  mkdirSync(join(root, '.agents', 'quantm'), { recursive: true });
  writeFileSync(join(root, 'quantm.yaml'), yaml);
};

const writeUser = (home: string, toml: string): void => {
  mkdirSync(join(home, '.config', 'quantm'), { recursive: true });
  writeFileSync(join(home, '.config', 'quantm', 'config.toml'), toml);
};

afterAll(() => rmSync(base, { recursive: true, force: true }));

describe('resolveConfig', () => {
  it('uses the defaults when no file exists', () => {
    const cwd = fresh('empty');
    const home = fresh('empty-home');
    const resolved = config.resolve({ cwd, home, warn: () => {} });

    expect(resolved.root).toBe(cwd);
    expect(resolved.adrs.path).toBe(join(cwd, 'docs'));
    expect(resolved.okf.path).toBe(join(cwd, '.okfs'));
    expect(resolved.claim).toEqual({
      source: 'filesystem',
      padding: { strategy: 'calendar', record: 2, doc: 2 },
    });
  });

  it('reads the project file and resolves paths from the project root', () => {
    const cwd = fresh('project/nested');
    const root = join(base, 'project');
    const home = fresh('project-home');

    write(
      root,
      `[okf]\npath = ".okfs"\n\n[adrs]\npath = "docs"\n\n[adrs.claim]\nsource = "filesystem"\n\n[adrs.claim.filesystem.padding]\nstrategy = "calendar"\nrecord = 2\ndoc = 3\n`,
    );

    const resolved = config.resolve({ cwd, home, warn: () => {} });

    expect(resolved.root).toBe(root);
    expect(resolved.okf.path).toBe(join(root, '.okfs'));
    expect(resolved.adrs.path).toBe(join(root, 'docs'));
    expect(resolved.claim.padding).toEqual({
      strategy: 'calendar',
      record: 2,
      doc: 3,
    });
  });

  it('reads the user file and resolves paths from home', () => {
    const cwd = fresh('user-only');
    const home = fresh('user-home');

    writeUser(home, `[adrs]\npath = "records"\n`);

    expect(config.resolve({ cwd, home, warn: () => {} }).adrs.path).toBe(join(home, 'records'));
  });

  it('merges the project over the user file per key', () => {
    const cwd = fresh('merge');
    const home = fresh('merge-home');

    writeUser(home, `[okf]\npath = "user-okf"\n\n[adrs]\npath = "user-adrs"\n`);
    write(cwd, `[adrs]\npath = "project-adrs"\n`);

    const resolved = config.resolve({ cwd, home, warn: () => {} });

    expect(resolved.okf.path).toBe(join(home, 'user-okf'));
    expect(resolved.adrs.path).toBe(join(cwd, 'project-adrs'));
  });

  it('expands a leading tilde', () => {
    const cwd = fresh('tilde');
    const home = fresh('tilde-home');

    write(cwd, `[adrs]\npath = "~/records"\n`);

    expect(config.resolve({ cwd, home, warn: () => {} }).adrs.path).toBe(join(home, 'records'));
  });

  it('warns and ignores a malformed project file', () => {
    const cwd = fresh('malformed');
    const home = fresh('malformed-home');
    const warned: string[] = [];

    writeUser(home, `[adrs]\npath = "from-user"\n`);
    write(cwd, `[adrs\npath = "broken"\n`);

    const resolved = config.resolve({ cwd, home, warn: m => warned.push(m) });

    expect(resolved.adrs.path).toBe(join(home, 'from-user'));
    expect(warned).toHaveLength(1);
    expect(warned[0]).toContain('quantm.toml');
  });

  it('warns and falls back on an invalid field', () => {
    const cwd = fresh('invalid');
    const home = fresh('invalid-home');
    const warned: string[] = [];

    write(cwd, `[adrs.claim.filesystem.padding]\nstrategy = "weekly"\nrecord = 0\n`);

    const resolved = config.resolve({ cwd, home, warn: m => warned.push(m) });

    expect(resolved.claim.padding).toEqual({
      strategy: 'calendar',
      record: 2,
      doc: 2,
    });
    expect(warned).toHaveLength(2);
  });

  it('ignores unknown keys without a warning', () => {
    const cwd = fresh('unknown');
    const home = fresh('unknown-home');
    const warned: string[] = [];

    write(cwd, `[adrs]\npath = "docs"\nfuture = "value"\n\n[unknown]\nkey = 1\n`);

    const resolved = config.resolve({ cwd, home, warn: m => warned.push(m) });

    expect(resolved.adrs.path).toBe(join(cwd, 'docs'));
    expect(warned).toEqual([]);
  });

  it('does not take a file at the marker for a project', () => {
    const cwd = fresh('file-marker/nested');
    const home = fresh('file-marker-home');

    mkdirSync(join(base, 'file-marker', '.agents'), { recursive: true });
    writeFileSync(join(base, 'file-marker', '.agents', 'quantm'), '');

    expect(config.resolve({ cwd, home, warn: () => {} }).root).toBe(cwd);
  });

  it('does not throw on a bad file', () => {
    const cwd = fresh('no-throw');
    const home = fresh('no-throw-home');

    write(cwd, `not toml [[[`);

    expect(() => config.resolve({ cwd, home, warn: () => {} })).not.toThrow();
  });

  it('reads quantm.yaml where no toml exists', () => {
    const cwd = fresh('yaml-only');
    const home = fresh('yaml-only-home');

    writeYaml(cwd, `okf:\n  path: from-yaml\n`);

    expect(config.resolve({ cwd, home, warn: () => {} }).okf.path).toBe(join(cwd, 'from-yaml'));
  });

  it('quantm.toml outranks quantm.yaml when both exist', () => {
    const cwd = fresh('both');
    const home = fresh('both-home');

    writeYaml(cwd, `adrs:\n  path: from-yaml\n`);
    write(cwd, `[adrs]\npath = "from-toml"\n`);

    expect(config.resolve({ cwd, home, warn: () => {} }).adrs.path).toBe(join(cwd, 'from-toml'));
  });
});
