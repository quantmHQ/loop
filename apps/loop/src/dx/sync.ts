import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';

import { agent, env, record } from '../core/prompts.js';
import type { Harness } from '../install/args.js';
import { read } from '../install/edit.js';
import { plan } from '../install/plan.js';
import { version } from '../install/version.js';
import { BUNDLE } from '../tools/loop/entries.js';

const ROOT = process.cwd();
const LIVE = join('.agents', 'quantm', 'workflows');
const SEED = join('apps', 'loop', 'src', 'prompts', 'workflows');
const SKILLS = join('.agents', 'skills');
const AGENT = join('.opencode', 'agents', 'flywheel.md');
const PLUGIN = join('apps', 'loop', 'plugin');
const MANIFEST = join('apps', 'loop', 'sync-manifest.json');
const BEGIN = '<!-- quantm:begin -->';
const END = '<!-- quantm:end -->';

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

export const sha = (text: string): string => createHash('sha256').update(text).digest('hex');

// bytecode is copied as-is by the up sync but git-ignored — never named as pending promotion.
export const skip = (rel: string): boolean => rel.split('/').includes('__pycache__') || /\.py[cod]$/.test(rel);

export const walk = (dir: string): Map<string, string> => {
  const files = new Map<string, string>();

  if (!existsSync(dir)) return files;

  for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;

    const path = join(e.parentPath, e.name);

    files.set(posix(relative(dir, path)), readFileSync(path, 'utf8'));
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

const write = (path: string, text: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  console.log(`wrote ${posix(relative(ROOT, path))}`);
};

interface Seed {
  source: string;
  raw: string;
  text: string;
}

const block = (setup: string): string => {
  const begin = setup.indexOf(BEGIN);
  const end = setup.indexOf(END);

  if (begin === -1 || end === -1) throw new Error('the guide block markers are missing from the setup skill');

  return `${setup.slice(begin + BEGIN.length, end).trimStart()}\n`;
};

const compose = (): Record<string, Seed> => {
  const nunjucks = env([BUNDLE]);
  const files = record(nunjucks, [BUNDLE]);
  const plugin = join(BUNDLE, 'plugin');
  const mirror: Record<string, Seed> = {};

  for (const [name, text] of Object.entries(files))
    mirror[`skills/${name}`] = {
      source: posix(relative(ROOT, join(BUNDLE, 'skills', name))),
      raw: readFileSync(join(BUNDLE, 'skills', name), 'utf8'),
      text,
    };

  mirror['agents/flywheel.md'] = {
    source: posix(relative(ROOT, join(BUNDLE, 'agents', 'flywheel', 'antigravity.njk'))),
    raw: readFileSync(join(BUNDLE, 'agents', 'flywheel', 'antigravity.njk'), 'utf8'),
    text: agent(nunjucks, 'antigravity'),
  };

  mirror['rules/AGENTS.md'] = {
    source: posix(relative(ROOT, join(BUNDLE, 'skills', 'qtm', 'references', 'setup.md'))),
    raw: readFileSync(join(BUNDLE, 'skills', 'qtm', 'references', 'setup.md'), 'utf8'),
    text: block(files['qtm/references/setup.md'] ?? ''),
  };

  const copy = (rel: string): Seed => {
    const raw = readFileSync(join(plugin, rel), 'utf8');

    return { source: posix(relative(ROOT, join(plugin, rel))), raw, text: raw };
  };

  const manifest = JSON.parse(readFileSync(join(plugin, 'plugin.json'), 'utf8')) as Record<string, unknown>;

  manifest.version = version();

  mirror['mcp.json'] = copy('mcp.json');
  mirror['README.md'] = copy('README.md');
  mirror['assets/icon.svg'] = copy('assets/icon.svg');
  mirror['plugin.json'] = { ...copy('plugin.json'), text: `${JSON.stringify(manifest, null, 2)}\n` };

  return mirror;
};

export const down = (): void => {
  const nunjucks = env([BUNDLE]);
  const files = record(nunjucks, [BUNDLE]);
  const agents = { opencode: agent(nunjucks, 'opencode') } as Record<Harness, string>;
  const marks: Record<string, Mark> = {};

  for (const action of plan({ harnesses: ['opencode'], scope: 'project', agents }, { home: homedir(), cwd: ROOT }, files)) {
    if (action.kind === 'skill') {
      for (const [name, text] of Object.entries(files)) {
        free(join(action.path, name.split('/')[0] ?? ''));
        write(join(action.path, name), text);
        marks[`${posix(SKILLS)}/${name}`] = {
          source: posix(relative(ROOT, join(BUNDLE, 'skills', name))),
          source_hash: sha(readFileSync(join(BUNDLE, 'skills', name), 'utf8')),
          hash: sha(text),
        };
      }
    } else if (action.kind === 'agent' && action.text !== undefined) {
      write(action.path, action.text);
      marks[posix(AGENT)] = {
        source: posix(relative(ROOT, join(BUNDLE, 'agents', 'flywheel', 'opencode.njk'))),
        source_hash: sha(readFileSync(join(BUNDLE, 'agents', 'flywheel', 'opencode.njk'), 'utf8')),
        hash: sha(action.text),
      };
    }
  }

  stamp(join(ROOT, MANIFEST), marks);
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
    marks[`${posix(SEED)}/${rel}`] = { source: posix(join(LIVE, rel)), source_hash: sha(text), hash: sha(text) };
    count++;
  }

  stamp(join(ROOT, MANIFEST), marks);
  console.log(`${count} files synced to ${posix(SEED)}.`);
};

export const assemble = (root: string = ROOT): void => {
  const mirror = compose();
  const marks: Record<string, Mark> = {};

  for (const [rel, seed] of Object.entries(mirror)) {
    free(join(root, PLUGIN, rel));
    write(join(root, PLUGIN, rel), seed.text);
    marks[`${posix(PLUGIN)}/${rel}`] = { source: seed.source, source_hash: sha(seed.raw), hash: sha(seed.text) };
  }

  stamp(join(root, MANIFEST), marks);
  console.log(`${Object.keys(mirror).length} files assembled to ${posix(PLUGIN)}.`);
};

export const promotion = (root: string = ROOT): Drift => {
  const live = walk(join(root, LIVE));
  const seed = walk(join(root, SEED));
  const drift: Drift = { changed: [], added: [], gone: [] };

  for (const [rel, text] of live) {
    if (skip(rel)) continue;

    const old = seed.get(rel);

    if (old === undefined) drift.added.push(rel);
    else if (old !== text) drift.changed.push(rel);
  }

  for (const rel of seed.keys()) if (!skip(rel) && !live.has(rel)) drift.gone.push(rel);

  return drift;
};

export const audit = (root: string = ROOT): Audit => {
  const nunjucks = env([BUNDLE]);
  const audit: Audit = { stale: [], missing: [] };

  for (const [rel, text] of Object.entries(record(nunjucks, [BUNDLE]))) {
    const old = read(join(root, SKILLS, rel));

    if (old === undefined) audit.missing.push(rel);
    else if (old !== text) audit.stale.push(rel);
  }

  const flywheel = read(join(root, AGENT));

  if (flywheel === undefined) audit.missing.push(posix(AGENT));
  else if (flywheel !== agent(nunjucks, 'opencode')) audit.stale.push(posix(AGENT));

  return audit;
};

export const assembled = (root: string = ROOT): Audit => {
  const audit: Audit = { stale: [], missing: [] };
  const present = walk(join(root, PLUGIN));

  for (const [rel, seed] of Object.entries(compose())) {
    const old = present.get(rel);

    if (old === undefined) audit.missing.push(rel);
    else if (old !== seed.text) audit.stale.push(rel);
  }

  return audit;
};

export const uncovered = (root: string = ROOT): string[] => {
  const manifest = load(join(root, MANIFEST));

  return [...walk(join(root, SEED)).keys()].filter(rel => !skip(rel) && manifest[`${posix(SEED)}/${rel}`] === undefined);
};

export const status = (): void => {
  const drift = promotion();
  const rendered = audit();
  const unstamped = uncovered();

  console.log('pending promotion (live → seed):');
  if (drift.changed.length + drift.added.length + drift.gone.length === 0) console.log('  none');
  for (const rel of drift.changed) console.log(`  changed ${posix(join(LIVE, rel))}`);
  for (const rel of drift.added) console.log(`  added   ${posix(join(LIVE, rel))}`);
  for (const rel of drift.gone) console.log(`  gone    ${posix(join(SEED, rel))}`);

  console.log('rendered skills (seed → .agents):');
  if (rendered.stale.length + rendered.missing.length === 0) console.log('  fresh');
  for (const rel of rendered.stale) console.log(`  stale   ${rel}`);
  for (const rel of rendered.missing) console.log(`  missing ${rel}`);

  console.log('manifest coverage:');
  if (unstamped.length === 0) console.log('  stamped');
  for (const rel of unstamped) console.log(`  unstamped ${rel}`);

  console.log(`plugin (seed → ${posix(PLUGIN)}):`);
  if (!existsSync(join(ROOT, PLUGIN))) console.log('  absent — assembles from the seed at release');
  else {
    const state = assembled();

    if (state.stale.length + state.missing.length === 0) console.log('  fresh');
    for (const rel of state.stale) console.log(`  stale   ${rel}`);
    for (const rel of state.missing) console.log(`  missing ${rel}`);
  }
};

const run = (action: string | undefined): void => {
  if (action === 'opencode') down();
  else if (action === 'loopback') up();
  else if (action === 'assemble') assemble();
  else if (action === 'status') status();
  else {
    console.error('usage: tsx apps/loop/src/dx/sync.ts <opencode|loopback|assemble|status>');
    process.exit(1);
  }
};

// jest imports this module; dispatch only when tsx runs it as the entry.
if (process.argv[1]?.endsWith('dx/sync.ts')) run(process.argv[2]);
