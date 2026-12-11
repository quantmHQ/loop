export type Harness = 'opencode' | 'claude' | 'cursor';

export type Scope = 'global' | 'project';

export interface Install {
  kind: 'install';
  harnesses: Harness[];
  scope: Scope;
  dry: boolean;
  force: boolean;
}

export interface Serve {
  kind: 'serve';
}

export type Command = Install | Serve;

export const HARNESS: Harness[] = ['opencode', 'claude', 'cursor'];

export const USAGE = 'usage: loop --install [opencode|claude|cursor|all] [--project] [--dry-run] [--force]';

const flag = (arg: string, install: Install): boolean => {
  if (arg === '--project') install.scope = 'project';
  else if (arg === '--dry-run') install.dry = true;
  else if (arg === '--force') install.force = true;
  else return false;

  return true;
};

export const parse = (argv: string[]): Command => {
  if (argv.length === 0) return { kind: 'serve' };

  if (argv[0] !== '--install') throw new Error(`unknown argument: ${argv[0]}`);

  const install: Install = {
    kind: 'install',
    harnesses: [],
    scope: 'global',
    dry: false,
    force: false,
  };

  for (const arg of argv.slice(1)) {
    if (arg.startsWith('--') && flag(arg, install)) continue;

    if (arg === 'all') install.harnesses = [...HARNESS];
    else if (HARNESS.includes(arg as Harness)) install.harnesses.push(arg as Harness);
    else throw new Error(`unknown argument: ${arg}`);
  }

  return install;
};
