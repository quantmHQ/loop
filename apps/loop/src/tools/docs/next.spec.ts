import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { type Config, type Padding } from '~/config';

import { NEXT_SCHEMA, next } from './next';

const base = mkdtempSync(join(tmpdir(), 'quantm-next-'));

const fresh = (name: string, files: string[] = []): string => {
  const dir = join(base, name);

  mkdirSync(dir, { recursive: true });

  for (const file of files) writeFileSync(join(dir, file), '');

  return dir;
};

const config = (path: string, padding: Partial<Padding> = {}): Config => ({
  root: path,
  okf: { path: join(path, '.okfs') },
  adrs: { path },
  claim: {
    source: 'filesystem',
    padding: { strategy: 'serial', rec: 5, doc: 2, ...padding },
  },
});

const name = (result: Awaited<ReturnType<typeof next.allocate>>): string => {
  expect(result.isError).toBeUndefined();

  return result.structuredContent?.name ?? '';
};

afterEach(() => jest.useRealTimers());

afterAll(() => rmSync(base, { recursive: true, force: true }));

describe('next', () => {
  it('allocates a serial record with the record width', async () => {
    const root = fresh('serial', ['00001-alpha', '00002-beta', '2.claim']);

    expect(name(await next.allocate({ name: 'auth-redesign' }, config(root)))).toBe('00003-auth-redesign');
  });

  it('allocates a calendar record with the record width', async () => {
    jest.useFakeTimers({ now: new Date(2026, 11, 10, 12) });

    const root = fresh('calendar', ['261210-01-alpha', '261210-02-beta', '251231-09-old']);
    const result = await next.allocate({ name: 'auth-redesign' }, config(root, { strategy: 'calendar', rec: 2 }));

    expect(name(result)).toBe('261210-03-auth-redesign');
  });

  it('keeps a legacy eight-digit calendar name out of the serial count', async () => {
    const root = fresh('legacy-calendar', ['20261219-01-old']);

    expect(name(await next.allocate({ name: 'demo' }, config(root)))).toBe('00001-demo');
  });

  it('allocates a document inside a record with the doc width', async () => {
    const root = fresh('document');

    fresh('document/00001-alpha', ['01-discovery.md', '02-plan.md']);

    expect(name(await next.allocate({ record: '00001-alpha', name: 'rollout-notes' }, config(root)))).toBe(
      '03-rollout-notes',
    );
  });

  it('counts a legacy claim file', async () => {
    const root = fresh('legacy', ['3.claim']);

    expect(name(await next.allocate({ name: 'demo' }, config(root)))).toBe('00004-demo');
  });

  it('uses the configured records root', async () => {
    const root = fresh('custom', ['00001-alpha']);

    expect(name(await next.allocate({ name: 'demo' }, config(root)))).toBe('00002-demo');
  });

  it('reports a missing record', async () => {
    const root = fresh('missing');
    const result = await next.allocate({ record: '00009-nope', name: 'demo' }, config(root));

    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain('not_found');
    expect(result.content[0]?.text).toContain('00009-nope');
  });

  it('creates the record home it returns', async () => {
    const root = fresh('materialize');
    const allocated = name(await next.allocate({ name: 'demo' }, config(root)));

    expect(existsSync(join(root, allocated))).toBe(true);
  });

  it('takes a document right after allocating the record', async () => {
    const root = fresh('follow-up');
    const record = name(await next.allocate({ name: 'demo' }, config(root)));

    expect(name(await next.allocate({ record, name: 'notes' }, config(root)))).toBe('01-notes');
  });

  it('never truncates a sequence wider than the width', async () => {
    const root = fresh('wide', ['00009-alpha']);

    expect(name(await next.allocate({ name: 'demo' }, config(root, { rec: 1 })))).toBe('10-demo');
  });

  it('does not repeat a name across calls', async () => {
    const root = fresh('repeat');
    const first = name(await next.allocate({ name: 'demo' }, config(root)));
    const second = name(await next.allocate({ name: 'demo' }, config(root)));

    expect(first).not.toBe(second);
  });

  it('rejects a bad name', () => {
    expect(() => NEXT_SCHEMA.parse({ name: 'Auth' })).toThrow();
    expect(() => NEXT_SCHEMA.parse({ name: '../x' })).toThrow();
  });

  it('rejects a record with a separator', () => {
    expect(() => NEXT_SCHEMA.parse({ record: 'a/b', name: 'demo' })).toThrow();
    expect(() => NEXT_SCHEMA.parse({ record: '..', name: 'demo' })).toThrow();
  });
});
