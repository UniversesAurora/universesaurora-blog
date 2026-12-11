// Each table goes in a box that scrolls sideways, so a table wider than the column (many
// columns, long code in a cell) scrolls on its own instead of making the whole page wider.
// The box can take keyboard focus, so it can be scrolled without a mouse.
//
// Before a table scrolls, the browser squeezes its columns, and Chinese can break between any
// two characters: a date would split at its hyphens and a short phrase stack a character or two
// per line. So short cells (a date, a version, a few words) are marked to stay on one line; only
// cells with real sentences in them wrap.
import { defineHastPlugin } from 'satteri';

const text = (n: any): string => (n.type === 'text' ? n.value : (n.children ?? []).map(text).join(''));
/** Rough width in Latin letters: a Chinese character is about two. */
const width = (s: string) => [...s].reduce((w, c) => w + (/[⺀-￯]/.test(c) ? 2 : 1), 0);
const SHORT = 16;

// The tree Sätteri hands over is frozen, so the table is copied with the marks added.
function markShortCells(node: any): any {
  if (node.type !== 'element') return node;
  if ((node.tagName === 'td' || node.tagName === 'th') && width(text(node).trim()) <= SHORT) {
    const cls = node.properties?.className ?? [];
    return { ...node, properties: { ...node.properties, className: [...(Array.isArray(cls) ? cls : [cls]), 'nowrap'] } };
  }
  return { ...node, children: (node.children ?? []).map(markShortCells) };
}

export const tables = defineHastPlugin({
  name: 'tables',
  element: {
    filter: ['table'],
    visit(node: any, ctx) {
      // The frame holds the shadows that show there is more table to one side; the box inside it scrolls.
      ctx.replaceNode(node, {
        type: 'element',
        tagName: 'div',
        properties: { className: ['table-frame'] },
        children: [{
          type: 'element',
          tagName: 'div',
          properties: { className: ['table-wrap'], tabIndex: 0, role: 'region', ariaLabel: '表格' },
          children: [markShortCells(node)],
        }],
      } as any);
    },
  },
});
