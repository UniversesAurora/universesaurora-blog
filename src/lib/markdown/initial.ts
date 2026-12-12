// Marks the first paragraph of an article, whose first letter is set as a drop cap in the
// semibold font. The class also tells the font cutter (src/lib/fonts/collect.ts) to put that
// letter into the semibold font: CSS ::first-letter changes the font of text the cutter would
// otherwise count as body text.
import { defineHastPlugin } from 'satteri';
import { INITIAL_CLASS, INITIAL_CJK_CLASS, startsCjk } from '../fonts/collect.ts';

export const initial = defineHastPlugin({
  name: 'initial',
  before(_root, ctx) {
    ctx.data.initialDone = false;
  },
  element: {
    filter: ['p'],
    visit(node: any, ctx) {
      if (ctx.data.initialDone) return;
      ctx.data.initialDone = true;
      const first = (function text(n: any): string { return n.type === 'text' ? n.value : (n.children ?? []).map(text).join('') })(node);
      const className = [...(node.properties?.className ?? []), INITIAL_CLASS, ...(startsCjk(first) ? [INITIAL_CJK_CLASS] : [])];
      ctx.replaceNode(node, { ...node, properties: { ...node.properties, className } });
    },
  },
});
