import type { APIRoute } from 'astro';
import { getPosts, postUrl } from '../lib/posts.ts';

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPosts();
  const urls = [
    { loc: '/', lastmod: posts[0]?.data.date },
    { loc: '/posts/', lastmod: posts[0]?.data.date },
    { loc: '/about/' },
    ...posts.map((p) => ({ loc: postUrl(p.id), lastmod: p.data.updated ?? p.data.date })),
  ];
  const body = `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `<url><loc>${new URL(u.loc, site).href}</loc>${u.lastmod ? `<lastmod>${u.lastmod.toISOString()}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
