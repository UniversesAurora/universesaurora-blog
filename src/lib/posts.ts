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

/**
 * Drafts (the test pages among them, such as /posts/style-test/) are built only locally and on the
 * preview site, and there they are listed like any post, so lists, pages and tags can be tried out
 * with them. The real site has none of them: not in lists, feeds, the sitemap or search.
 */
export const SHOW_DRAFTS = import.meta.env.DEV || SITE.preview;

/** Posts, newest first: what lists, feeds and the sitemap show. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', (p) => SHOW_DRAFTS || !p.data.draft);
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

const TZ = 'Asia/Shanghai';
const part = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: TZ, ...o }).format(d);

/** "2024 年 9 月 30 日" */
export const formatDate = (d: Date) => `${part(d, { year: 'numeric' })} 年 ${part(d, { month: 'numeric' })} 月 ${part(d, { day: 'numeric' })} 日`;
/** "9 月 30 日" */
export const formatMonthDay = (d: Date) => `${part(d, { month: 'numeric' })} 月 ${part(d, { day: 'numeric' })} 日`;
export const yearOf = (d: Date) => Number(part(d, { year: 'numeric' }));

/** A fenced code block in Markdown, between backticks or tildes. */
const FENCE = /^(```|~~~)[\s\S]*?^\1/gm;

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

/**
 * Minutes to read, at an unhurried everyday pace: the site is set for slow, comfortable reading,
 * and so is its estimate. 250 Chinese characters a minute (about the average measured for silent
 * reading of Chinese, IReST 2012: 255), 180 English words (below the 228 measured for English),
 * 20 lines of code (read, not skimmed: the posts are about the code), and for each picture, embed
 * or video 12 seconds for the first, a second less for each after, never under 3 (as Medium
 * counts them). Addresses, footnote marks and HTML tags are not read, so they are not counted.
 */
export function readingMinutes(post: Post): number {
  const md = post.body ?? '';
  const codeLines = (md.match(FENCE) ?? []).reduce((n, block) => n + Math.max(0, block.split('\n').length - 2), 0);
  const body = md.replace(FENCE, '');
  const pictures = (body.match(/!\[[^\]]*\]\([^)]*\)/g) ?? []).length;
  const text = body
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[\^[^\]]+\]/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/https?:\/\/\S+/g, '');
  const cjk = (text.match(/[㐀-鿿]/g) ?? []).length;
  const words = (text.replace(/[㐀-鿿]/g, ' ').match(/[A-Za-z0-9_]+/g) ?? []).length;
  let seconds = 0;
  for (let i = 0; i < pictures; i++) seconds += Math.max(3, 12 - i);
  return Math.max(1, Math.round(cjk / 250 + words / 180 + codeLines / 20 + seconds / 60));
}

/** How a tag or category is written in its page's address: as it is, with spaces and slashes made hyphens. */
export const tagSlug = (tag: string) => tag.trim().replace(/[\s/?#%]+/g, '-');

/** One category's or one tag's posts. Each post has at most one category, and any number of tags. */
export type Filter = { kind: 'category' | 'tag'; name: string };
const KIND_PATH = { category: 'category', tag: 'tag' } as const;
/** The posts a list shows: all of them, or one category's or tag's. */
const inFilter = (p: Post, f?: Filter) => !f || (f.kind === 'category' ? p.data.category === f.name : p.data.tags.includes(f.name));

/**
 * The article list: page 1 is /posts/, later pages /posts/page/2/; a category's list is
 * /posts/category/<category>/ and a tag's /posts/tag/<tag>/.
 */
export const listUrl = (filter?: Filter, page = 1) =>
  (filter ? `/posts/${KIND_PATH[filter.kind]}/${encodeURIComponent(tagSlug(filter.name))}/` : '/posts/') + (page > 1 ? `page/${page}/` : '');

/** Link to the article list of one tag, or of one category. */
export const tagUrl = (tag: string) => listUrl({ kind: 'tag', name: tag });
export const categoryUrl = (category: string) => listUrl({ kind: 'category', name: category });

/** Posts on one page of the article list; on the preview site only two, so its few posts make pages. */
export const PER_PAGE = SITE.preview ? 2 : 20;

const counts = (names: string[]) =>
  [...Map.groupBy(names, (t) => t)]
    .map(([name, list]) => ({ name, count: list.length }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
/** Every tag of the published posts with how many posts have it, most used first. */
export const tagCounts = (posts: Post[]) => counts(posts.flatMap((p) => p.data.tags));
/** The same for categories. */
export const categoryCounts = (posts: Post[]) => counts(posts.flatMap((p) => (p.data.category ? [p.data.category] : [])));

/** The pages of one article list (all posts, or one category's or tag's): getStaticPaths entries, page 1 included. */
export function listPages(posts: Post[], filter?: Filter) {
  const list = posts.filter((p) => inFilter(p, filter));
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  return Array.from({ length: pages }, (_, i) => ({
    page: i + 1,
    props: { filter, page: i + 1, pages, entries: list.slice(i * PER_PAGE, (i + 1) * PER_PAGE), total: list.length },
  }));
}

/** getStaticPaths entries for every category's or tag's list: its first page, or its later ones. */
export function filterPaths(posts: Post[], kind: Filter['kind'], later: boolean) {
  return (kind === 'category' ? categoryCounts(posts) : tagCounts(posts)).flatMap(({ name }) =>
    listPages(posts, { kind, name }).slice(later ? 1 : 0, later ? undefined : 1)
      .map(({ page, props }) => ({ params: { name: tagSlug(name), ...(later ? { page: String(page) } : {}) }, props })));
}
