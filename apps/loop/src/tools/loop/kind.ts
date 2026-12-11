export type Kind = 'agent' | 'inline';

/** Frontmatter declares the workflow's kind: only an exact `inline` opts out of the default `agent`. */
export const kind = (keys: Record<string, string>): Kind => (keys.kind === 'inline' ? 'inline' : 'agent');
