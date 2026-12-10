// Container directives (`:::note[Title]` … `:::`) become <aside> callouts. Sätteri parses the
// syntax but drops directives it has no handler for, so this plugin is what makes them appear.
import { defineMdastPlugin } from 'satteri';

const KINDS = new Set(['note', 'tip', 'warning', 'danger']);
const escape = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const text = (n: any): string => (typeof n.value === 'string' ? n.value : (n.children ?? []).map(text).join(''));

export const callouts = defineMdastPlugin({
  name: 'callouts',
  containerDirective(node, ctx) {
    const kind = KINDS.has(node.name) ? node.name : 'note';
    const [first, ...rest] = node.children as any[];
    const hasLabel = first?.type === 'paragraph' && first.data?.directiveLabel;
    const title = hasLabel ? `<p class="callout-title f-heavy">${escape(text(first))}</p>` : '';
    ctx.replaceNode(node, [
      { type: 'html', value: `<aside class="callout callout-${kind}">${title}<div class="callout-body">` },
      ...(hasLabel ? rest : node.children),
      { type: 'html', value: '</div></aside>' },
    ] as any);
  },
});
