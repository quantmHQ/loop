import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { patch, put, state } from './edit.js';

const base = mkdtempSync(join(tmpdir(), 'quantm-edit-'));

afterAll(() => rmSync(base, { recursive: true, force: true }));

describe('edit', () => {
  it('adds a key and keeps comments and siblings', () => {
    const file = join(base, 'opencode.json');

    writeFileSync(
      file,
      '{\n  // keep me\n  "mcp": { "servers": { "other": { "type": "local" } } }\n}\n',
    );

    expect(patch(file, ['mcp', 'servers', 'quantm'], { type: 'local' })).toBe('new');

    const text = readFileSync(file, 'utf8');

    expect(text).toContain('// keep me');
    expect(text).toContain('"other"');
    expect(text).toContain('"quantm"');
    expect(readFileSync(`${file}.bak`, 'utf8')).toContain('// keep me');
  });

  it('is a no-op when the value is present', () => {
    const file = join(base, 'same.json');

    writeFileSync(file, '{ "a": 1 }\n');

    expect(patch(file, ['a'], 1)).toBe('same');
  });

  it('creates the file and its directory when missing', () => {
    const file = join(base, 'deep', 'new.json');

    expect(patch(file, ['x'], 1)).toBe('new');
    expect(readFileSync(file, 'utf8')).toContain('"x": 1');
  });

  it('reports file state', () => {
    expect(state(join(base, 'none.md'), 'x')).toBe('new');

    const file = join(base, 'one.md');

    put(file, 'x');

    expect(state(file, 'x')).toBe('same');
    expect(state(file, 'y')).toBe('conflict');
  });
});
