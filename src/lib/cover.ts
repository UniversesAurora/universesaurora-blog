// A post's cover, optional: `cover: ./封面.webp` in its front matter (a picture in its folder, or
// the address of one on another site, shown from there as it is), with `coverAlt` (what it shows,
// for screen readers) and `coverCaption` (a line under it on the post's page; someone else's
// picture is credited there as under a figure, "图：作者，CC BY 4.0 https://…", the link at the end
// becoming 来源). It opens the post, at the width of the page, and leads the front page when the post
// is the latest; nowhere else (the columns, the lists and search stay type). It opens in the viewer
// with the post's other pictures, its EXIF read as theirs are (markdown/exif.ts).
import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readShot, type Shot } from './markdown/exif.ts';
import type { Post } from './posts.ts';

const files = import.meta.glob<{ default: ImageMetadata }>('../content/posts/*/*.{webp,avif,jpg,jpeg,png}');

export interface Cover {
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
  const base = { alt: coverAlt ?? '', caption: coverCaption, credit: credited ? coverCaption : undefined, shot };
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

/** The cover's data attributes for the viewer, as a post's own pictures carry them. */
export const coverData = (c: Cover) => Object.fromEntries(Object.entries({
  original: c.original, credit: c.credit, ...c.shot,
}).filter(([, v]) => v).map(([k, v]) => [`data-${k}`, v]));
