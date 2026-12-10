// Share cards (Open Graph images): a typeset title on paper, drawn at build time with Satori
// (layout to SVG) and resvg (SVG to PNG). No cover pictures are needed.
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import subsetFont from 'subset-font';
import { FONTS } from './fonts/sources.ts';
import { readFont } from './fonts/fetch.ts';
import { getPosts, formatDate, readingMinutes, type Post } from './posts.ts';
import { SITE } from './site.ts';

const C = { paper: '#f4eee2', deep: '#e6dcc8', ink: '#2b2621', soft: '#5c5348', accent: '#a8402c', rule: '#d9cfbe' };
const W = 1200, H = 630;

type El = { type: string; props: Record<string, unknown> };
const el = (type: string, style: Record<string, unknown>, ...children: (El | string)[]): El =>
  ({ type, props: { style: { display: 'flex', ...style }, children } });

let fontsPromise: ReturnType<typeof loadFonts> | undefined;
async function loadFonts() {
  const posts = await getPosts();
  const text = [SITE.title, SITE.description, SITE.motto, 'fusionphoenix.org', '0123456789 年月日约分钟读完·',
    ...posts.flatMap((p) => [p.data.title, ...p.data.tags])].join('');
  // Satori reads static TrueType fonts: pin the variable axes and keep only the card text.
  const cut = async (id: string, axes: Record<string, number>) => {
    const font = FONTS.find((f) => f.id === id)!;
    return subsetFont(await readFont(font), text, { targetFormat: 'sfnt', variationAxes: axes });
  };
  return [
    { name: 'Latin', data: await cut('source-serif', { wght: 600, opsz: 32 }), weight: 600 as const },
    { name: 'Latin', data: await cut('source-serif', { wght: 400, opsz: 20 }), weight: 400 as const },
    { name: 'Heavy', data: await cut('source-han-serif', { wght: 600 }), weight: 600 as const },
    { name: 'Body', data: await cut('zhuque-fangsong', {}), weight: 400 as const },
  ];
}

function frame(content: El[], footer: (El | string)[]): El {
  return el('div', { width: W, height: H, background: C.paper, fontFamily: 'Latin, Heavy', color: C.ink, position: 'relative' },
    el('div', { position: 'absolute', top: 56, left: 80, right: 80, bottom: 48, flexDirection: 'column' },
      el('div', { justifyContent: 'space-between', alignItems: 'baseline', paddingBottom: 16, borderBottom: `2px solid ${C.ink}` },
        el('div', { fontSize: 34, fontWeight: 600, letterSpacing: 8 }, SITE.title),
        el('div', { fontSize: 24, color: C.soft, fontWeight: 400 }, 'fusionphoenix.org')),
      el('div', { height: 5, borderBottom: `1px solid ${C.ink}` }),
      el('div', { flex: 1, flexDirection: 'column', justifyContent: 'center' }, ...content),
      el('div', { justifyContent: 'space-between', alignItems: 'center', paddingTop: 18, borderTop: `1px solid ${C.rule}`, fontSize: 24, color: C.soft, fontFamily: 'Latin, Body', fontWeight: 400 }, ...footer)),
    // The folded corner, as on the site.
    el('div', { position: 'absolute', right: 0, bottom: 0, width: 72, height: 72, background: `linear-gradient(135deg, ${C.deep} 50%, ${C.ink} 50%)` }),
  );
}

async function render(node: El): Promise<Uint8Array> {
  fontsPromise ??= loadFonts();
  const svg = await satori(node as never, { width: W, height: H, fonts: await fontsPromise });
  return new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng();
}

export const postCard = (post: Post) =>
  render(frame([
    el('div', { fontSize: 28, color: C.accent, fontWeight: 600, letterSpacing: 4, marginBottom: 20 }, post.data.tags.slice(0, 3).join('　')),
    el('div', { fontSize: post.data.title.length > 28 ? 60 : 72, fontWeight: 600, lineHeight: 1.3, maxWidth: 1000, wordBreak: 'keep-all' }, post.data.title),
  ], [
    el('div', {}, `${formatDate(post.data.date)}　·　约 ${readingMinutes(post)} 分钟读完`),
    el('div', { fontFamily: 'Latin, Heavy', fontWeight: 600, color: C.ink, marginRight: 70 }, SITE.author),
  ]));

export const siteCard = () =>
  render(frame([
    el('div', { fontSize: 120, fontWeight: 600, letterSpacing: 24 }, SITE.title),
    el('div', { fontSize: 32, color: C.soft, fontFamily: 'Latin, Body', fontWeight: 400, marginTop: 20 }, SITE.description),
  ], [
    el('div', { fontStyle: 'normal' }, SITE.motto),
    el('div', { marginRight: 70 }, '创刊于 2022 年 5 月'),
  ]));
