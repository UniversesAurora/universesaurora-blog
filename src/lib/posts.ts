import { getCollection, type CollectionEntry } from 'astro:content';
import { SITE } from './site.ts';

export type Post = CollectionEntry<'posts'>;

/** A post's address. */
export const postUrl = (id: string) => `/posts/${id}/`;
/** Inline style that lets a post's title glide between the lists and the post (view transitions). */
export const titleTransition = (id: string) => `view-transition-name: post-${id}; view-transition-class: title`;
/** The same for its number. */
export const numberTransition = (id: string) => `view-transition-name: no-${id}; view-transition-class: number`;

/**
 * A post's number, shown on the front page, the article list and the post: the oldest published
 * post is 01. `posts` is getPosts()'s list (newest first) and `i` the post's place in it. Drafts
 * have no number.
 */
export const postNumber = (posts: Post[], i: number) => String(posts.length - i).padStart(2, '0');

/** Published posts, newest first: what lists, feeds and the sitemap show. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', (p) => !p.data.draft);
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/**
 * Drafts get a page of their own only locally and on the preview site, and are listed nowhere
 * (the style test page, /posts/style-test/, is one).
 */
export async function getDrafts(): Promise<Post[]> {
  if (!import.meta.env.DEV && !SITE.preview) return [];
  return getCollection('posts', (p) => p.data.draft);
}

const TZ = 'Asia/Shanghai';
const part = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: TZ, ...o }).format(d);

/** "2024 年 9 月 30 日" */
export const formatDate = (d: Date) => `${part(d, { year: 'numeric' })} 年 ${part(d, { month: 'numeric' })} 月 ${part(d, { day: 'numeric' })} 日`;
/** "9 月 30 日" */
export const formatMonthDay = (d: Date) => `${part(d, { month: 'numeric' })} 月 ${part(d, { day: 'numeric' })} 日`;
export const yearOf = (d: Date) => Number(part(d, { year: 'numeric' }));

/** A fenced code block in Markdown. */
const FENCE = /^```[\s\S]*?^```/gm;

/** Markdown body reduced to plain prose: no code, no headings, no markup. */
function prose(md: string): string[] {
  return md
    .replace(FENCE, '')
    .replace(/^:::[\s\S]*?^:::/gm, '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p && !/^(#|!\[|<|\||>|\[\^|[-*+] |\d+\. |\$\$)/.test(p))
    .map((p) =>
      p
        .replace(/\[\^[^\]]+\]/g, '')
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/[*_~`]/g, '')
        .replace(/\s*\n\s*/g, ' '),
    );
}

/** The post's summary: its description, or its opening text cut to about `max` characters. */
export function excerpt(post: Post, max = 140): string {
  if (post.data.description) return post.data.description;
  let out = '';
  for (const p of prose(post.body ?? '')) {
    out += (out ? ' ' : '') + p;
    if ([...out].length >= 40) break;
  }
  const chars = [...out];
  return chars.length > max ? chars.slice(0, max).join('').replace(/[，、；：,;:\s]+$/, '') + '……' : out;
}

/** Minutes to read: about 400 Chinese characters or 200 English words a minute; code is skimmed. */
export function readingMinutes(post: Post): number {
  const md = post.body ?? '';
  const code = (md.match(FENCE) ?? []).join('\n');
  const text = md.replace(FENCE, '');
  const cjk = (text.match(/[㐀-鿿]/g) ?? []).length;
  const words = (text.replace(/[㐀-鿿]/g, ' ').match(/[A-Za-z0-9_]+/g) ?? []).length;
  const codeLines = code.split('\n').length;
  return Math.max(1, Math.round(cjk / 400 + words / 200 + codeLines / 60));
}

/** Link to the article list filtered to one tag. */
export const tagUrl = (tag: string) => `/posts/?tag=${encodeURIComponent(tag)}`;
