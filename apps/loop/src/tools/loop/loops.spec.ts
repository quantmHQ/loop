import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loops } from './loops';
import type { LoopsOutput } from './schemas';

describe('loops', () => {
  const base = mkdtempSync(join(tmpdir(), 'quantm-loops-installed-'));
  const home = join(base, 'installed');

  beforeAll(() => {
    mkdirSync(join(home, 'workflows', 'lab'), { recursive: true });
    mkdirSync(join(home, 'workflows', 'okf', 'classify'), { recursive: true });
    writeFileSync(
      join(home, 'workflows', 'lab', 'charter.md'),
      '---\ntitle: lab\ndescription: handed a document path or a discussion summary\nkind: agent\n---\nobserve the work item',
    );
    writeFileSync(
      join(home, 'workflows', 'okf', 'classify', 'charter.md'),
      '---\ntitle: classify\ndescription: classifies one adr folder\n---\nclassify',
    );
  });

  afterAll(() => rmSync(base, { recursive: true, force: true }));

  const tool = loops.run(async () => ({ dirs: [home] }));
  const ctx = {} as Parameters<typeof tool>[1];

  const run = async (text: string): Promise<LoopsOutput['matches']> =>
    ((await tool({ query: text }, ctx)) as unknown as { structuredContent: { matches: LoopsOutput['matches'] } })
      .structuredContent.matches;

  it('returns only calls that resolve', async () => {
    for (const { leap } of await run('charter')) {
      if ('name' in leap) {
        expect(leap.name).toBeTruthy();
      } else if ('at' in leap) {
        expect(leap.at.length).toBeGreaterThan(0);
      }
    }
  });

  it('finds every workflow by charter', async () => {
    const workflows = (await run('charter')).map(({ leap }) => leap).filter(i => 'name' in i);

    expect(workflows.length).toBeGreaterThan(0);
    expect(workflows).toContainEqual({ name: 'lab' });
    expect(workflows).toContainEqual({ name: 'okf', routine: 'classify' });
  });

  it('reads kind from frontmatter: only an exact inline opts out of agent', async () => {
    const root = mkdtempSync(join(tmpdir(), 'quantm-loops-kind-'));
    const kindCtx = {} as Parameters<ReturnType<typeof loops.run>>[1];

    for (const [name, front] of [
      ['one', 'kind: inline'],
      ['two', 'kind: interactive'],
      ['three', 'title: three'],
    ] as const) {
      mkdirSync(join(root, 'workflows', name), { recursive: true });
      writeFileSync(join(root, 'workflows', name, 'charter.md'), `---\ndescription: kind ${name}\n${front}\n---\n`);
    }

    const kindTool = loops.run(async () => ({ dirs: [root] }));
    const { matches } = (await kindTool({ query: 'kind' }, kindCtx)).structuredContent as LoopsOutput;

    expect(Object.fromEntries(matches.map(({ leap, kind }) => [(leap as { name: string }).name, kind]))).toEqual({
      one: 'inline',
      two: 'agent',
      three: 'agent',
    });
  });

  it('finds a loop by its full text', async () => {
    expect(await run('handed a document path or a discussion summary')).toContainEqual({
      leap: { name: 'lab' },
      about: expect.any(String),
      kind: 'agent',
    });
  });

  it('sends no steps back — a step hit lists its loop', async () => {
    const matches = await run('observe');

    expect(matches).toContainEqual({ leap: { name: 'lab' }, about: expect.any(String), kind: 'agent' });
    expect(matches.every(({ leap }) => !('step' in leap))).toBe(true);
  });

  it('finds described content outside workflows by name, and never lists bare pages', async () => {
    const root = mkdtempSync(join(tmpdir(), 'flywheel-loops-'));
    mkdirSync(join(root, 'references'));
    writeFileSync(join(root, 'references', 'glossary.njk'), '---\ndescription: domain terms\n---\nglossary');
    writeFileSync(join(root, 'references', 'bare.njk'), 'bare');

    try {
      const fixture = loops.run(async () => ({ dirs: [root] }));
      const matches = (
        (await fixture({ query: 'glossary' }, ctx)) as unknown as {
          structuredContent: { matches: LoopsOutput['matches'] };
        }
      ).structuredContent.matches;

      expect(matches).toContainEqual({
        leap: { at: ['references', 'glossary'] },
        about: 'domain terms',
        kind: 'agent',
      });
      expect(matches.every(({ about }) => about !== '')).toBe(true);
      expect(
        (
          (await fixture({ query: 'bare' }, ctx)) as unknown as {
            structuredContent: { matches: LoopsOutput['matches'] };
          }
        ).structuredContent.matches,
      ).toEqual([]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('returns an empty array on no match', async () => {
    expect(await run('zzzznope')).toEqual([]);
  });

  it('returns no agent or skill page', async () => {
    const roots = (await run('qtm instruct flywheel bootstrap agents skills'))
      .map(({ leap }) => ('at' in leap ? leap.at[0] : undefined))
      .filter(first => first !== undefined);

    expect(roots).not.toContain('agents');
    expect(roots).not.toContain('skills');
  });
});

describe('loops descriptions', () => {
  const root = mkdtempSync(join(tmpdir(), 'quantm-loops-'));
  const ctx = {} as Parameters<ReturnType<typeof loops.run>>[1];

  beforeAll(() => {
    mkdirSync(join(root, 'references'), { recursive: true });
    mkdirSync(join(root, 'auth'), { recursive: true });
    writeFileSync(join(root, 'references', 'alpha.md'), '---\ndescription: jwt authentication\nkind: inline\n---\n');
    writeFileSync(join(root, 'auth', 'beta.md'), 'plain');
  });

  afterAll(() => rmSync(root, { recursive: true, force: true }));

  const search = async (text: string): Promise<LoopsOutput['matches']> =>
    (
      (await loops.run(async () => ({ dirs: [root] }))({ query: text }, ctx)) as unknown as {
        structuredContent: { matches: LoopsOutput['matches'] };
      }
    ).structuredContent.matches;

  it('finds a loop by its description and returns its kind', async () => {
    expect(await search('jwt')).toContainEqual({
      leap: { at: ['references', 'alpha'] },
      about: 'jwt authentication',
      kind: 'inline',
    });
  });

  it('ranks a description match above an entry match', async () => {
    expect((await search('auth'))[0]?.leap).toEqual({ at: ['references', 'alpha'] });
  });
});
