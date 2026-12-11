// The photo viewer shows a post's own pictures from their files as they are (full quality, EXIF
// and all), while the page shows the build's compressed copies. A picture at
// src/content/posts/<post>/<file> is served at /originals/<post>/<file>: the dev server reads it
// from the post's folder, and after a build the files the pages point to are copied into dist.
import { copyFile, mkdir, readdir, readFile, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

const POSTS = fileURLToPath(new URL('../content/posts/', import.meta.url));
const PREFIX = '/originals/';
const TYPES: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif' };

/** The address of a post's picture as it is, or undefined for one outside the posts' folders. */
export function originalUrl(src: string, base: URL | undefined): string | undefined {
  if (!base || /^[a-z]+:/i.test(src) || src.startsWith('/')) return undefined;
  const file = fileURLToPath(new URL(decodeURI(src.split(/[?#]/)[0]), base));
  const rel = relative(POSTS, file);
  if (rel.startsWith('..') || !TYPES[extname(file).toLowerCase()]) return undefined;
  return PREFIX + rel.split(sep).map(encodeURIComponent).join('/');
}

/** The file behind an /originals/ address, if it is one of the posts' pictures. */
const fileOf = (url: string): string | undefined => {
  const rel = decodeURIComponent(url.slice(PREFIX.length).split(/[?#]/)[0]);
  const file = resolve(POSTS, rel);
  return file.startsWith(POSTS) && TYPES[extname(file).toLowerCase()] ? file : undefined;
};

async function* pages(dir: string): AsyncGenerator<string> {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* pages(p);
    else if (e.name.endsWith('.html')) yield p;
  }
}

export default function originals(): AstroIntegration {
  return {
    name: 'originals',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(PREFIX, async (req, res, next) => {
          const file = fileOf(PREFIX + (req.url ?? '').replace(/^\//, ''));
          if (!file || !(await stat(file).catch(() => null))) return next();
          res.setHeader('Content-Type', TYPES[extname(file).toLowerCase()]);
          createReadStream(file).pipe(res);
        });
      },
      'astro:build:done': async ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const wanted = new Set<string>();
        for await (const page of pages(out)) {
          for (const m of (await readFile(page, 'utf8')).matchAll(/data-original="(\/originals\/[^"]+)"/g)) wanted.add(m[1]);
        }
        for (const url of wanted) {
          const file = fileOf(url);
          if (!file) continue;
          const dest = join(out, decodeURIComponent(url));
          await mkdir(dirname(dest), { recursive: true });
          await copyFile(file, dest);
        }
        logger.info(`${wanted.size} original picture(s) copied`);
      },
    },
  };
}
