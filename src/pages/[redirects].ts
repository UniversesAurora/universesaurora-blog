// dist/_redirects, which Cloudflare serves as 301 redirects: every address of the old Hexo site
// leads to its new page. (Astro skips files whose names start with "_", hence the parameter.)
import type { APIRoute } from 'astro';
import { getPosts, postUrl, tagUrl } from '../lib/posts.ts';

export const getStaticPaths = () => [{ params: { redirects: '_redirects' } }];

export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const lines: string[] = [];
  for (const post of posts) {
    const { legacy } = post.data;
    if (!legacy) continue;
    const to = postUrl(post.id);
    // The old site answered with and without the trailing slash, and with index.html.
    const base = legacy.replace(/\/?$/, '/');
    lines.push(`${base} ${to} 301`, `${base}index.html ${to} 301`, `${base.slice(0, -1)} ${to} 301`);
  }
  // Old tag and category pages open the article list filtered to that tag. The old site turned
  // "_" into "-" in tag addresses (sk_buff became sk-buff).
  for (const tag of new Set(posts.flatMap((p) => p.data.tags))) {
    const to = tagUrl(tag);
    for (const name of new Set([tag, tag.replace(/_/g, '-')])) {
      const old = encodeURIComponent(name);
      lines.push(`/tags/${old}/ ${to} 301`, `/categories/${old}/ ${to} 301`, `/tags/${old}/page/* ${to} 301`, `/categories/${old}/page/* ${to} 301`);
    }
  }
  lines.push('/about.html /about/ 301', '/archives/* /posts/ 301', '/tags/ /posts/ 301', '/categories/ /posts/ 301', '/page/* /posts/ 301');
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
