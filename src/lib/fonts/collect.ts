// Works out which characters each built page draws with each font role, so the fonts can be
// cut down to exactly those characters. Keep the selectors here in step with the CSS that
// assigns the fonts (src/styles/base.css: --font-heavy, code and math).
import { parse, ELEMENT_NODE, TEXT_NODE, type Node } from 'ultrahtml';
import { ROLES, LATIN_ROLES, type Role } from './sources.ts';

export type { Role };

/** Text in these elements is not drawn (or not with the site's fonts). */
const SKIP = new Set(['head', 'script', 'style', 'template', 'noscript', 'svg', 'textarea', 'annotation', 'annotation-xml']);
/**
 * Line breaks and tabs are not drawn. Every other space is: the ideographic space (U+3000) by the
 * Chinese fonts, the no-break space by the Latin ones.
 */
const CONTROL_SPACE = /[\t\n\r\f\v]/;
/** Text in these elements is drawn with the monospaced fonts. */
const MONO_TAGS = new Set(['code', 'pre', 'kbd', 'samp']);
/** Chinese characters and punctuation: in code and formulas, these come from the Chinese fonts. */
const isCjk = (ch: string) => /[\p{Script=Han}\u3000-\u303f\uff00-\uffef\u2e80-\u2fdf]/u.test(ch);

/**
 * MathML draws a single-letter variable (<mi>x</mi>) in italic by switching to the letter's
 * code point among the Mathematical Alphanumeric Symbols (x → 𝑥), so the maths font needs those.
 */
function mathItalic(ch: string): string | undefined {
  const cp = ch.codePointAt(0)!;
  if (ch === 'h') return '\u210e';
  if (cp >= 0x41 && cp <= 0x5a) return String.fromCodePoint(0x1d434 + cp - 0x41);
  if (cp >= 0x61 && cp <= 0x7a) return String.fromCodePoint(0x1d44e + cp - 0x61);
  if (cp >= 0x391 && cp <= 0x3a9) return String.fromCodePoint(0x1d6e2 + cp - 0x391);
  if (cp >= 0x3b1 && cp <= 0x3c9) return String.fromCodePoint(0x1d6fc + cp - 0x3b1);
  if (cp === 0x131) return '\u{1d6a4}';
  if (cp === 0x237) return '\u{1d6a5}';
}
/** Text in these elements uses the semibold fonts. */
export const HEAVY_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'b', 'th', 'dt']);
export const HEAVY_CLASS = 'f-heavy';
/** Elements set in italic by CSS rather than by <em> carry this class. */
export const ITALIC_CLASS = 'f-italic';
/** Elements set in the code font by CSS rather than by <code> carry this class. */
export const MONO_CLASS = 'f-mono';
/** Elements set in the console's bitmap font (the 404 page). The font always holds every printable
 *  ASCII character: the 404 page's script writes the mistyped address into it. */
export const CONSOLE_CLASS = 'f-console';
const PRINTABLE_ASCII = String.fromCharCode(...Array.from({ length: 95 }, (_, i) => i + 32));
/** Paragraphs whose first letter is a drop cap in the semibold font (::first-letter in CSS). */
export const INITIAL_CLASS = 'has-initial';
/** …when that letter is Chinese, so it is set with the Chinese font first (base.css). */
export const INITIAL_CJK_CLASS = 'initial-cjk';
/** Whether the drop cap (the first letter, after any leading punctuation) is a Chinese character. */
export const startsCjk = (text: string) => /^[\p{P}\s]*\p{Script=Han}/u.test(text);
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

// ultrahtml ends a tag at the first ">", even inside a quoted attribute value (alt="A -> B"): the
// rest of the tag, with its class, would be read as text, and the letters set by that class missed.
// So "<" and ">" in quoted values are written as entities before the page is parsed (decode turns
// them back). Comments, scripts and styles are passed over as they are.
const escapeAttributes = (html: string) => {
  let out = '', i = 0;
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt < 0) { out += html.slice(i); break; }
    out += html.slice(i, lt);
    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt + 4), stop = end < 0 ? html.length : end + 3;
      out += html.slice(lt, stop); i = stop; continue;
    }
    const name = /^<([a-zA-Z][\w:-]*)/.exec(html.slice(lt, lt + 64));
    if (!name) { out += '<'; i = lt + 1; continue; }
    let j = lt + name[0].length;
    out += name[0];
    while (j < html.length && html[j] !== '>') {
      const c = html[j];
      if (c === '"' || c === "'") {
        const close = html.indexOf(c, j + 1), stop = close < 0 ? html.length : close;
        out += c + html.slice(j + 1, stop).replaceAll('<', '&lt;').replaceAll('>', '&gt;') + (close < 0 ? '' : c);
        j = stop + 1;
      } else { out += c; j++; }
    }
    i = j;
    const tag = name[1].toLowerCase();
    if ((tag === 'script' || tag === 'style') && j < html.length) {
      const end = html.toLowerCase().indexOf('</' + tag, j), stop = end < 0 ? html.length : end;
      out += html.slice(j, stop); i = stop;
    }
  }
  return out;
};

export type PageText = Record<Role, Set<string>>;

/** Text that page scripts write (button labels), so it is in the fonts too. */
const SCRIPT_TEXT = '展开全部行找到篇没有相关文章。搜索索引加载成功，请稍后再试0123456789./图片无法载入已复制…来源再显示↓收起还剩约分钟读完了%';

const textOf = (node: Node): string =>
  node.type === TEXT_NODE ? node.value : (node.children ?? []).map(textOf).join('');

export function collectPageText(html: string): PageText {
  const out = Object.fromEntries(ROLES.map((r) => [r, new Set<string>()])) as PageText;
  const add = (text: string, heavy: boolean, italic: boolean) => {
    for (const ch of text) {
      const cp = ch.codePointAt(0)!;
      if (CONTROL_SPACE.test(ch)) continue;
      if (isLatin(cp)) out[italic ? 'latin-italic' : 'latin'].add(ch);
      else out[heavy ? 'heavy' : 'body'].add(ch);
      // The text's round brackets come from their own face (sources.ts, brackets); the body font
      // keeps them too, for the moment before it arrives.
      if (!heavy && (ch === '（' || ch === '）')) out.brackets.add(ch);
    }
  };
  // Code: Roboto Mono draws Latin text, LXGW WenKai Mono Chinese; other symbols (box drawing)
  // are left to the system's monospaced font, whose widths suit them better.
  // Comments are italic: Shiki marks them with --shiki-light-font-style:italic. Chinese stays upright.
  const addMono = (text: string, italic: boolean) => {
    for (const ch of text) {
      if (CONTROL_SPACE.test(ch)) continue;
      if (isLatin(ch.codePointAt(0)!)) out[italic ? 'mono-italic' : 'mono'].add(ch);
      else if (isCjk(ch)) out['mono-cjk'].add(ch);
    }
  };
  const addMath = (text: string, variable: boolean) => {
    for (const ch of text) {
      if (CONTROL_SPACE.test(ch)) continue;
      if (isCjk(ch)) { out['math-cjk'].add(ch); continue; }
      out.math.add(ch);
      const it = variable && mathItalic(ch);
      if (it) out.math.add(it);
    }
  };
  // The console font draws Latin text; anything else falls through to the code fonts.
  const addConsole = (text: string) => {
    for (const ch of text) {
      if (CONTROL_SPACE.test(ch)) continue;
      if (isLatin(ch.codePointAt(0)!)) out.console.add(ch);
      else if (isCjk(ch)) out['mono-cjk'].add(ch);
    }
  };
  const walk = (node: Node, heavy: boolean, italic: boolean, mode: 'text' | 'mono' | 'math' | 'console' = 'text') => {
    if (node.type === TEXT_NODE) {
      const text = decode(node.value);
      if (mode === 'console') return addConsole(text);
      if (mode === 'mono') return addMono(text, italic);
      if (mode === 'math') return addMath(text, false);
      return add(text, heavy, italic);
    }
    if (node.type === ELEMENT_NODE) {
      if (SKIP.has(node.name)) return;
      if (mode !== 'console' && /(^|\s)f-console(\s|$)/.test(String(node.attributes?.class ?? ''))) { mode = 'console'; addConsole(PRINTABLE_ASCII); }
      if (mode === 'text' && (MONO_TAGS.has(node.name) || /(^|\s)f-mono(\s|$)/.test(String(node.attributes?.class ?? '')))) { mode = 'mono'; italic = false; }
      if (mode === 'mono' && /font-style:\s*italic/.test(node.attributes?.style ?? '')) italic = true;
      if (node.name === 'math') mode = 'math';
      // The radical sign is drawn by the browser from the font, not written in the page.
      if (node.name === 'msqrt' || node.name === 'mroot') out.math.add('\u221a');
      if (mode === 'math' && node.name === 'mi' && !node.attributes?.mathvariant) {
        const text = decode(textOf(node)).trim();
        if ([...text].length === 1) addMath(text, true);
      }
      const cls = String(node.attributes?.class ?? '').split(/\s+/);
      heavy ||= HEAVY_TAGS.has(node.name) || cls.includes(HEAVY_CLASS);
      italic ||= ITALIC_TAGS.has(node.name) || cls.includes(ITALIC_CLASS);
      // Text that is drawn but is not in a text node: placeholders, the values of buttons, and what
      // the photo viewer shows under a picture: its alt text, someone else's picture's credit, and
      // the camera (semibold), lens, exposure and date (code font; the date as a film camera's
      // stamp, '08 12 28) from its EXIF.
      for (const attr of ['placeholder', 'value', ...(node.name === 'img' ? ['alt', 'data-lens', 'data-credit'] : [])]) {
        const v = node.attributes?.[attr];
        if (typeof v === 'string') add(decode(v), heavy, italic);
      }
      // Code line numbers, drawn from the line's data-line by CSS.
      if (typeof node.attributes?.['data-line'] === 'string') addMono(node.attributes['data-line'], false);
      if (node.name === 'img') {
        const a = node.attributes ?? {};
        if (typeof a['data-camera'] === 'string') add(decode(a['data-camera']), true, false);
        if (typeof a['data-exposure'] === 'string') addMono(decode(a['data-exposure']), false);
        if (typeof a['data-taken'] === 'string') addMono(decode(a['data-taken']) + "'", false);
      }
      // ::first-letter takes leading punctuation with the letter.
      if (cls.includes(INITIAL_CLASS)) {
        const m = decode(textOf(node)).trimStart().match(/^[\p{P}\s]*./u);
        if (m) add(m[0], true, italic);
      }
    }
    for (const c of node.children ?? []) walk(c, heavy, italic, mode);
  };
  walk(parse(escapeAttributes(html)), false, false);
  add(SCRIPT_TEXT, false, false);
  // The word space, in every face that draws Latin text. Without it the browser takes the space
  // from whichever system font comes next, which on some systems is a Chinese font with a space
  // twice as wide.
  for (const r of LATIN_ROLES) {
    out[r].add(' ');
    out[r].add('\u00a0');
  }
  // Characters that CSS draws with `content: "…"`, in any role.
  for (const m of html.matchAll(/content:\s*"((?:[^"\\]|\\.)*)"/g)) {
    const text = m[1].replace(/\\([\da-f]{1,6})\s?/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)));
    add(text, false, false);
    add(text, true, false);
  }
  return out;
}
