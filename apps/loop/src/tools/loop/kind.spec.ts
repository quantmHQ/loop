import { kind } from './kind.js';

describe('kind', () => {
  it('defaults to agent without frontmatter', () => {
    expect(kind({})).toBe('agent');
  });

  it('reads an explicit inline', () => {
    expect(kind({ kind: 'inline' })).toBe('inline');
  });

  it('falls back to agent on an unknown value', () => {
    expect(kind({ kind: 'interactive' })).toBe('agent');
  });
});
