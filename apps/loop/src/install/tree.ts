import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';

/** The workflow tree an installer version wrote, materialized from the immutable npm version. */
export const tree = (version: string): Record<string, string> | undefined => {
  const dir = mkdtempSync(join(tmpdir(), 'quantm-tree-'));

  try {
    execFileSync('npm', ['pack', `@quantm.io/loop@${version}`, '--pack-destination', dir], { stdio: 'ignore' });

    const tgz = readdirSync(dir).find(file => file.endsWith('.tgz'));

    if (tgz === undefined) return undefined;

    execFileSync('tar', ['-xzf', join(dir, tgz), '-C', dir, 'package/dist/prompts/workflows'], { stdio: 'ignore' });

    const root = join(dir, 'package', 'dist', 'prompts', 'workflows');

    if (!existsSync(root)) return undefined;

    const files: Record<string, string> = {};

    for (const e of readdirSync(root, { recursive: true, withFileTypes: true })) {
      if (!e.isFile()) continue;

      const path = join(e.parentPath, e.name);

      files[relative(root, path).split(sep).join('/')] = readFileSync(path, 'utf8');
    }

    return files;
  } catch {
    return undefined;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
