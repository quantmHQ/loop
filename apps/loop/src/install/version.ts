import { readFileSync } from 'node:fs';
import { join } from 'node:path';

let cached: string | undefined;

/** The installer's package version, read once from the manifest two levels up — the install marker's baseline. */
export const version = (): string =>
  (cached ??= (JSON.parse(readFileSync(join(__dirname, '..', '..', 'package.json'), 'utf8')) as { version: string })
    .version);
