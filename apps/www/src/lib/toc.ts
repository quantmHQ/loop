import type { ParsePlugin } from 'mdsvex/compile';

export interface Heading {
  id: string;
  text: string;
  depth: number;
}

export const toc = (): ParsePlugin => ({
  name: 'toc',
  sequential: true,
  heading: {
    parse: (node, ctx) => () => {
      const id = node.attrs.id;
      const depth = node.depth;
      if (typeof id !== 'string' || !id || !depth || depth < 2 || depth > 3) return;
      ctx.add('headings', { id, text: ctx.text(node), depth });
    },
  },
});
