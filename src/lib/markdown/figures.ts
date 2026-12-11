// A paragraph that holds nothing but an image becomes a numbered figure whose caption is the
// image's alt text: "图 1　Bonjour 服务".
import { defineHastPlugin } from 'satteri';

export const figures = defineHastPlugin({
  name: 'figures',
  before(_root, ctx) {
    ctx.data.figureCount = 0;
  },
  element: {
    filter: ['p'],
    visit(node: any, ctx) {
      // A row of a gallery (callouts.ts) stays a row, even with one image in it.
      if (([] as unknown[]).concat(node.properties?.className ?? []).includes('gallery-row')) return;
      const kids = (node.children ?? []).filter((c: any) => !(c.type === 'text' && !c.value.trim()));
      if (kids.length !== 1 || kids[0].type !== 'element' || kids[0].tagName !== 'img') return;
      const img = kids[0];
      const alt = String(img.properties?.alt ?? '').trim();
      const n = (ctx.data.figureCount = Number(ctx.data.figureCount) + 1);
      const caption = alt
        ? [{ type: 'element', tagName: 'figcaption', properties: {}, children: [
            { type: 'element', tagName: 'span', properties: { className: ['figure-number', 'f-heavy'] }, children: [{ type: 'text', value: `图 ${n}` }] },
            { type: 'text', value: alt },
          ] }]
        : [];
      ctx.replaceNode(node, { type: 'element', tagName: 'figure', properties: {}, children: [img, ...caption] } as any);
    },
  },
});
