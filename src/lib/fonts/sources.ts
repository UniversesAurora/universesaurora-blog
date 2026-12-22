// The fonts the site uses, pinned to exact files. They are downloaded when the site is built
// (they are too large for the repository) and checked against these hashes.
export interface FontSource {
  id: string;
  /** Name used in CSS `font-family`. */
  family: string;
  url: string;
  /** For a zip archive: the file inside it. */
  entry?: string;
  sha256: string;
  style?: 'normal' | 'italic';
  /** CSS `font-weight` of the face, e.g. '400' or '400 600'. */
  weight: string;
  /** Variable axes to keep: a number pins the axis, a range keeps part of it. */
  axes?: Record<string, number | { min: number; max: number; default?: number }>;
  /** OpenType features to keep; all are kept when unset. */
  features?: string[];
  /** The characters the face is limited to (CSS unicode-range), where not the usual for its role. */
  unicodeRange?: string;
  /** Extra @font-face descriptors, e.g. size-adjust. */
  descriptors?: string;
  /** Which text the face draws (see collect.ts). */
  role: Role;
}

/**
 * latin, latin-italic, body, heavy: text (Source Serif 4, Zhuque Fangsong, Source Han Serif 600).
 * mono, mono-italic, mono-cjk: code (Roboto Mono and its italic for comments, LXGW WenKai Mono).
 * math, math-cjk: formulas (STIX Two Math, and Source Han Serif at 400 for Chinese in them).
 * console: the 404 page's kernel log and its 404, in a text console's bitmap font (GNU Unifont).
 * brackets: the Chinese round brackets （） in the text, from Source Han Serif, round like those in
 *   the headings, instead of Zhuque Fangsong's short, flat ones.
 */
export const ROLES = ['latin', 'latin-italic', 'body', 'heavy', 'mono', 'mono-italic', 'mono-cjk', 'math', 'math-cjk', 'console', 'brackets'] as const;
export type Role = (typeof ROLES)[number];
/** Faces that draw Latin letters, so they also carry the word space; all but the maths font are
 * limited to Latin text (LATIN_RANGE in integration.ts). */
export const LATIN_ROLES = new Set<Role>(['latin', 'latin-italic', 'mono', 'mono-italic', 'math']);

/**
 * Code mixes the two monospaced fonts: Roboto Mono's letters are 0.6em wide and LXGW WenKai
 * Mono's Chinese 1em. Scaled to 0.55em and 1.1em, one Chinese character takes exactly two
 * columns, so text aligned with spaces (tables printed by tools) stays aligned. The italic's letters
 * are a little narrower (1202/2048em), so it is scaled to the same 0.55em.
 */
const MONO_ADJUST = { latin: 'size-adjust:91.667%', italic: 'size-adjust:93.71%', cjk: 'size-adjust:110%' };

/**
 * OpenType features kept in the Latin fonts: kerning, ligatures, accents, and old-style and
 * tabular numbers. The optical-size axis is pinned to text size (20); keeping the whole axis
 * would triple the file (about 64 KB instead of 21 KB).
 */
const LATIN_FEATURES = ['kern', 'liga', 'ccmp', 'locl', 'mark', 'mkmk', 'onum', 'lnum', 'pnum', 'tnum'];

const GOOGLE_FONTS = 'https://raw.githubusercontent.com/google/fonts/1179807583d55291a13604e30b6affd988d08bb4/ofl';

export const FONTS: FontSource[] = [
  {
    id: 'source-serif',
    family: 'Source Serif 4',
    url: `${GOOGLE_FONTS}/sourceserif4/SourceSerif4%5Bopsz%2Cwght%5D.ttf`,
    sha256: '97b2d4da6e3cb494b5a1e66ae176914d852ccabef49e0c02c0df25f3e39aca0b',
    weight: '400 600',
    axes: { wght: { min: 400, max: 600, default: 400 }, opsz: 20 },
    features: LATIN_FEATURES,
    role: 'latin',
  },
  {
    id: 'source-serif-italic',
    family: 'Source Serif 4',
    url: `${GOOGLE_FONTS}/sourceserif4/SourceSerif4-Italic%5Bopsz%2Cwght%5D.ttf`,
    sha256: '15fbc7e4679489a501998c3669272637a6646388ef7e4bd77eebb5bf967a1f42',
    style: 'italic',
    weight: '400 600',
    axes: { wght: { min: 400, max: 600, default: 400 }, opsz: 20 },
    features: LATIN_FEATURES,
    role: 'latin-italic',
  },
  {
    id: 'zhuque-fangsong',
    family: 'Zhuque Fangsong',
    url: 'https://github.com/TrionesType/zhuque/releases/download/v0.212/ZhuqueFangsong-v0.212.zip',
    entry: 'ZhuqueFangsong-Regular.ttf',
    sha256: '558c62730844fe54ba220146ed62f859d4e2880188d92d985f8921c6e3743bc4',
    weight: '400',
    role: 'body',
  },
  {
    id: 'source-han-serif',
    family: 'Source Han Serif',
    url: `${GOOGLE_FONTS}/notoserifsc/NotoSerifSC%5Bwght%5D.ttf`,
    sha256: '050080d9255a86808f2945bffac582b31ef32bc36411ce29563b4961670c66f9',
    weight: '600',
    axes: { wght: 600 },
    role: 'heavy',
  },
  {
    id: 'roboto-mono',
    family: 'Roboto Mono',
    url: `${GOOGLE_FONTS}/robotomono/RobotoMono%5Bwght%5D.ttf`,
    sha256: '66a80e79d17e4c7cabd162e2916578a4cc08fd19eef6e2a643305eae9c567b2b',
    weight: '400',
    axes: { wght: 400 },
    features: ['ccmp', 'locl', 'mark', 'mkmk'],
    descriptors: MONO_ADJUST.latin,
    role: 'mono',
  },
  {
    id: 'roboto-mono-italic',
    family: 'Roboto Mono',
    url: `${GOOGLE_FONTS}/robotomono/RobotoMono-Italic%5Bwght%5D.ttf`,
    sha256: '49ac343bb7b070071e53f0a8a501d68d140ed98ebd0a43b6b8fb96cf22f09ff7',
    style: 'italic',
    weight: '400',
    axes: { wght: 400 },
    features: ['ccmp', 'locl', 'mark', 'mkmk'],
    descriptors: MONO_ADJUST.italic,
    role: 'mono-italic',
  },
  {
    id: 'lxgw-wenkai-mono',
    family: 'LXGW WenKai Mono',
    url: 'https://github.com/lxgw/LxgwWenKai/releases/download/v1.530/LXGWWenKaiMono-Regular.ttf',
    sha256: '895ce1d2fa00d5ca3bec0329d38e3190454f4b5fa7b4733f491c419faf9753a1',
    weight: '400',
    descriptors: MONO_ADJUST.cjk,
    role: 'mono-cjk',
  },
  {
    // The STI Pub companies' (AMS, AIP, ACS, IEEE, Elsevier, Wiley) font for maths, with an
    // OpenType MATH table: the browser builds fractions, roots and large brackets from it.
    id: 'stix-two-math',
    family: 'STIX Two Math',
    url: `${GOOGLE_FONTS}/stixtwomath/STIXTwoMath-Regular.ttf`,
    sha256: '562551b15b836e6e01d1b7350909baf3c8c8d83260c1190fbf4544333e6936de',
    weight: '400',
    role: 'math',
  },
  {
    id: 'source-han-serif-text',
    family: 'Source Han Serif Text',
    url: `${GOOGLE_FONTS}/notoserifsc/NotoSerifSC%5Bwght%5D.ttf`,
    sha256: '050080d9255a86808f2945bffac582b31ef32bc36411ce29563b4961670c66f9',
    weight: '400',
    axes: { wght: 400 },
    role: 'math-cjk',
  },
  {
    // The round brackets of the text (base.css, --font-text), and nothing else: Zhuque Fangsong's
    // are short and flattened; Source Han Serif's are full height and round, with a Song face's
    // swelling stroke, as in the headings (set in its semibold). Cut at weight 300, whose stroke
    // matches the Fangsong beside it (400 is darker), and declared as the text's 400.
    id: 'source-han-serif-brackets',
    family: 'Source Han Serif Brackets',
    url: `${GOOGLE_FONTS}/notoserifsc/NotoSerifSC%5Bwght%5D.ttf`,
    sha256: '050080d9255a86808f2945bffac582b31ef32bc36411ce29563b4961670c66f9',
    weight: '400',
    axes: { wght: 300 },
    unicodeRange: 'U+FF08-FF09',
    role: 'brackets',
  },
  {
    // GNU Unifont, the bitmap font of GRUB and of Chinese on a Linux text console: 8 by 16 pixels
    // to a letter, drawn as squares (64 units to the em, 4 to a pixel), so it is crisp at 16px and
    // whole multiples of it. Only the 404 page uses it, for Latin text: Chinese in a mistyped
    // address falls through to the code fonts (base.css, --font-console).
    id: 'unifont',
    family: 'Unifont',
    // From kernel.org's mirror of GNU: Unifont's own site answers GitHub's build servers with a web
    // page, and ftp.gnu.org often does not answer.
    url: 'https://mirrors.kernel.org/gnu/unifont/unifont-18.0.02/unifont-18.0.02.otf',
    sha256: '0ff8da810d395c4211187c4a2dcb5e0daf93a97e175ffc68f1a96d99d622a8e7',
    weight: '400',
    role: 'console',
  },
];
