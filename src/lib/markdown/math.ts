// Math written as $…$ or $$…$$ is turned into MathML while the site is built, so pages need no
// math script: browsers draw MathML themselves. Temml converts LaTeX to MathML.
import { defineHastPlugin } from 'satteri';
import temml from 'temml';

const classes = (n: any): string[] => [n.properties?.className ?? []].flat().map(String);
const render = (tex: string, displayMode: boolean) =>
  temml.renderToString(tex, { displayMode, annotate: true, throwOnError: false, trust: false });

export const math = defineHastPlugin({
  name: 'math',
  element: [
    {
      filter: ['pre'],
      visit(node: any, ctx) {
        const code = node.children?.find((c: any) => c.type === 'element' && c.tagName === 'code');
        if (!code || !classes(code).includes('math-display')) return;
        // In a box that scrolls when the formula is wider than the column (base.css).
        ctx.replaceNode(node, { type: 'raw', value: `<div class="math-display">${render(ctx.textContent(code), true)}</div>` } as any);
      },
    },
    {
      filter: ['code'],
      visit(node: any, ctx) {
        if (!classes(node).includes('math-inline')) return;
        ctx.replaceNode(node, { type: 'raw', value: render(ctx.textContent(node), false) } as any);
      },
    },
  ],
});
