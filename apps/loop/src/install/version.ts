import { readFileSync } from 'node:fs';
import { join } from 'node:path';

interface Package {
  version: string;
}

export const VERSION: string = (
  JSON.parse(readFileSync(join(__dirname, '..', '..', 'package.json'), 'utf8')) as Package
).version;
