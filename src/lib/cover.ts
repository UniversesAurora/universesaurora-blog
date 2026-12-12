// A post's cover, optional: `cover: ./封面.webp` in its front matter (a picture in its folder, or
// the address of one on another site, shown from there as it is), with `coverAlt` (what it shows,
// for screen readers) and `coverCaption` (a line under it on the post's page; someone else's
// picture is credited there as under a figure, "图：作者，CC BY 4.0 https://…", the link at the end
// becoming 来源). It opens the post, at the width of the page, and leads the front page when the post
// is the latest; nowhere else (the columns, the lists and search stay type). It opens in the viewer
// with the post's other pictures, its EXIF read as theirs are (markdown/exif.ts).
// Where it is cropped (the front page's band, the share card), the middle is kept; `coverPosition`
// keeps another part: top, bottom, left, right (or two of them, "top left"), or "30% 20%".
import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import { join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { readShot, type Shot } from './markdown/exif.ts';
import type { Post } from './posts.ts';

const files = import.meta.glob<{ default: ImageMetadata }>('../content/posts/*/*.{webp,avif,jpg,jpeg,png}');

export interface Cover {
  /** Where to crop, as fractions across and down (0.5 0.5 is the middle). */
  x: number; y: number;
  src: string; srcset?: string; width: number; height: number;
  alt: string; caption?: string; credit?: string; original?: string; shot: Shot;
}

const WIDTHS = [640, 960, 1280, 1600, 2048];

export async function coverOf(post: Post): Promise<Cover | undefined> {
  const { cover, coverAlt, coverCaption } = post.data;
  if (!cover) return undefined;
  const folder = pathToFileURL(join(process.cwd(), 'src/content/posts', post.id) + '/');
  const { shot, width, height } = await readShot(cover, folder);
  // A caption ending in an address is a credit: the line under the cover, and in the viewer.
  const credited = coverCaption && /\shttps?:\/\/\S+$/.test(coverCaption);
  const { x, y } = position(post.data.coverPosition, post.id);
  const base = { x, y, alt: coverAlt ?? '', caption: coverCaption, credit: credited ? coverCaption : undefined, shot };
  if (/^https?:\/\//.test(cover)) {
    if (!width || !height) throw new Error(`${post.id}: cannot read the size of the cover ${cover}`);
    return { ...base, src: cover, width, height };
  }
  const file = cover.replace(/^\.\//, '');
  const load = files[`../content/posts/${post.id}/${file}`];
  if (!load) throw new Error(`${post.id}: no cover ${cover} in the post's folder`);
  const meta = (await load()).default;
  const img = await getImage({ src: meta, widths: WIDTHS.filter((w) => w < meta.width).concat(meta.width), format: 'webp', quality: 80 });
  return {
    ...base, src: img.src, srcset: img.srcSet.attribute, width: meta.width, height: meta.height,
    original: `/originals/${encodeURIComponent(post.id)}/${encodeURIComponent(file)}`,
  };
}

/** The address of a post's share card (og.ts): a JPEG when it has a cover, a PNG of type otherwise. */
export const cardUrl = (post: Post) => `/og/${post.id}.${post.data.cover ? 'jpg' : 'png'}`;

/** The cover's file as it is, for the share card (og.ts). */
export async function coverFile(post: Post): Promise<Uint8Array> {
  const cover = post.data.cover!;
  if (/^https?:\/\//.test(cover)) {
    const res = await fetch(cover, { headers: { 'User-Agent': 'blog-build/1.0' } });
    if (!res.ok) throw new Error(`${post.id}: cannot fetch the cover ${cover} (${res.status})`);
    return new Uint8Array(await res.arrayBuffer());
  }
  return readFile(join(process.cwd(), 'src/content/posts', post.id, decodeURI(cover.replace(/^\.\//, ''))));
}

const WORDS: Record<string, [axis: 'x' | 'y', at: number]> = {
  top: ['y', 0], bottom: ['y', 1], left: ['x', 0], right: ['x', 1], center: ['x', .5], centre: ['x', .5],
  上: ['y', 0], 下: ['y', 1], 左: ['x', 0], 右: ['x', 1], 中: ['x', .5],
};

function position(raw: string | undefined, id: string): { x: number; y: number } {
  const at = { x: .5, y: .5 };
  if (!raw) return at;
  const pct = /^\s*(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s*$/.exec(raw);
  if (pct) return { x: Math.min(1, +pct[1] / 100), y: Math.min(1, +pct[2] / 100) };
  for (const word of raw.trim().split(/\s+/)) {
    const w = WORDS[word.toLowerCase()];
    if (!w) throw new Error(`${id}: coverPosition "${raw}" is not top, bottom, left, right, center or "x% y%"`);
    at[w[0]] = w[1];
  }
  return at;
}

/** The cover's crop for CSS's object-position. */
export const coverPosition = (c: Cover) => `${+(c.x * 100).toFixed(2)}% ${+(c.y * 100).toFixed(2)}%`;

/** The cover's data attributes for the viewer, as a post's own pictures carry them. */
export const coverData = (c: Cover) => Object.fromEntries(Object.entries({
  original: c.original, credit: c.credit, ...c.shot,
}).filter(([, v]) => v).map(([k, v]) => [`data-${k}`, v]));
