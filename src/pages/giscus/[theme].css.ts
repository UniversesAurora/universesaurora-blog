// The comments' look: giscus's borderless themes (src/lib/giscus/, MIT, from giscus.app/themes)
// with this site's paper, ink and accent laid over them. giscus loads the file from this site,
// so _headers lets giscus.app read it. Keep the colours in step with base.css.
import type { APIRoute } from 'astro';
import light from '../../lib/giscus/noborder_light.css?raw';
import dark from '../../lib/giscus/noborder_dark.css?raw';

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');

const COLOURS = {
  light: { paper: '#f4eee2', deep: '#ebe3d3', ink: '#2a2330', soft: '#5d5363', accent: '#7a3b6c', rule: '#dbd0c4', glow: '#eadcec' },
  dark: { paper: '#1c1a1d', deep: '#232026', ink: '#e6dfe6', soft: '#aa9fab', accent: '#d39bc5', rule: '#3c3640', glow: '#47324a' },
};

function overrides(c: (typeof COLOURS)['light']) {
  return `
main {
  --primary-default: ${rgb(c.accent)};
  --bg-default: ${rgb(c.deep)};
  --color-canvas-default: ${c.paper};
  --color-canvas-overlay: ${c.paper};
  --color-canvas-subtle: ${c.deep};
  --color-canvas-inset: ${c.deep};
  --color-fg-default: ${c.ink};
  --color-fg-muted: ${c.soft};
  --color-fg-subtle: color-mix(in oklab, ${c.soft} 70%, transparent);
  --color-border-default: ${c.rule};
  --color-border-muted: ${c.rule};
  --color-neutral-muted: color-mix(in oklab, ${c.rule} 60%, transparent);
  --color-btn-text: ${c.ink};
  --color-btn-primary-text: ${c.paper};
  --color-segmented-control-bg: ${c.deep};
  --color-segmented-control-button-bg: ${c.paper};
  --color-action-list-item-default-hover-bg: ${c.glow};
  --color-scale-gray-1: ${c.deep};
  --color-scale-blue-1: ${c.glow};
  --color-social-reaction-bg-hover: ${c.deep};
  --color-social-reaction-bg-reacted-hover: ${c.glow};
  font-family: 'Source Serif 4', 'Songti SC', 'Noto Serif CJK SC', 'Source Han Serif SC', serif;
  color-scheme: ${c === COLOURS.dark ? 'dark' : 'light'};
}
main .gsc-comment-box-textarea, main .gsc-comment-box-preview, main .markdown { font-family: inherit; }
main .markdown { line-height: 1.8; }
main .markdown a { color: ${c.accent}; text-decoration: underline; text-underline-offset: .25em; }
main .gsc-comment-box, main .gsc-comment > div { border-radius: 4px; }
`;
}

export const getStaticPaths = () => [{ params: { theme: 'light' } }, { params: { theme: 'dark' } }];

export const GET: APIRoute = ({ params }) => {
  const body = params.theme === 'dark' ? dark + overrides(COLOURS.dark) : light + overrides(COLOURS.light);
  return new Response(body, { headers: { 'Content-Type': 'text/css; charset=utf-8' } });
};
