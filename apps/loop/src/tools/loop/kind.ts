export type Kind = 'agent' | 'interactive';

/** Frontmatter declares the page's kind: only an exact `interactive` opts in, everything else is `agent`. */
export const kind = (keys: Record<string, string>): Kind => (keys.kind === 'interactive' ? 'interactive' : 'agent');
