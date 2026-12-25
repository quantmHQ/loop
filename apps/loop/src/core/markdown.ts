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

const FRONT = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const BULLET = /^- `([^`]+)`/;
const SUFFIX = /:(\d+(?:-\d+)?)$/;
const NOTE = /^\s*[—-]\s*(.*)$/;
const HEADING = /^## (.+)$/;
const FENCE = /^\s*(```|~~~)/;

const strip = (value: string): string => value.replace(/^["']/, '').replace(/["']$/, '');

/** Splits flat frontmatter keys from the body; block scalars degrade to empty values. */
const meta = (text: string): { keys: Record<string, string>; body: string } => {
  const match = FRONT.exec(text);

  if (match === null) return { keys: {}, body: text };

  const keys: Record<string, string> = {};

  for (const line of (match[1] ?? '').split(/\r?\n/)) {
    const at = line.indexOf(':');

    if (at < 0) continue;

    keys[line.slice(0, at).trim()] = strip(line.slice(at + 1).trim());
  }

  return { keys, body: text.slice(match[0].length) };
};

/** H2 sections outside code fences; each keeps its heading line. */
const split = (body: string): Section[] => {
  const lines = body.split(/\r?\n/);
  const out: Section[] = [];
  let fence = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';

    if (FENCE.test(line)) fence = !fence;

    const heading = fence ? null : HEADING.exec(line);

    if (heading?.[1] !== undefined) out.push({ name: heading[1].trim(), line: i + 1, text: '' });
  }

  for (let i = 0; i < out.length; i += 1) {
    const section = out[i];

    if (section === undefined) continue;

    const next = out[i + 1];
    const start = section.line - 1;
    const end = next === undefined ? lines.length : next.line - 1;

    section.text = lines.slice(start, end).join('\n').trimEnd();
  }

  return out;
};

/** Reads the `Implementation References` section — its name is the authoring contract; a renamed heading yields no refs. */
const refs = (sections: Section[]): Ref[] => {
  const section = sections.find(s => s.name === 'Implementation References');

  if (section === undefined) return [];

  return section.text.split(/\r?\n/).flatMap(line => {
    const bullet = BULLET.exec(line);

    if (bullet?.[1] === undefined) return [];

    const raw = bullet[1];
    const suffix = SUFFIX.exec(raw);
    const note = NOTE.exec(line.slice(bullet[0].length))?.[1] ?? '';

    return [{ path: suffix === null ? raw : raw.slice(0, -suffix[0].length), line: suffix?.[1], note }];
  });
};

const trim = (path: string): string => path.trim().replace(/\/+$/, '');

/** A reference covers a path when they are equal, the reference is a parent, or the path is a parent. */
const covers = (ref: Ref, path: string): boolean => {
  const a = trim(ref.path);
  const b = trim(path);

  return a === b || b.startsWith(`${a}/`) || a.startsWith(`${b}/`);
};

export const markdown = { meta, split, refs, covers };
