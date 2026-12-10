// The comments' look: giscus's borderless themes (src/lib/giscus/, MIT, from giscus.app/themes)
// with this site's paper, ink and accent laid over them. giscus loads the file from this site,
// so _headers lets giscus.app read it. The colours are the site's own (src/lib/palette.ts).
import type { APIRoute } from 'astro';
import light from '../../lib/giscus/noborder_light.css?raw';
import dark from '../../lib/giscus/noborder_dark.css?raw';
import { LIGHT, DARK, type Palette } from '../../lib/palette.ts';

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');

function overrides(c: Palette) {
  return `
main {
  --primary-default: ${rgb(c.accent)};
  --bg-default: ${rgb(c.paperDeep)};
  --color-canvas-default: ${c.paper};
  --color-canvas-overlay: ${c.paper};
  --color-canvas-subtle: ${c.paperDeep};
  --color-canvas-inset: ${c.paperDeep};
  --color-fg-default: ${c.ink};
  --color-fg-muted: ${c.soft};
  --color-fg-subtle: color-mix(in oklab, ${c.soft} 70%, transparent);
  --color-border-default: ${c.rule};
  --color-border-muted: ${c.rule};
  --color-neutral-muted: color-mix(in oklab, ${c.rule} 60%, transparent);
  --color-btn-text: ${c.ink};
  --color-btn-primary-text: ${c.paper};
  --color-segmented-control-bg: ${c.paperDeep};
  --color-segmented-control-button-bg: ${c.paper};
  --color-action-list-item-default-hover-bg: ${c.glow};
  --color-scale-gray-1: ${c.paperDeep};
  --color-scale-blue-1: ${c.glow};
  --color-social-reaction-bg-hover: ${c.paperDeep};
  --color-social-reaction-bg-reacted-hover: ${c.glow};
  font-family: 'Source Serif 4', 'Songti SC', 'Noto Serif CJK SC', 'Source Han Serif SC', serif;
  color-scheme: ${c === DARK ? 'dark' : 'light'};
}
main .gsc-comment-box-textarea, main .gsc-comment-box-preview, main .markdown { font-family: inherit; }
main .markdown { line-height: 1.8; }
main .markdown a { color: ${c.accent}; text-decoration: underline; text-underline-offset: .25em; }
main .gsc-comment-box, main .gsc-comment > div { border-radius: 4px; }
`;
}

export const getStaticPaths = () => [{ params: { theme: 'light' } }, { params: { theme: 'dark' } }];

export const GET: APIRoute = ({ params }) => {
  const body = params.theme === 'dark' ? dark + overrides(DARK) : light + overrides(LIGHT);
  return new Response(body, { headers: { 'Content-Type': 'text/css; charset=utf-8' } });
};
