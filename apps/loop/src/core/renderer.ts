import path from 'node:path';

import nunjucks from 'nunjucks';

type CreateRenderer = (root: string | string[]) => nunjucks.Environment;

class RelativeFileSystemLoader extends nunjucks.FileSystemLoader {
  override resolve(from: string, to: string) {
    if (to.startsWith('./') || to.startsWith('../')) {
      return path.resolve(path.dirname(from), to);
    }

    return super.resolve(from, to);
  }
}

export const renderer: CreateRenderer = (root) =>
  new nunjucks.Environment(new RelativeFileSystemLoader(root, { noCache: true }), {
    autoescape: false,
  });
