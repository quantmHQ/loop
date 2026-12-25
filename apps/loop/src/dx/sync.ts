import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';

import { prompts } from '../core/prompts.js';
import { read } from '../install/edit.js';
import { version } from '../install/version.js';
import { BUNDLE } from '../tools/loop/entries.js';

const ROOT = process.cwd();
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

export interface Mark {
  source: string;
  source_hash: string;
  hash: string;
}

export type Manifest = Record<string, Mark>;

export interface Drift {
  changed: string[];
  added: string[];
  gone: string[];
}

export interface Audit {
  stale: string[];
  missing: string[];
}

export const posix = (path: string): string => path.split(sep).join('/');

export const sha = (text: string | Buffer): string => createHash('sha256').update(text).digest('hex');

// bytecode is copied as-is by the up sync but git-ignored — never named as pending promotion.
export const skip = (rel: string): boolean => rel.split('/').includes('__pycache__') || /\.py[cod]$/.test(rel);

export const walk = (dir: string): Map<string, Buffer> => {
  const files = new Map<string, Buffer>();

  if (!existsSync(dir)) return files;

  for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;

    const path = join(e.parentPath, e.name);

    files.set(posix(relative(dir, path)), readFileSync(path));
  }

  return files;
};

export const load = (path: string): Manifest => {
  const text = read(path);

  return text === undefined ? {} : (JSON.parse(text) as Manifest);
};

const save = (path: string, manifest: Manifest): void => {
  const sorted: Manifest = {};

  for (const key of Object.keys(manifest).sort()) sorted[key] = manifest[key];

  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(sorted, null, 2)}\n`);
};

export const stamp = (path: string, marks: Record<string, Mark>): void => {
  save(path, { ...load(path), ...marks });
};

const free = (path: string): void => {
  if (existsSync(path) && lstatSync(path).isSymbolicLink()) unlinkSync(path);
};

const write = (path: string, text: string | Buffer): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  console.log(`wrote ${posix(relative(ROOT, path))}`);
};

interface Seed {
  raw: Buffer;
  text: Buffer;
}

const block = (setup: string): string => {
  const begin = setup.indexOf(BEGIN);
  const end = setup.indexOf(END);

  if (begin === -1 || end === -1) throw new Error('the guide block markers are missing from the setup skill');

  return `${setup.slice(begin + BEGIN.length, end).trimStart()}\n`;
};

const rendered = (): Record<string, Seed> => {
  const nunjucks = prompts.env([BUNDLE]);
  const files = prompts.render(nunjucks, [BUNDLE]);
  const out: Record<string, Seed> = {};

  for (const [name, text] of Object.entries(files))
    out[`skills/${name}`] = {
      raw: readFileSync(join(BUNDLE, 'skills', name)),
      text: Buffer.from(text),
    };

  out['agents/flywheel.md'] = {
    raw: readFileSync(join(BUNDLE, 'agents', 'flywheel', 'opencode.njk')),
    text: Buffer.from(prompts.agent(nunjucks, 'opencode')),
  };

  return out;
};

const compose = (files: Record<string, Seed>): Record<string, Seed> => {
  const nunjucks = prompts.env([BUNDLE]);
  const mirror: Record<string, Seed> = {};

  for (const [rel, seed] of Object.entries(files)) if (rel.startsWith('skills/')) mirror[rel] = seed;

  mirror['agents/flywheel.md'] = {
    raw: readFileSync(join(BUNDLE, 'agents', 'flywheel', 'antigravity.njk')),
    text: Buffer.from(prompts.agent(nunjucks, 'antigravity')),
  };

  mirror['rules/AGENTS.md'] = {
    raw: readFileSync(join(BUNDLE, 'skills', 'qtm', 'references', 'setup.md')),
    text: Buffer.from(block(readFileSync(join(BUNDLE, 'skills', 'qtm', 'references', 'setup.md'), 'utf8'))),
  };

  const origin = join(BUNDLE, 'plugin');
  const manifest = JSON.parse(readFileSync(join(origin, 'plugin.json'), 'utf8')) as Record<string, unknown>;

  manifest.version = version();

  for (const [rel, raw] of walk(origin))
    mirror[rel] = {
      raw,
      text: rel === 'plugin.json' ? Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`) : raw,
    };

  return mirror;
};

export const up = (): void => {
  const source = join(ROOT, LIVE);
  const target = join(ROOT, SEED);

  if (!existsSync(source)) {
    console.error(`no installed workflows at ${posix(LIVE)} — run the dev sync or --install first.`);
    process.exit(1);
  }

  const marks: Record<string, Mark> = {};
  let count = 0;

  for (const [rel, text] of walk(source)) {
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

export const assemble = (root: string = ROOT): void => {
  const files = rendered();
  const mirror = compose(files);
  let count = 0;

  for (const [rel, seed] of Object.entries(files)) {
    free(join(root, DIST, rel));
    write(join(root, DIST, rel), seed.text);
    count++;
  }

  for (const [rel, seed] of Object.entries(mirror)) {
    free(join(root, PLUGIN, rel));
    write(join(root, PLUGIN, rel), seed.text);
    count++;
  }

  console.log(`${count} files assembled into ${posix(DIST)}.`);
};

export const promotion = (root: string = ROOT): Drift => {
  const live = walk(join(root, LIVE));
  const seed = walk(join(root, SEED));
  const drift: Drift = { changed: [], added: [], gone: [] };

  for (const [rel, text] of live) {
    if (skip(rel)) continue;

    const old = seed.get(rel);

    if (old === undefined) drift.added.push(rel);
    else if (!old.equals(text)) drift.changed.push(rel);
  }

  for (const rel of seed.keys()) if (!skip(rel) && !live.has(rel)) drift.gone.push(rel);

  return drift;
};

export const audit = (root: string = ROOT): Audit => {
  const audit: Audit = { stale: [], missing: [] };
  const present = walk(join(root, DIST));

  for (const [rel, seed] of Object.entries(rendered())) {
    const old = present.get(rel);

    if (old === undefined) audit.missing.push(rel);
    else if (!old.equals(seed.text)) audit.stale.push(rel);
  }

  return audit;
};

export const links = (root: string = ROOT): string[] =>
  LINKS.filter(rel => {
    const path = join(root, rel);
    const link = lstatSync(path, { throwIfNoEntry: false });

    if (!link?.isSymbolicLink()) return true;

    return !existsSync(path);
  });

export const assembled = (root: string = ROOT): Audit => {
  const audit: Audit = { stale: [], missing: [] };
  const present = walk(join(root, PLUGIN));

  for (const [rel, seed] of Object.entries(compose(rendered()))) {
    const old = present.get(rel);

    if (old === undefined) audit.missing.push(rel);
    else if (!old.equals(seed.text)) audit.stale.push(rel);
  }

  return audit;
};

export const uncovered = (root: string = ROOT): string[] => {
  const manifest = load(join(root, MANIFEST));

  return [...walk(join(root, SEED)).keys()].filter(
    rel => !skip(rel) && manifest[`${posix(SEED)}/${rel}`] === undefined,
  );
};

export const status = (): void => {
  const drift = promotion();
  const state = audit();
  const broken = links();
  const unstamped = uncovered();

  console.log('pending promotion (live → seed):');
  if (drift.changed.length + drift.added.length + drift.gone.length === 0) console.log('  none');
  for (const rel of drift.changed) console.log(`  changed ${posix(join(LIVE, rel))}`);
  for (const rel of drift.added) console.log(`  added   ${posix(join(LIVE, rel))}`);
  for (const rel of drift.gone) console.log(`  gone    ${posix(join(SEED, rel))}`);

  console.log(`rendered skills (seed → ${posix(DIST)}):`);
  if (state.stale.length + state.missing.length === 0) console.log('  fresh');
  for (const rel of state.stale) console.log(`  stale   ${rel}`);
  for (const rel of state.missing) console.log(`  missing ${rel}`);

  console.log('links (.agents → dist):');
  if (broken.length === 0) console.log('  resolved');
  for (const rel of broken) console.log(`  broken  ${posix(rel)}`);

  console.log('manifest coverage:');
  if (unstamped.length === 0) console.log('  stamped');
  for (const rel of unstamped) console.log(`  unstamped ${rel}`);

  console.log(`plugin (seed → ${posix(PLUGIN)}):`);
  if (!existsSync(join(ROOT, PLUGIN))) console.log('  absent — assembles with the build');
  else {
    const mirror = assembled();

    if (mirror.stale.length + mirror.missing.length === 0) console.log('  fresh');
    for (const rel of mirror.stale) console.log(`  stale   ${rel}`);
    for (const rel of mirror.missing) console.log(`  missing ${rel}`);
  }
};

const run = (action: string | undefined): void => {
  if (action === 'loopback') up();
  else if (action === 'assemble') assemble();
  else if (action === 'status') status();
  else {
    console.error('usage: tsx apps/loop/src/dx/sync.ts <loopback|assemble|status>');
    process.exit(1);
  }
};

// jest imports this module; dispatch only when tsx runs it as the entry.
if (process.argv[1]?.endsWith('dx/sync.ts')) run(process.argv[2]);
