import { render } from './agents.js';

describe('agents', () => {
  it('gives opencode a subagent with quantm permissions', () => {
    const text = render('opencode');

    expect(text).toContain('mode: subagent');
    expect(text).toContain('action: quantm_*');
  });

  it('scopes the server to the claude agent', () => {
    const text = render('claude');

    expect(text).toContain('tools: mcp__quantm__*');
    expect(text).toContain('command: npx');
  });

  it('keeps the cursor frontmatter minimal', () => {
    const text = render('cursor');

    expect(text).toContain('name: quantm');
    expect(text).not.toContain('mcpServers');
    expect(text).not.toContain('permissions');
  });

  it('shares the body', () => {
    for (const harness of ['opencode', 'claude', 'cursor'] as const)
      expect(render(harness)).toContain('You run quantm workflows.');
  });
});
