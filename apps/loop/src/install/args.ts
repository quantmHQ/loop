import type { Client } from '~/core';

export type Harness = Exclude<Client, 'antigravity'>;

export interface Install {
  kind: 'install';
}

export interface Serve {
  kind: 'serve';
}

export type Command = Install | Serve;

export const HARNESS: Harness[] = ['opencode', 'claude', 'cursor'];

export const USAGE = 'usage: loop --install';

const parse = (argv: string[]): Command => {
  if (argv.length === 0) return { kind: 'serve' };

  if (argv.length === 1 && argv[0] === '--install') return { kind: 'install' };

  throw new Error(`unknown argument: ${argv[0] === '--install' ? argv[1] : argv[0]}`);
};

export const args = { parse };
