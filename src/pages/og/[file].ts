// /og/<post>.png (or .jpg, for a post with a cover) for each post and /og/site.png for the other pages.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getPosts, type Post } from '../../lib/posts.ts';
import { postCard, siteCard } from '../../lib/og.ts';
import { cardUrl } from '../../lib/cover.ts';

export const getStaticPaths: GetStaticPaths = async () => [
  { params: { file: 'site.png' }, props: {} },
  ...(await getPosts()).map((post) => ({ params: { file: cardUrl(post).slice('/og/'.length) }, props: { post } })),
];

export const GET: APIRoute = async ({ props }) => {
  const { post } = props as { post?: Post };
  const card = post ? await postCard(post) : { data: await siteCard(), type: 'image/png' };
  return new Response(card.data as BodyInit, { headers: { 'Content-Type': card.type } });
};
