export type Mark = '✓' | '=' | '✗';

export const row = (mark: Mark, name: string, text: string): string =>
  `${mark} ${name.padEnd(12)} ${text}`;
