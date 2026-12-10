// Writes dist/_redirects, which Cloudflare serves as 301 redirects: every address of the old
// Hexo site leads to its new page.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

const POSTS = 'src/content/posts';

export default function legacyRedirects(): AstroIntegration {
  return {
    name: 'legacy-redirects',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const lines: string[] = [];
        const tags = new Set<string>();
        for (const slug of await readdir(POSTS)) {
          const md = await readFile(join(POSTS, slug, 'index.md'), 'utf8').catch(() => '');
          const fm = md.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
          const legacy = fm.match(/^legacy:\s*(\S+)/m)?.[1];
          if (legacy) lines.push(`${legacy} /posts/${slug}/ 301`, `${legacy}index.html /posts/${slug}/ 301`, `${legacy.replace(/\/$/, '')} /posts/${slug}/ 301`);
          for (const t of fm.match(/^tags:\s*\[(.*)\]/m)?.[1].split(',') ?? []) if (t.trim()) tags.add(t.trim());
        }
        // Old tag and category pages open the article list filtered to that tag. The old site
        // turned "_" into "-" in tag addresses (sk_buff became sk-buff).
        for (const t of tags) {
          const target = `/posts/?tag=${encodeURIComponent(t)}`;
          const names = new Set([t, t.replace(/_/g, '-')]);
          for (const n of names) {
            const enc = encodeURIComponent(n);
            lines.push(`/tags/${enc}/ ${target} 301`, `/categories/${enc}/ ${target} 301`);
            lines.push(`/tags/${enc}/page/* ${target} 301`, `/categories/${enc}/page/* ${target} 301`);
          }
        }
        lines.push(
          '/about.html /about/ 301',
          '/archives/* /posts/ 301',
          '/tags/ /posts/ 301',
          '/categories/ /posts/ 301',
          '/page/* /posts/ 301',
        );
        await writeFile(join(fileURLToPath(dir), '_redirects'), lines.join('\n') + '\n');
        logger.info(`${lines.length} redirects`);
      },
    },
  };
}
