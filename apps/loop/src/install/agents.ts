import type { Harness } from './args.js';

const BODY = [
  'You run quantm workflows.',
  '',
  'Use `loops` to find the loop for the work item. Enter it with `leap` and read its charter.',
  'Fly the charter in order, one leap at a time. Load a leap with `leap` only when the previous objectives are met. Never read ahead.',
  'A step is done when its artifact exists.',
  'Use `okfs` for the knowledge bundle and `docs` for records.',
  'Report the outcome, the artifacts, and any blockers.',
].join('\n');

const opencode = [
  '---',
  'description: Runs quantm workflows.',
  'mode: subagent',
  'permissions:',
  '  - action: quantm_*',
  "    resource: '*'",
  '    effect: allow',
  '---',
  '',
  BODY,
  '',
].join('\n');

const claude = [
  '---',
  'name: quantm',
  'description: Runs quantm workflows.',
  'tools: mcp__quantm__*',
  'mcpServers:',
  '  - quantm:',
  '      type: stdio',
  '      command: npx',
  "      args: ['-y', '@quantm.io/loop']",
  '---',
  '',
  BODY,
  '',
].join('\n');

const cursor = [
  '---',
  'name: quantm',
  'description: Runs quantm workflows.',
  '---',
  '',
  BODY,
  '',
].join('\n');

export const render = (harness: Harness): string =>
  harness === 'opencode' ? opencode : harness === 'claude' ? claude : cursor;
