import { flywheel } from './flywheel.js';

describe('flywheel', () => {
  it('gives opencode a subagent with quantm permissions', () => {
    const text = flywheel('opencode');

    expect(text).toContain('mode: subagent');
    expect(text).toContain('action: quantm_*');
  });

  it('scopes the server to the claude agent', () => {
    const text = flywheel('claude');

    expect(text).toContain('tools: mcp__quantm__*');
    expect(text).toContain('command: npx');
  });

  it('keeps the cursor frontmatter minimal', () => {
    const text = flywheel('cursor');

    expect(text).toContain('name: flywheel');
    expect(text).not.toContain('mcpServers');
    expect(text).not.toContain('permissions');
  });

  it('shares the body', () => {
    for (const harness of ['opencode', 'claude', 'cursor'] as const) {
      const text = flywheel(harness);

      expect(text).toContain('Welcome to the quantm realm.');
      expect(text).toContain('<cockpit>');
    }
  });
});
