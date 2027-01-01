import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

import { BUNDLE, files, prompts, type Drift, type Gap } from '~/core';
import { edit, VERSION } from '~/install';

const ROOT = resolve(__dirname, '..', '..', '..', '..');
const LIVE = join('.agents', 'quantm', 'workflows');
const SEED = join('apps', 'loop', 'src', 'prompts', 'workflows');
const DIST = join('apps', 'loop', 'dist');
const PLUGIN = join(DIST, 'plugin');
const MANIFEST = join('apps', 'loop', 'sync-manifest.json');
const BEGIN = '<!-- quantm:begin -->';
const END = '<!-- quantm:end -->';
const LINKS = [
  join('.agents', 'skills', 'instruct'),
  join('.agents', 'skills', 'krisp'),
  join('.agents', 'skills', 'qtm'),
  join('.opencode', 'agents', 'flywheel.md'),
];

export interface Stamp {
  source: string;
  source_hash: string;
  hash: string;
}

export type Manifest = Record<string, Stamp>;

interface Seed {
  raw: Buffer;
  out: Buffer;
}

type Mirror = Record<string, Seed>;

interface Plugin {
  version: string;
}

const posix = (path: string): string => path.split(sep).join('/');

const sha = (text: string | Buffer): string => createHash('sha256').update(text).digest('hex');

const skip = (rel: string): boolean => rel.split('/').includes('__pycache__') || /\.py[cod]$/.test(rel);

const read = (dir: string): Map<string, Buffer> =>
  new Map(files.tree(dir).map(file => [file.at.join('/'), readFileSync(file.path)]));

const load = (path: string): Manifest => {
  const text = edit.read(path);

  return text === undefined ? {} : (JSON.parse(text) as Manifest);
};

const save = (path: string, manifest: Manifest): void => {
  const sorted: Manifest = {};

  for (const key of Object.keys(manifest).sort()) sorted[key] = manifest[key];

  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(sorted, null, 2)}\n`);
};

const stamp = (path: string, marks: Manifest): void => {
  save(path, { ...load(path), ...marks });
};

const free = (path: string): void => {
  if (lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()) unlinkSync(path);
};

const write = (path: string, text: string | Buffer): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  console.log(`wrote ${posix(relative(ROOT, path))}`);
};

const block = (setup: string): string => {
  const begin = setup.indexOf(BEGIN);
  const end = setup.indexOf(END);

  if (begin === -1 || end === -1) throw new Error('the guide block markers are missing from the setup skill');

  return `${setup.slice(begin + BEGIN.length, end).trimStart()}\n`;
};

const rendered = (): Mirror => {
  const out: Mirror = {};

  for (const [name, text] of Object.entries(prompts.render([BUNDLE])))
    out[`skills/${name}`] = {
      raw: readFileSync(join(BUNDLE, 'skills', name)),
      out: Buffer.from(text),
    };

  out['agents/flywheel.md'] = {
    raw: readFileSync(join(BUNDLE, 'agents', 'flywheel', 'opencode.njk')),
    out: Buffer.from(prompts.agent('opencode', [BUNDLE])),
  };

  return out;
};

const compose = (seeds: Mirror): Mirror => {
  const mirror: Mirror = {};

  for (const [rel, seed] of Object.entries(seeds)) if (rel.startsWith('skills/')) mirror[rel] = seed;

  mirror['agents/flywheel.md'] = {
    raw: readFileSync(join(BUNDLE, 'agents', 'flywheel', 'antigravity.njk')),
    out: Buffer.from(prompts.agent('antigravity', [BUNDLE])),
  };

  const setup = readFileSync(join(BUNDLE, 'skills', 'qtm', 'references', 'setup.md'), 'utf8');

  mirror['rules/AGENTS.md'] = {
    raw: readFileSync(join(BUNDLE, 'skills', 'qtm', 'references', 'setup.md')),
    out: Buffer.from(block(setup)),
  };

  const origin = join(BUNDLE, 'plugin');
  const manifest = JSON.parse(readFileSync(join(origin, 'plugin.json'), 'utf8')) as Plugin;

  manifest.version = VERSION;

  for (const [rel, raw] of read(origin))
    mirror[rel] = {
      raw,
      out: rel === 'plugin.json' ? Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`) : raw,
    };

  return mirror;
};

const up = (): void => {
  const source = join(ROOT, LIVE);
  const target = join(ROOT, SEED);

  if (!existsSync(source)) {
    console.error(`no installed workflows at ${posix(LIVE)} — run the dev sync or --install first.`);
    process.exit(1);
  }

  const marks: Manifest = {};
  let count = 0;

  for (const [rel, text] of read(source)) {
    free(join(target, rel));
    write(join(target, rel), text);
    marks[`${posix(SEED)}/${rel}`] = {
      source: posix(join(LIVE, rel)),
      source_hash: sha(text),
      hash: sha(text),
    };
    count++;
  }

  stamp(join(ROOT, MANIFEST), marks);
  console.log(`${count} files synced to ${posix(SEED)}.`);
};

const assemble = (root: string = ROOT): void => {
  const seeds = rendered();
  const mirror = compose(seeds);
  let count = 0;

  for (const [rel, seed] of Object.entries(seeds)) {
    free(join(root, DIST, rel));
    write(join(root, DIST, rel), seed.out);
    count++;
  }

  for (const [rel, seed] of Object.entries(mirror)) {
    free(join(root, PLUGIN, rel));
    write(join(root, PLUGIN, rel), seed.out);
    count++;
  }

  console.log(`${count} files assembled into ${posix(DIST)}.`);
};

const clean = (tree: Map<string, Buffer>): Map<string, Buffer> => new Map([...tree].filter(([rel]) => !skip(rel)));

const fresh = (dir: string, want: Mirror): Gap =>
  files.gap(new Map(Object.entries(want).map(([rel, seed]) => [rel, seed.out])), read(dir));

const drift = (root: string = ROOT): Drift => files.drift(clean(read(join(root, LIVE))), clean(read(join(root, SEED))));

const audit = (root: string = ROOT): Gap => fresh(join(root, DIST), rendered());

const broken = (root: string = ROOT): string[] =>
  LINKS.filter(rel => {
    const path = join(root, rel);

    if (!lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()) return true;

    return !existsSync(path);
  });

const assembled = (root: string = ROOT): Gap => fresh(join(root, PLUGIN), compose(rendered()));

const uncovered = (root: string = ROOT): string[] => {
  const manifest = load(join(root, MANIFEST));

  return [...read(join(root, SEED)).keys()].filter(
    rel => !skip(rel) && !Object.hasOwn(manifest, `${posix(SEED)}/${rel}`),
  );
};

const status = (): void => {
  const pending = drift();
  const state = audit();
  const dead = broken();
  const unstamped = uncovered();

  console.log('pending promotion (live → seed):');
  if (pending.changed.length + pending.added.length + pending.gone.length === 0) console.log('  none');
  for (const rel of pending.changed) console.log(`  changed ${posix(join(LIVE, rel))}`);
  for (const rel of pending.added) console.log(`  added   ${posix(join(LIVE, rel))}`);
  for (const rel of pending.gone) console.log(`  gone    ${posix(join(SEED, rel))}`);

  console.log(`rendered skills (seed → ${posix(DIST)}):`);
  if (state.changed.length + state.added.length === 0) console.log('  fresh');
  for (const rel of state.changed) console.log(`  stale   ${rel}`);
  for (const rel of state.added) console.log(`  missing ${rel}`);

  console.log('links (.agents → dist):');
  if (dead.length === 0) console.log('  resolved');
  for (const rel of dead) console.log(`  broken  ${posix(rel)}`);

  console.log('manifest coverage:');
  if (unstamped.length === 0) console.log('  stamped');
  for (const rel of unstamped) console.log(`  unstamped ${rel}`);

  console.log(`plugin (seed → ${posix(PLUGIN)}):`);
  if (!existsSync(join(ROOT, PLUGIN))) console.log('  absent — assembles with the build');
  else {
    const mirror = assembled();

    if (mirror.changed.length + mirror.added.length === 0) console.log('  fresh');
    for (const rel of mirror.changed) console.log(`  stale   ${rel}`);
    for (const rel of mirror.added) console.log(`  missing ${rel}`);
  }
};

const go = (action: string | undefined): void => {
  if (action === 'loopback') up();
  else if (action === 'assemble') assemble();
  else if (action === 'status') status();
  else {
    console.error('usage: tsx src/dx/sync.ts <loopback|assemble|status>');
    process.exit(1);
  }
};

if (process.argv[1]?.endsWith('dx/sync.ts')) go(process.argv[2]);

export const sync = { up, assemble, drift, audit, broken, assembled, uncovered, status, load, stamp, skip };
