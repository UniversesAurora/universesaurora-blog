// Callouts become <aside> boxes. Two ways to write one, both rendered the same:
//
//   > [!warning] Title           Obsidian's callouts (GitHub's alerts are the same without a title).
//   > Body.                      `[!note]-` starts folded, `[!note]+` foldable but open.
//
//   :::warning[Title]            Container directives. Sätteri parses the syntax but drops
//   Body.                        directives it has no handler for, so this plugin makes them appear.
//   :::
//
// Obsidian has many callout types; they map onto the four tones the site has.
//
// `> [!gallery] Caption` is not a callout: its lines of images become a photo gallery, one row
// per paragraph (a blank `>` line starts a new row), with the caption under it.
import { defineMdastPlugin } from 'satteri';
import { markLatin } from '../latin.ts';

const TONES: Record<string, string> = {};
for (const [tone, names] of Object.entries({
  note: 'note info abstract summary tldr todo quote cite example question help faq',
  tip: 'tip hint important success check done',
  warning: 'warning caution attention',
  danger: 'danger error failure fail missing bug',
})) for (const n of names.split(' ')) TONES[n] = tone;

/** What a folded callout with no title of its own says on its fold. */
const FOLD_LABEL: Record<string, string> = { note: '说明', tip: '提示', warning: '注意', danger: '警告' };

const text = (n: any): string => (typeof n.value === 'string' ? n.value : (n.children ?? []).map(text).join(''));

function open(tone: string, title: string, fold: '' | '+' | '-') {
  const label = title || (fold ? FOLD_LABEL[tone] : '');
  const head = label ? `<${fold ? 'summary' : 'p'} class="callout-title f-heavy">${markLatin(label)}</${fold ? 'summary' : 'p'}>` : '';
  return fold
    ? `<details class="callout callout-${tone}"${fold === '+' ? ' open' : ''}>${head}<div class="callout-body">`
    : `<aside class="callout callout-${tone}">${head}<div class="callout-body">`;
}

const MARK = /^\[!([A-Za-z-]+)\]([+-]?)[ \t]*/;

export const callouts = defineMdastPlugin({
  name: 'callouts',
  containerDirective(node, ctx) {
    const tone = TONES[node.name] ?? 'note';
    const [first, ...rest] = node.children as any[];
    const hasLabel = first?.type === 'paragraph' && first.data?.directiveLabel;
    ctx.replaceNode(node, [
      { type: 'html', value: open(tone, hasLabel ? text(first) : '', '') },
      ...(hasLabel ? rest : node.children),
      { type: 'html', value: '</div></aside>' },
    ] as any);
  },
  blockquote(node, ctx) {
    const [first, ...rest] = node.children as any[];
    const lead = first?.type === 'paragraph' ? first.children?.[0] : undefined;
    const m = lead?.type === 'text' ? MARK.exec(lead.value) : null;
    if (!m) return;
    const tone = TONES[m[1].toLowerCase()] ?? 'note';
    const fold = m[2] as '' | '+' | '-';
    // The title is the rest of the marker's line; the paragraph's later lines are the body.
    const inline = [{ ...lead, value: lead.value.slice(m[0].length) }, ...first.children.slice(1)];
    const titleParts: any[] = [];
    let body: any[] = [];
    for (let i = 0; i < inline.length; i++) {
      const n = inline[i];
      const nl = n.type === 'text' ? n.value.indexOf('\n') : -1;
      if (n.type === 'break' || nl >= 0) {
        if (nl >= 0) titleParts.push({ ...n, value: n.value.slice(0, nl) });
        const after = nl >= 0 ? n.value.slice(nl + 1) : '';
        body = [...(after ? [{ ...n, value: after }] : []), ...inline.slice(i + 1)];
        break;
      }
      titleParts.push(n);
    }
    const title = titleParts.map(text).join('').trim();
    if (m[1].toLowerCase() === 'gallery') {
      // `> [!gallery] Caption` and lines of images: a gallery, not a callout. Each paragraph is
      // a row; the rows are marked so the figure plugin leaves a lone image in one alone.
      const rows = [...(body.length ? [{ type: 'paragraph', children: body }] : []), ...rest]
        .filter((n: any) => n.type === 'paragraph')
        .map((n: any) => ({ type: 'paragraph', data: { hProperties: { className: ['gallery-row'] } }, children: n.children }));
      ctx.replaceNode(node, [
        { type: 'html', value: '<figure class="gallery">' },
        ...rows,
        { type: 'html', value: `${title ? `<figcaption>${markLatin(title)}</figcaption>` : ''}</figure>` },
      ] as any);
      return;
    }
    ctx.replaceNode(node, [
      { type: 'html', value: open(tone, title, fold) },
      ...(body.length ? [{ type: 'paragraph', children: body }] : []),
      ...rest,
      { type: 'html', value: fold ? '</div></details>' : '</div></aside>' },
    ] as any);
  },
});
