import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';

// The reverse dev sync — installed workflows fold back into the package seed.
// Always overwrites, no conflict check: git is the only undo. Runs at the workspace root.
const source = join(process.cwd(), '.agents', 'quantm', 'workflows');
const target = join(process.cwd(), 'apps', 'loop', 'src', 'prompts', 'workflows');

const free = (path: string): void => {
  if (existsSync(path) && lstatSync(path).isSymbolicLink()) unlinkSync(path);
};

const write = (path: string, text: string): void => {
  free(path);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  console.log(`wrote ${relative(process.cwd(), path).split(sep).join('/')}`);
};

if (!existsSync(source)) {
  console.error(
    `no installed workflows at ${relative(process.cwd(), source).split(sep).join('/')} — run the dev sync or --install first.`,
  );
  process.exit(1);
}

let count = 0;

for (const e of readdirSync(source, { recursive: true, withFileTypes: true })) {
  if (!e.isFile()) continue;

  const path = join(e.parentPath, e.name);

  write(join(target, relative(source, path)), readFileSync(path, 'utf8'));
  count++;
}

console.log(`${count} files synced to apps/loop/src/prompts/workflows.`);
