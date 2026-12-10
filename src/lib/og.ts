// Share cards (Open Graph images): a typeset title on paper, drawn at build time with Satori
// (layout to SVG) and resvg (SVG to PNG). No cover pictures are needed.
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import subsetFont from 'subset-font';
import { FONTS } from './fonts/sources.ts';
import { readFont } from './fonts/fetch.ts';
import { getPosts, formatDate, readingMinutes, postNumber, type Post } from './posts.ts';
import { latinRuns } from './latin.ts';
import { SITE } from './site.ts';
import { LIGHT as C } from './palette.ts';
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
  );
}

// Tags as on the site: Chinese tracked out, Latin words at their normal spacing.
const tag = (text: string) =>
  el('div', { alignItems: 'baseline' }, ...latinRuns(text).map((r) => el('span', { letterSpacing: r.latin ? 0 : 4 }, r.text)));

async function render(node: El): Promise<Uint8Array> {
  fontsPromise ??= loadFonts();
  const svg = await satori(node as never, { width: W, height: H, fonts: await fontsPromise });
  return new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng();
}

/*
 * The title's size and lines. Satori breaks Chinese between any two characters, so the lines are
 * chosen here: short titles are set larger on one line; longer ones are split in two where the
 * lines come out most even, preferring spaces and punctuation to the word boundaries of
 * Intl.Segmenter, and never before closing or after opening punctuation. Widths are estimated in
 * ems from the characters.
 */
const TITLE_WIDTH = 960;
const ems = (s: string) => [...s].reduce((w, c) =>
  w + (c === ' ' ? .25 : /[⺀-￯]/.test(c) ? 1 : /[A-Z]/.test(c) ? .68 : /[a-z0-9]/.test(c) ? .52 : .4), 0);
function titleLines(title: string): { size: number; lines: string[] } {
  for (const size of [84, 72]) if (ems(title) * size <= TITLE_WIDTH) return { size, lines: [title] };
  const parts = [...new Intl.Segmenter('zh-Hans', { granularity: 'word' }).segment(title)].map((s) => s.segment);
  let best = { at: 0, width: Infinity, score: Infinity };
  for (let k = 1; k < parts.length; k++) {
    if (/^[：，。、；！？）」』”’》…·:,.;!?)\]]/.test(parts[k]) || /[（「『“‘《(\[]$/.test(parts[k - 1])) continue;
    const width = Math.max(ems(parts.slice(0, k).join('').trim()), ems(parts.slice(k).join('').trim()));
    // A break at a space or after punctuation is safest; between two Chinese words the
    // dictionary may be wrong (it splits 内核), so those cost as much as two characters.
    const soft = parts[k] === ' ' || parts[k - 1] === ' ' || /[：，、；。！？:,;]$/.test(parts[k - 1]);
    if (width + (soft ? 0 : 2) < best.score) best = { at: k, width, score: width + (soft ? 0 : 2) };
  }
  const lines = [parts.slice(0, best.at).join('').trim(), parts.slice(best.at).join('').trim()];
  return { size: Math.min(66, Math.floor(TITLE_WIDTH / best.width)), lines };
}

// A post's card follows the top of its page: the number in the accent colour beside the tags,
// set large so it anchors the card, then the title. Drafts have no number.
export async function postCard(post: Post) {
  const posts = await getPosts();
  const i = posts.findIndex((p) => p.id === post.id);
  const number = i < 0 ? '' : postNumber(posts, i);
  const title = titleLines(post.data.title);
  return render(frame([
    el('div', { alignItems: 'baseline', gap: 28, marginBottom: 18 },
      ...(number ? [el('div', { fontSize: 112, lineHeight: 1, fontWeight: 400, color: C.accent, letterSpacing: -2 }, number)] : []),
      el('div', { alignItems: 'baseline', gap: 26, fontSize: 30, color: C.accent, fontWeight: 600 }, ...post.data.tags.slice(0, 4).map(tag))),
    el('div', { flexDirection: 'column', fontSize: title.size, fontWeight: 600, lineHeight: 1.3 }, ...title.lines.map((line) => el('div', {}, line))),
  ], [
    el('div', {}, `${formatDate(post.data.date)}　·　约 ${readingMinutes(post)} 分钟读完`),
    el('div', { fontFamily: 'Latin, Heavy', fontWeight: 600, color: C.ink }, SITE.author),
  ]));
}

export const siteCard = () =>
  render(frame([
    el('div', { fontSize: 120, fontWeight: 600, letterSpacing: 24 }, SITE.title),
    el('div', { fontSize: 32, color: C.soft, fontFamily: 'Latin, Body', fontWeight: 400, marginTop: 20 }, SITE.description),
  ], [
    el('div', { fontStyle: 'normal' }, SITE.motto),
  ]));
