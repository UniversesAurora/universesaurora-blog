// The site's colours ("紫墨", see DESIGN.md), in one place: the page styles (as CSS variables,
// written into every page by src/layouts/Base.astro), the share cards (src/lib/og.ts), the
// comments' theme (src/pages/giscus/[theme].css.ts) and the browser's toolbar colour all use them.
export interface Palette {
  /** Warm paper, and a deeper tint of it for panels. */
  paper: string;
  paperDeep: string;
  /** Ink with a little violet in it, and a softer ink for secondary text. */
  ink: string;
  soft: string;
  /** The plum accent. */
  accent: string;
  /** Fine rules. */
  rule: string;
  /** Behind code. */
  codeBg: string;
  /** Highlights: selected text, the section jumped to, pointed-at buttons. */
  glow: string;
  /** Callouts: tips, warnings and dangers keep their usual meanings in muted inks. */
  tip: string;
  warn: string;
  danger: string;
}

export const LIGHT: Palette = {
  paper: '#f4eee2', paperDeep: '#ebe3d3', ink: '#2a2330', soft: '#5d5363', accent: '#7a3b6c',
  rule: '#dbd0c4', codeBg: '#ece4d7', glow: '#eadcec', tip: '#3d6b45', warn: '#875811', danger: '#a3302f',
};

export const DARK: Palette = {
  paper: '#1c1a1d', paperDeep: '#232026', ink: '#e6dfe6', soft: '#aa9fab', accent: '#d39bc5',
  rule: '#3c3640', codeBg: '#262328', glow: '#47324a', tip: '#93c49d', warn: '#e2b76a', danger: '#f08f86',
};

/** paperDeep → --paper-deep */
const cssName = (key: string) => `--${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

/**
 * The colours as CSS variables, each holding its light and its dark value; the page's
 * color-scheme (the reader's system, or the folded corner) picks one. --underside is the other
 * theme's paper, seen under the folded corner.
 */
export const COLOUR_CSS = `:root{${(Object.keys(LIGHT) as (keyof Palette)[])
  .map((k) => `${cssName(k)}:light-dark(${LIGHT[k]},${DARK[k]})`)
  .join(';')};--underside:light-dark(${DARK.paper},${LIGHT.paper})}`;
