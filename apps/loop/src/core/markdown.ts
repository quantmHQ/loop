import { readFileSync } from 'node:fs';
import { relative } from 'node:path';

export interface Section {
  name: string;
  line: number;
  text: string;
}

export interface Ref {
  path: string;
  line?: string;
  note: string;
}

export type Keys = Record<string, string | undefined>;

export interface Meta {
  keys: Keys;
  body: string;
}

export interface Sheet {
  id: string;
  path: string;
  keys: Keys;
  body: string;
  title: string;
  desc: string;
  sections: Section[];
  refs: Ref[];
}

export const CLAIM = /^(\d+(?:-\d+)?)-(.+)$/;

const FRONT = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const BULLET = /^- `([^`]+)`/;
const SUFFIX = /:(\d+(?:-\d+)?)$/;
const NOTE = /^\s*[—-]\s*(.*)$/;
const HEADING = /^## (.+)$/;
const TITLE = /^# (.+)$/m;
const FENCE = /^\s*(```|~~~)/;
const MAX = 400;

const strip = (value: string): string => value.replace(/^["']/, '').replace(/["']$/, '');

const meta = (text: string): Meta => {
  const match = FRONT.exec(text);

  if (match === null) return { keys: {}, body: text };

  const keys: Keys = {};

  for (const line of match[1].split(/\r?\n/)) {
    const at = line.indexOf(':');

    if (at < 0) continue;

    keys[line.slice(0, at).trim()] = strip(line.slice(at + 1).trim());
  }

  return { keys, body: text.slice(match[0].length) };
};

const split = (body: string): Section[] => {
  const lines = body.split(/\r?\n/);
  const out: Section[] = [];
  let fence = false;

  for (const [i, line] of lines.entries()) {
    if (FENCE.test(line)) fence = !fence;

    const heading = fence ? null : HEADING.exec(line);

    if (heading !== null) out.push({ name: heading[1].trim(), line: i + 1, text: '' });
  }

  for (const [i, section] of out.entries()) {
    const end = i + 1 < out.length ? out[i + 1].line - 1 : lines.length;

    section.text = lines
      .slice(section.line - 1, end)
      .join('\n')
      .trimEnd();
  }

  return out;
};

const refs = (sections: Section[]): Ref[] => {
  const section = sections.find(s => s.name === 'Implementation References');

  if (section === undefined) return [];

  return section.text.split(/\r?\n/).flatMap(line => {
    const bullet = BULLET.exec(line);

    if (bullet === null) return [];

    const raw = bullet[1];
    const suffix = SUFFIX.exec(raw);
    const note = NOTE.exec(line.slice(bullet[0].length))?.[1] ?? '';

    return [{ path: suffix === null ? raw : raw.slice(0, -suffix[0].length), line: suffix?.[1], note }];
  });
};

const trim = (path: string): string => path.trim().replace(/\/+$/, '');

const covers = (ref: Ref, path: string): boolean => {
  const a = trim(ref.path);
  const b = trim(path);

  return a === b || b.startsWith(`${a}/`) || a.startsWith(`${b}/`);
};

const clip = (text: string): string => (text.length <= MAX ? text : `${text.slice(0, MAX).replace(/\s+\S*$/, '')}…`);

const list = (all: Section[]): string => {
  const lines = all.map(s => `  ${s.name} (${s.text.split(/\r?\n/).length} lines)`);

  return ['Sections', ...(lines.length === 0 ? ['  (none)'] : lines)].join('\n');
};

const miss = (page: string, section: string, all: Section[]): string =>
  `not_found: ${page}#${section} — sections: ${all.length === 0 ? '(none)' : all.map(s => s.name).join(', ')}`;

const page = (file: string, root: string): Sheet => {
  const { keys, body } = meta(readFileSync(file, 'utf8'));
  const id = relative(root, file).replace(/\.md$/, '');
  const sections = split(body);

  return {
    id,
    path: file,
    keys,
    body,
    title: keys.title ?? TITLE.exec(body)?.[1] ?? id,
    desc: keys.description ?? '',
    sections,
    refs: refs(sections),
  };
};

export const markdown = { meta, split, refs, covers, clip, list, miss, page };
