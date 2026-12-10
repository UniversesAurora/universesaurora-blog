// Works out which characters each built page draws with each font role, so the fonts can be
// cut down to exactly those characters. Keep the selectors here in step with the CSS that
// assigns the fonts (src/styles/base.css: --font-heavy, code and math).
import { parse, ELEMENT_NODE, TEXT_NODE, type Node } from 'ultrahtml';

export type Role = 'latin' | 'latin-italic' | 'body' | 'heavy';

/** Text in these elements is not drawn with the site's text fonts (or not drawn at all). */
const SKIP = new Set(['head', 'script', 'style', 'template', 'noscript', 'code', 'pre', 'kbd', 'samp', 'math', 'svg', 'textarea']);
/** Text in these elements uses the semibold fonts. */
export const HEAVY_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'b', 'th', 'dt']);
export const HEAVY_CLASS = 'f-heavy';
/** Paragraphs whose first letter is a drop cap in the semibold font (::first-letter in CSS). */
export const INITIAL_CLASS = 'has-initial';
const ITALIC_TAGS = new Set(['em', 'i', 'cite']);

/**
 * Characters drawn by the Latin font. Quotes, the ellipsis and dashes used in Chinese text are
 * left out, so they come from the Chinese fonts at full width.
 */
export const isLatin = (cp: number) =>
  (cp >= 0x20 && cp <= 0x24f && cp !== 0xb7) ||
  (cp >= 0x2000 && cp <= 0x206f && ![0x2014, 0x2015, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026].includes(cp)) ||
  cp === 0x20ac || cp === 0x2122;

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s: string) =>
  s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e: string) =>
    e[0] === '#' ? String.fromCodePoint(parseInt(e.slice(e[1] === 'x' || e[1] === 'X' ? 2 : 1), e[1] === 'x' || e[1] === 'X' ? 16 : 10)) : (NAMED[e] ?? m));

export type PageText = Record<Role, Set<string>>;

/** Text that page scripts write (button labels), so it is in the fonts too. */
const SCRIPT_TEXT = '复制已复制展开全部行找到篇没有相关文章。搜索索引加载成功，请稍后再试0123456789';

const textOf = (node: Node): string =>
  node.type === TEXT_NODE ? node.value : (node.children ?? []).map(textOf).join('');

export function collectPageText(html: string): PageText {
  const out: PageText = { latin: new Set(), 'latin-italic': new Set(), body: new Set(), heavy: new Set() };
  const add = (text: string, heavy: boolean, italic: boolean) => {
    for (const ch of text) {
      const cp = ch.codePointAt(0)!;
      if (/\s/.test(ch)) continue;
      if (isLatin(cp)) out[italic ? 'latin-italic' : 'latin'].add(ch);
      else out[heavy ? 'heavy' : 'body'].add(ch);
    }
  };
  const walk = (node: Node, heavy: boolean, italic: boolean) => {
    if (node.type === TEXT_NODE) return add(decode(node.value), heavy, italic);
    if (node.type === ELEMENT_NODE) {
      if (SKIP.has(node.name)) return;
      const cls = String(node.attributes?.class ?? '').split(/\s+/);
      heavy ||= HEAVY_TAGS.has(node.name) || cls.includes(HEAVY_CLASS);
      italic ||= ITALIC_TAGS.has(node.name);
      // Text that is drawn but is not in a text node: placeholders and the values of buttons.
      for (const attr of ['placeholder', 'value']) {
        const v = node.attributes?.[attr];
        if (typeof v === 'string') add(decode(v), heavy, italic);
      }
      // ::first-letter takes leading punctuation with the letter.
      if (cls.includes(INITIAL_CLASS)) {
        const m = decode(textOf(node)).trimStart().match(/^[\p{P}\s]*./u);
        if (m) add(m[0], true, italic);
      }
    }
    for (const c of node.children ?? []) walk(c, heavy, italic);
  };
  walk(parse(html), false, false);
  add(SCRIPT_TEXT, false, false);
  // Characters that CSS draws with `content: "…"`, in any role.
  for (const m of html.matchAll(/content:\s*"((?:[^"\\]|\\.)*)"/g)) {
    const text = m[1].replace(/\\([\da-f]{1,6})\s?/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)));
    add(text, false, false);
    add(text, true, false);
  }
  return out;
}
