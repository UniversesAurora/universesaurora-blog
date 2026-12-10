// /og/<post>.png for each post and /og/site.png for the other pages.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getPosts, getDrafts, type Post } from '../../lib/posts.ts';
import { postCard, siteCard } from '../../lib/og.ts';

export const getStaticPaths: GetStaticPaths = async () => [
  { params: { id: 'site' }, props: {} },
  ...[...(await getPosts()), ...(await getDrafts())].map((post) => ({ params: { id: post.id }, props: { post } })),
];

export const GET: APIRoute = async ({ props }) => {
  const { post } = props as { post?: Post };
  const png = post ? await postCard(post) : await siteCard();
  return new Response(png as BodyInit, { headers: { 'Content-Type': 'image/png' } });
};
