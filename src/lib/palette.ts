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
  /** The seasons a post was written in (src/lib/season.ts): new leaves, a warm dusk, ripe grain, a cold sky. */
  spring: string;
  summer: string;
  autumn: string;
  winter: string;
}

export const LIGHT: Palette = {
  paper: '#f4eee2', paperDeep: '#ebe3d3', ink: '#2a2330', soft: '#5d5363', accent: '#7a3b6c',
  rule: '#dbd0c4', codeBg: '#ece4d7', glow: '#eadcec', tip: '#3d6b45', warn: '#875811', danger: '#a3302f',
  spring: '#4b6f3f', summer: '#a8472f', autumn: '#855b14', winter: '#4a6987',
};

export const DARK: Palette = {
  paper: '#1c1a1d', paperDeep: '#232026', ink: '#e6dfe6', soft: '#aa9fab', accent: '#d39bc5',
  rule: '#3c3640', codeBg: '#262328', glow: '#47324a', tip: '#93c49d', warn: '#e2b76a', danger: '#f08f86',
  spring: '#9cc48b', summer: '#ef9b80', autumn: '#dcb06a', winter: '#9cb8d6',
};

/** paperDeep → --paper-deep */
const cssName = (key: string) => `--${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

const vars = (p: Palette, underside: Palette) =>
  (Object.keys(p) as (keyof Palette)[]).map((k) => `${cssName(k)}:${p[k]}`).join(';') + `;--underside:${underside.paper}`;

/**
 * Selectors for the dark theme: the reader's system asks for it and the folded corner has not
 * overridden it, or the corner chose it. Rules elsewhere that depend on the theme (code colours
 * in base.css) use the same two conditions.
 */
const DARK_ROOT = ":root[data-theme='dark']";
const SYSTEM_DARK_ROOT = ":root:not([data-theme='light'])";

/**
 * The colours as CSS variables: the light ones by default, the dark ones under either condition.
 * --underside is the other theme's paper, seen under the folded corner. (Written with plain
 * variables rather than CSS light-dark(), which Safari has only since 17.5.)
 */
/**
 * The photo viewer is a dark light box in either theme: a deeper version of the dark paper, the
 * dark theme's inks and accent, and the orange of a film camera's date stamp.
 */
export const VIEWER = { bg: '#121012', ink: DARK.ink, soft: DARK.soft, accent: DARK.accent, stamp: '#ff9a4d', stampGlow: '#ff7a28' };
const viewerVars = Object.entries(VIEWER).map(([k, v]) => `${cssName('viewer-' + k)}:${v}`).join(';');
/**
 * The 404 page's kernel log is a text console's screen in either theme: black, with the VGA
 * palette Linux draws it in (grey text, timestamps in green, an error in bright red, bright white
 * for the panic, yellow for the address).
 */
export const CONSOLE = { bg: '#000000', ink: '#aaaaaa', bright: '#ffffff', green: '#00aa00', red: '#ff5555', yellow: '#ffff55' };
const consoleVars = Object.entries(CONSOLE).map(([k, v]) => `${cssName('console-' + k)}:${v}`).join(';');

export const COLOUR_CSS =
  `:root{${vars(LIGHT, DARK)};${viewerVars};${consoleVars}}` +
  `${DARK_ROOT}{${vars(DARK, LIGHT)}}` +
  `@media (prefers-color-scheme:dark){${SYSTEM_DARK_ROOT}{${vars(DARK, LIGHT)}}}`;