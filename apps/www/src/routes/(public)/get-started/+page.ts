import type { PageLoad } from './$types';
import src from './+page.md?raw';

// `?raw` reads the proposal text, not the compiled component. `+page.md` is the
// proposal copy verbatim, so it carries no frontmatter and the split is positional:
// the `# ` title must come first, the lede second.
const [head, lede] = src.split('\n\n');

export const load: PageLoad = () => ({
  title: `${head.slice(2)} | Quantm`,
  description: lede,
});
