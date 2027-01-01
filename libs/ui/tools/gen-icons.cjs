// oxlint-disable typescript/no-require-imports
// Writes the icon registry icon.svelte reads. `config` is the one place that
// decides which glyphs ship: alias → (iconset, name). The output is flattened
// to `{ icons }` with no set-level dimensions, and icon.svelte hands an entry
// straight to @iconify/svelte, so each entry carries the set's default width
// and height itself.
const fs = require('fs');
const path = require('path');
const { getIcons } = require('@iconify/utils');

const ROOT = path.resolve(__dirname, '..');

const groups = {
  lucide: require('@iconify-json/lucide/icons.json'),
  'simple-icons': require('@iconify-json/simple-icons/icons.json'),
};

const config = {
  sun: { iconset: 'lucide', name: 'sun' },
  moon: { iconset: 'lucide', name: 'moon' },
  chevronup: { iconset: 'lucide', name: 'chevron-up' },
  github: { iconset: 'simple-icons', name: 'github' },
  discord: { iconset: 'simple-icons', name: 'discord' },
  x: { iconset: 'simple-icons', name: 'x' },
  calendar: { iconset: 'lucide', name: 'calendar' },
  userpen: { iconset: 'lucide', name: 'user-pen' },
  copy: { iconset: 'lucide', name: 'copy' },
  check: { iconset: 'lucide', name: 'check' },
};

const icons = {};
for (const [alias, { iconset, name }] of Object.entries(config)) {
  const source = groups[iconset];
  if (!source) {
    console.warn(`[gen-icons] iconset "${iconset}" not registered in groups`);
    continue;
  }
  const extracted = getIcons(source, [name]);
  if (extracted.icons[name]) {
    icons[alias] = {
      ...extracted.icons[name],
      width: source.width,
      height: source.height,
    };
  } else {
    console.warn(`[gen-icons] "${name}" not found in ${iconset}`);
  }
}

const out = path.resolve(ROOT, 'src/lib/components/icon/icons.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ icons }), 'utf8');
console.log(`[gen-icons] ${Object.keys(icons).length} icons → ${out}`);
