// The postmark on a tweet's stamp (src/lib/markdown/embeds.ts), drawn at build time as an SVG:
// a French date stamp of a sorting machine. A ring with the town arched along its top and the
// region along its bottom, the hour, day and month, and year in the middle, and seven wavy lines
// running off over the stamp. The letters are outlines taken from Barlow Semi Condensed (a
// DIN-like grotesque, close to the lettering on French date stamps), so the page loads no font
// for them. The ink is worn by an SVG filter: speckled, fainter in patches, its edges a little
// ragged, as a rubber stamp leaves it; each tweet's own seed gives each postmark its own wear.
import { create, type Font } from 'fontkitten';
import { readFont } from './fonts/fetch.ts';
import type { FontSource } from './fonts/sources.ts';

export const STAMP_FONT: FontSource = {
  id: 'postmark',
  family: 'Barlow Semi Condensed',
  url: 'https://raw.githubusercontent.com/google/fonts/1179807583d55291a13604e30b6affd988d08bb4/ofl/barlowsemicondensed/BarlowSemiCondensed-Medium.ttf',
  sha256: '4998b693a190b76f2b11315844345a8546c1e2e6a320905507a9eed04edf8b48',
  weight: '500',
  role: 'latin',
};

let loading: Promise<Font | null> | undefined;
let font: Font | null = null;

/** Loads the font once; without it (no network at the first build), tweets have no postmark. */
export function loadPostmarkFont(): Promise<Font | null> {
  loading ??= readFont(STAMP_FONT).then((b) => (font = create(b) as Font)).catch((e) => {
    console.warn(`[postmark] font unavailable, tweets go without a postmark: ${e.message}`);
    return null;
  });
  return loading;
}

const r2 = (s: string) => s.replace(/-?\d+\.\d+/g, (n) => String(Math.round(+n * 10) / 10));

/** Glyphs of a text with their advances in px at the given size, and the tracking added. */
function glyphs(f: Font, text: string, size: number, track: number) {
  const s = size / f.unitsPerEm;
  const gs = f.glyphsForString(text).map((g) => ({ g, w: g.advanceWidth * s + track * size }));
  return { s, gs, width: gs.reduce((a, x) => a + x.w, 0) - track * size };
}

/** One glyph, its centre placed at (x, y) on the baseline and turned by rot radians. */
function place(g: any, s: number, x: number, y: number, rot: number): string {
  const c = Math.cos(rot), n = Math.sin(rot), a = g.advanceWidth;
  return r2(g.path.transform(s * c, s * n, s * n, -s * c, x - (s * c * a) / 2, y - (s * n * a) / 2).toSVG());
}

/** A line of text centred on cx, its baseline at y. */
function line(f: Font, text: string, size: number, cx: number, y: number, track = 0.04): string {
  const { s, gs, width } = glyphs(f, text, size, track);
  let x = cx - width / 2, out = '';
  for (const { g, w } of gs) { out += place(g, s, x + (g.advanceWidth * s) / 2, y, 0); x += w; }
  return out;
}

/** Text along a circle round (cx, cy): on its top reading clockwise, the letters' feet on radius
 *  r; on its bottom reading the other way, the letters' heads towards the centre. */
function arc(f: Font, text: string, size: number, cx: number, cy: number, r: number, top: boolean, track = 0.08): string {
  const { s, gs, width } = glyphs(f, text, size, track);
  let d = -width / 2, out = '';
  for (const { g, w } of gs) {
    const mid = (d + (g.advanceWidth * s) / 2) / r;
    const phi = top ? mid : Math.PI - mid;
    out += place(g, s, cx + r * Math.sin(phi), cy - r * Math.cos(phi), top ? phi : phi - Math.PI);
    d += w;
  }
  return out;
}

/** Seven wavy lines from x0 to x1, centred on y. */
function waves(x0: number, x1: number, y: number): string {
  const len = 9, amp = 1.9, gap = 4.6;
  let d = '';
  for (let i = 0; i < 7; i++) {
    const yy = y + (i - 3) * gap;
    d += `M${x0} ${r2(String(yy + 0.001))}`;
    for (let x = x0; x < x1 - 0.1; x += len) d += `q${len / 4} ${-amp} ${len / 2} 0t${len / 2} 0`;
  }
  return d;
}

export const POSTMARK = { width: 128, height: 66 };

/** The postmark for a tweet posted at iso (Beijing time, like the rest of the site), or '' without the font. */
export function postmark(iso: string, id: string): string {
  if (!font) return '';
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Shanghai', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' })
    .formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  const cx = 33, cy = 33, R = 31;
  const letters =
    arc(font, 'SAN FRANCISCO', 7.6, cx, cy, 23.6, true) +
    arc(font, 'CALIFORNIE', 7.6, cx, cy, 29, false) +
    line(font, `${+p.hour}H`, 6.6, cx, cy - 8.6) +
    line(font, `${+p.day}-${+p.month}`, 11, cx, cy + 4.2, 0.02) +
    line(font, p.year, 7.4, cx, cy + 13.4, 0.1);
  const seed = Number(id.slice(-6)) % 997 || 7;
  const fid = `pm-${id}`;
  const { width: W, height: H } = POSTMARK;
  // The wear: fine noise punches speckles out of the ink; broad noise makes patches where the
  // stamp pressed lightly; the fine noise also nudges the ink's edges by a fraction of a pixel.
  const filter = `<filter id="${fid}" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="${seed}" result="fine"/>` +
    `<feColorMatrix in="fine" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -9 6.3" result="speck"/>` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="${seed + 31}" result="broad"/>` +
    `<feColorMatrix in="broad" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.4 0 0 0 -0.3" result="press"/>` +
    `<feComposite in="speck" in2="press" operator="arithmetic" k1="1" result="wear"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="fine" scale="1.1" xChannelSelector="R" yChannelSelector="G" result="ragged"/>` +
    `<feComposite in="ragged" in2="wear" operator="in"/></filter>`;
  return `<svg class="tweet-postmark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">${filter}` +
    `<g filter="url(#${fid})" fill="currentColor" stroke="currentColor">` +
    `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke-width="1.7"/>` +
    `<circle cx="${cx - 26.6}" cy="${cy}" r="1.1" stroke="none"/><circle cx="${cx + 26.6}" cy="${cy}" r="1.1" stroke="none"/>` +
    `<path d="${letters}" stroke="none"/>` +
    `<path d="${waves(cx + R + 4, W - 1, cy)}" fill="none" stroke-width="1.3" stroke-linecap="round"/></g></svg>`;
}

/** The stamp on a tweet that is gone: a French "return to sender", a double frame round two lines,
 *  worn like the postmark. '' without the font. */
export function returnStamp(id: string): string {
  if (!font) return '';
  const W = 104, H = 44, seed = (Number(id.slice(-5)) % 991) + 3, fid = `rs-${id}`;
  const letters = line(font, 'RETOUR', 15, W / 2, 22, 0.16) + line(font, 'À L’ENVOYEUR', 8.4, W / 2, 34.5, 0.12);
  const filter = `<filter id="${fid}" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="${seed}" result="fine"/>` +
    `<feColorMatrix in="fine" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -9 6.3" result="speck"/>` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="${seed + 17}" result="broad"/>` +
    `<feColorMatrix in="broad" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.4 0 0 0 -0.3" result="press"/>` +
    `<feComposite in="speck" in2="press" operator="arithmetic" k1="1" result="wear"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="fine" scale="1.1" xChannelSelector="R" yChannelSelector="G" result="ragged"/>` +
    `<feComposite in="ragged" in2="wear" operator="in"/></filter>`;
  return `<svg class="tweet-return" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">${filter}` +
    `<g filter="url(#${fid})" fill="currentColor" stroke="currentColor">` +
    `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="2" fill="none" stroke-width="2"/>` +
    `<rect x="5.5" y="5.5" width="${W - 11}" height="${H - 11}" rx="1" fill="none" stroke-width=".9"/>` +
    `<path d="${letters}" stroke="none"/></g></svg>`;
}
