import { kind } from './kind.js';

describe('kind', () => {
  it('defaults to agent without frontmatter', () => {
    expect(kind({})).toBe('agent');
  });

  it('reads an explicit interactive', () => {
    expect(kind({ kind: 'interactive' })).toBe('interactive');
  });

  it('falls back to agent on an unknown value', () => {
    expect(kind({ kind: 'dialog' })).toBe('agent');
  });
});
