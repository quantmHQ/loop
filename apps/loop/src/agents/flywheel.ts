import { join } from 'node:path';

import { renderer } from '../core/renderer.js';
import type { Harness } from '../install/args.js';

const FLYWHEEL = join(__dirname, 'defs', 'flywheel');
const njk = renderer(FLYWHEEL);

export const flywheel = (harness: Harness): string => njk.render(`${harness}.njk`);
