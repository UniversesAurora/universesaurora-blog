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
  /** Which text the face draws (see collect.ts). */
  role: 'latin' | 'latin-italic' | 'body' | 'heavy';
}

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
];
