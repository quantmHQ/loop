import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { edit } from './edit';

const base = mkdtempSync(join(tmpdir(), 'quantm-edit-'));

afterAll(() => rmSync(base, { recursive: true, force: true }));

describe('edit', () => {
  it('adds a key and keeps comments and siblings', () => {
    const file = join(base, 'opencode.json');

    writeFileSync(file, '{\n  // keep me\n  "mcp": { "servers": { "other": { "type": "local" } } }\n}\n');

    expect(edit.patch(file, ['mcp', 'servers', 'quantm'], { type: 'local' })).toBe('new');

    const text = readFileSync(file, 'utf8');

    expect(text).toContain('// keep me');
    expect(text).toContain('"other"');
    expect(text).toContain('"quantm"');
    expect(readFileSync(`${file}.bak`, 'utf8')).toContain('// keep me');
  });

  it('is a no-op when the value is present', () => {
    const file = join(base, 'same.json');

    writeFileSync(file, '{ "a": 1 }\n');

    expect(edit.patch(file, ['a'], 1)).toBe('same');
  });

  it('creates the file and its directory when missing', () => {
    const file = join(base, 'deep', 'new.json');

    expect(edit.patch(file, ['x'], 1)).toBe('new');
    expect(readFileSync(file, 'utf8')).toContain('"x": 1');
  });

  it('reports file state', () => {
    expect(edit.state(join(base, 'none.md'), 'x')).toBe('new');

    const file = join(base, 'one.md');

    edit.put(file, 'x');

    expect(edit.state(file, 'x')).toBe('same');
    expect(edit.state(file, 'y')).toBe('conflict');
  });

  it('compares tables and arrays by value, so a recorded server config reads as same', () => {
    const recorded = { type: 'stdio', command: 'npx', args: ['-y', '@quantm.io/loop'] };

    expect(edit.same(recorded, { args: ['-y', '@quantm.io/loop'], command: 'npx', type: 'stdio' })).toBe(true);
    expect(edit.same(recorded, { ...recorded, args: ['-y', '@quantm.io/other'] })).toBe(false);
    expect(edit.same(recorded, { ...recorded, args: 'npx' })).toBe(false);
  });
});
