// The Atom feed, at the same address as on the old site, with each post's full text.
import type { APIRoute } from 'astro';
import { render } from 'astro:content';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { SITE } from '../lib/site.ts';
import { getPosts, excerpt, postUrl } from '../lib/posts.ts';
import { coverOf } from '../lib/cover.ts';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPosts();
  const container = await AstroContainer.create();
  const abs = (path: string) => new URL(path, site).href;
  const entries = await Promise.all(
    posts.map(async (post) => {
      const { Content } = await render(post);
      // The cover, if any, opens the post in feed readers too.
      const cover = await coverOf(post);
      const top = cover ? `<figure><img src="${esc(cover.src)}" width="${cover.width}" height="${cover.height}" alt="${esc(cover.alt)}">${cover.caption ? `<figcaption>${esc(cover.caption)}</figcaption>` : ''}</figure>` : '';
      const html = (top + await container.renderToString(Content))
        // Feed readers show the notes at the end; the margin copies would repeat them.
        .replace(/<span class="sidenote"[\s\S]*?<\/span><\/span>|<span class="sidenote"[^>]*>[\s\S]*?<\/span>/g, '')
        .replace(/(src|href)="(\/[^"]*)"/g, (_, attr, path) => `${attr}="${abs(path)}"`)
        .replace(/srcset="[^"]*"/g, '');
      const url = abs(postUrl(post.id));
      return `<entry>
<title>${esc(post.data.title)}</title>
<link href="${url}"/>
<id>${url}</id>
<published>${post.data.date.toISOString()}</published>
<updated>${(post.data.updated ?? post.data.date).toISOString()}</updated>
${post.data.tags.map((t) => `<category term="${esc(t)}"/>`).join('')}
<summary>${esc(excerpt(post))}</summary>
<content type="html">${esc(html)}</content>
</entry>`;
    }),
  );
  const updated = posts.map((p) => (p.data.updated ?? p.data.date).getTime()).reduce((a, b) => Math.max(a, b), 0);
  const body = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="zh-CN">
<title>${esc(SITE.title)}</title>
<subtitle>${esc(SITE.description)}</subtitle>
<link href="${abs('/atom.xml')}" rel="self"/>
<link href="${abs('/')}"/>
<id>${abs('/')}</id>
<updated>${new Date(updated).toISOString()}</updated>
<author><name>${esc(SITE.author)}</name></author>
${entries.join('\n')}
</feed>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
};
