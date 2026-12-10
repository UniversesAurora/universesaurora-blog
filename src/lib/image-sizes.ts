// Astro tells the browser that a post's image may be as wide as the image file itself
// (`sizes="(min-width: 1997px) 1997px, 100vw"`), so wide screens download the largest copy.
// Images in posts are never wider than the text column (34em of 21px = 714px), so after the
// build this rewrites `sizes` to say so, and the browser picks a smaller file.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

const COLUMN = 714;

export default function imageSizes(): AstroIntegration {
  return {
    name: 'image-sizes',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const root = join(fileURLToPath(dir), 'posts');
        for (const slug of await readdir(root)) {
          const file = join(root, slug, 'index.html');
          const html = await readFile(file, 'utf8').catch(() => null);
          if (!html) continue;
          const out = html.replace(/(<figure><img[^>]*?)sizes="\(min-width: (\d+)px\) \d+px, 100vw"/g, (_, before, w) =>
            `${before}sizes="(min-width: 48rem) ${Math.min(COLUMN, Number(w))}px, calc(100vw - 2.5rem)"`);
          if (out !== html) await writeFile(file, out);
        }
      },
    },
  };
}
