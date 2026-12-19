// Fonts for the built site: each font is cut down to the characters the site actually uses and
// saved as WOFF2. The Chinese fonts are also split into slices, and every page lists only the
// slices that hold its own characters, so a page downloads little more than it draws. Slices
// shared by many pages are cached by the browser across pages.
//
// During `astro dev` the full font files are served instead, so nothing is cut.
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import subsetFont from 'subset-font';
import { FONTS, LATIN_ROLES, type FontSource } from './sources.ts';
import { fontFile, readFont } from './fetch.ts';
import { collectPageText, type Role } from './collect.ts';

/** Placeholder the layout prints; replaced by each page's @font-face rules and preloads. */
export const PLACEHOLDER = '<meta name="font-faces">';
/** Same, for pages that may show any text of the site: they list every font file (without
 * preloading), and the browser downloads the ones the text on screen needs. */
export const PLACEHOLDER_ALL = '<meta name="font-faces" content="all">';
/**
 * What one more font file costs a page, in bytes of font data it is worth: the request and the
 * file's own tables. Two groups of characters are merged into one file when the pages that need
 * both save more than this, compared with what the other pages then download in vain.
 */
const FILE_COST = 4000;
/** Rough size of one Chinese character in a WOFF2 file. */
const CHAR_COST = 350;

/**
 * Splits a font's characters into files. Characters used by exactly the same pages start in
 * one group, so no page downloads a character it does not show; then groups are merged while
 * that saves more in requests than it wastes in bytes.
 */
export function groupChars(pageChars: Set<string>[]): string[][] {
  const users = new Map<string, number[]>();
  pageChars.forEach((chars, i) => { for (const c of chars) (users.get(c) ?? users.set(c, []).get(c)!).push(i); });
  const bySig = new Map<string, { chars: string[]; pages: Set<number> }>();
  for (const [c, pages] of users) {
    const key = pages.join(',');
    (bySig.get(key) ?? bySig.set(key, { chars: [], pages: new Set(pages) }).get(key)!).chars.push(c);
  }
  const groups = [...bySig.values()];
  const gain = (a: (typeof groups)[0], b: (typeof groups)[0]) => {
    let both = 0, onlyA = 0, onlyB = 0;
    for (const p of a.pages) b.pages.has(p) ? both++ : onlyA++;
    onlyB = b.pages.size - both;
    return FILE_COST * both - CHAR_COST * (b.chars.length * onlyA + a.chars.length * onlyB);
  };
  for (;;) {
    let best = 0, bi = -1, bj = -1;
    for (let i = 0; i < groups.length; i++)
      for (let j = i + 1; j < groups.length; j++) {
        const g = gain(groups[i], groups[j]);
        if (g > best) [best, bi, bj] = [g, i, j];
      }
    if (bi < 0) break;
    const [a, b] = [groups[bi], groups[bj]];
    groups[bi] = { chars: [...a.chars, ...b.chars], pages: new Set([...a.pages, ...b.pages]) };
    groups.splice(bj, 1);
  }
  return groups.map((g) => g.chars.sort());
}
const OUT_DIR = 'fonts';

const range = (chars: Iterable<string>) => {
  const cps = [...new Set([...chars].map((c) => c.codePointAt(0)!))].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < cps.length; ) {
    let j = i;
    while (j + 1 < cps.length && cps[j + 1] === cps[j] + 1) j++;
    const hex = (n: number) => n.toString(16).toUpperCase();
    parts.push(i === j ? `U+${hex(cps[i])}` : `U+${hex(cps[i])}-${hex(cps[j])}`);
    i = j + 1;
  }
  return parts.join(',');
};

/** The Latin font only draws Latin text; Chinese quotes, dashes and the ellipsis come from the
 * Chinese fonts (the same split as isLatin in collect.ts). */
const LATIN_RANGE = 'U+20-B6,U+B8-24F,U+2000-2013,U+2016-2017,U+201A-201B,U+201E-2025,U+2027-206F,U+20AC,U+2122';

/**
 * Until Source Serif 4 arrives, Latin text is set in Times New Roman (on iPhones, Macs and
 * Windows), scaled to Source Serif's average width and given its line metrics, so lines barely
 * move when the font is swapped in. Measured with fontTools: average width of English text 0.4476em
 * against 0.4011em; ascent 1.036, descent 0.335, no line gap. (Safari applies the size only.)
 */
const FALLBACK_METRICS = 'size-adjust:111.59%;ascent-override:92.84%;descent-override:30.02%;line-gap-override:0%';
export const FALLBACK_FACES = [
  ['normal', '400', 'Times New Roman', 'TimesNewRomanPSMT'],
  ['italic', '400', 'Times New Roman Italic', 'TimesNewRomanPS-ItalicMT'],
  ['normal', '600', 'Times New Roman Bold', 'TimesNewRomanPS-BoldMT'],
].map(([style, weight, full, ps]) =>
  `@font-face{font-family:"Source Serif 4 Fallback";src:local("${full}"),local("${ps}");font-style:${style};font-weight:${weight};unicode-range:${LATIN_RANGE};${FALLBACK_METRICS}}`,
).join('');
/** Chinese fonts: split into slices, each page lists the slices it needs. */
const SLICED = new Set<Role>(['body', 'heavy', 'mono-cjk', 'math-cjk']);
/** Fonts for the first screen, preloaded; code and formulas load when they are drawn. The console
 * font is only on the 404 page, where it is the first thing on screen. */
const PRELOAD = new Set<Role>(['latin', 'body', 'heavy', 'console']);

const face = (font: FontSource, url: string, unicodeRange = font.unicodeRange ?? (LATIN_ROLES.has(font.role) && font.role !== 'math' ? LATIN_RANGE : undefined)) =>
  `@font-face{font-family:"${font.family}";src:url(${url}) format("woff2");font-weight:${font.weight};` +
  `font-style:${font.style ?? 'normal'};font-display:swap${unicodeRange ? `;unicode-range:${unicodeRange}` : ''}` +
  `${font.descriptors ? `;${font.descriptors}` : ''}}`;

/** @font-face rules that point at the full fonts, for the dev server. */
export function devFontFaces(): string {
  return FALLBACK_FACES + FONTS.map((f) => face(f, `/@site-fonts/${f.id}.ttf`).replace('format("woff2")', 'format("truetype")')).join('');
}

async function htmlFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

interface Slice { font: FontSource; chars: Set<string>; url: string; bytes: number }

export default function siteFonts(): AstroIntegration {
  return {
    name: 'site-fonts',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          const m = req.url?.match(/^\/@site-fonts\/([\w-]+)\.ttf$/);
          const font = m && FONTS.find((f) => f.id === m[1]);
          if (!font) return next();
          res.setHeader('Content-Type', 'font/ttf');
          createReadStream(await fontFile(font)).pipe(res);
        });
      },
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = await htmlFiles(root);
        const pages = new Map<string, { html: string; text: Record<Role, Set<string>> }>();
        for (const file of files) {
          const html = await readFile(file, 'utf8');
          if (html.includes(PLACEHOLDER) || html.includes(PLACEHOLDER_ALL)) pages.set(file, { html, text: collectPageText(html) });
        }
        await mkdir(join(root, OUT_DIR), { recursive: true });
        const slices: Slice[] = [];
        for (const font of FONTS) {
          const groups = SLICED.has(font.role)
            ? groupChars([...pages.values()].map((p) => p.text[font.role]))
            : [[...new Set([...pages.values()].flatMap((p) => [...p.text[font.role]]))]];
          const source = await readFont(font);
          for (const group of groups) {
            if (!group.length) continue;
            const data = await subsetFont(source, group.join(''), { targetFormat: 'woff2', variationAxes: font.axes, keepFeatures: font.features });
            const hash = createHash('sha256').update(data).digest('hex').slice(0, 10);
            const name = `${font.id}.${hash}.woff2`;
            await writeFile(join(root, OUT_DIR, name), data);
            slices.push({ font, chars: new Set(group), url: `/${OUT_DIR}/${name}`, bytes: data.length });
          }
        }
        let total = 0;
        const report: string[] = [];
        for (const [file, { html, text }] of pages) {
          const all = html.includes(PLACEHOLDER_ALL);
          const needed = slices.filter((s) => [...text[s.font.role]].some((c) => s.chars.has(c)));
          const used = all ? slices : needed;
          const css = used.map((s) => face(s.font, s.url, SLICED.has(s.font.role) ? range(s.chars) : undefined)).join('');
          const preload = needed
            .filter((s) => PRELOAD.has(s.font.role))
            .map((s) => `<link rel="preload" href="${s.url}" as="font" type="font/woff2" crossorigin>`)
            .join('');
          await writeFile(file, html.replace(all ? PLACEHOLDER_ALL : PLACEHOLDER, `${preload}<style>${FALLBACK_FACES}${css}</style>`));
          const bytes = needed.reduce((n, s) => n + s.bytes, 0);
          total += bytes;
          report.push(`${relative(root, file).replaceAll('\\', '/')}: ${used.length} files, ${(bytes / 1024).toFixed(0)} KB`);
        }
        const all = slices.reduce((n, s) => n + s.bytes, 0);
        logger.info(`${slices.length} font files, ${(all / 1024).toFixed(0)} KB in all; per page:\n  ${report.join('\n  ')}`);
      },
    },
  };
}
