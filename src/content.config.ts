import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  // One folder per post: src/content/posts/<slug>/index.md, with its images beside it.
  loader: glob({ pattern: '*/index.md', base: './src/content/posts', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: z.object({
    title: z.string(),
    /** An optional subtitle, set under the title on the post's page, the front page's lead and its share card. */
    subtitle: z.string().optional(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    /** One category per post, shown above the title like a newspaper section, before the tags. */
    category: z.string().optional(),
    tags: z.array(z.string()).default([]),
    /** Summary for the front page, the feed and search engines; defaults to the opening text. */
    description: z.string().optional(),
    draft: z.boolean().default(false),
    /** An optional cover (src/lib/cover.ts): a picture in the post's folder or an address. */
    cover: z.string().optional(),
    coverAlt: z.string().optional(),
    coverCaption: z.string().optional(),
    /** Which part of the cover to keep where it is cropped: top, bottom, left, right, or "x% y%". */
    coverPosition: z.string().optional(),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: z.object({ title: z.string() }),
});

export const collections = { posts, pages };
