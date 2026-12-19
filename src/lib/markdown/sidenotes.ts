// Footnotes also appear as sidenotes: a copy of each note is placed right after its reference,
// and on wide screens CSS moves it into the margin beside the line (and hides the list of notes
// at the end). On narrow screens the copies stay hidden and the list at the end is used.
//
// The list has a heading for screen readers only, so it is just a rule and the notes. A post may
// end with a heading of its own for them (`# 参考` followed by nothing but the notes): that heading
// would be left empty, at the end of the text and in the contents, on wide screens where the list
// is hidden. So it becomes the list's heading, shown above the notes, and leaves the text.
import { defineHastPlugin } from 'satteri';
import { latinRuns } from '../latin.ts';

const kids = (n: any): any[] => n.children ?? [];
const isEl = (n: any, tag?: string) => n?.type === 'element' && (!tag || n.tagName === tag);
const prop = (n: any, ...keys: string[]) => keys.map((k) => n.properties?.[k]).find((v) => v !== undefined);
const plain = (n: any): any => structuredClone(n);

function* walk(n: any): Generator<any> {
  yield n;
  for (const c of kids(n)) yield* walk(c);
}

export const sidenotes = defineHastPlugin({
  name: 'sidenotes',
  after(root, ctx) {
    const top = kids(root);
    const list = top.findIndex((n) => isEl(n, 'section') && prop(n, 'dataFootnotes', 'data-footnotes') !== undefined);
    if (list > 0) {
      let i = list - 1;
      while (i >= 0 && top[i].type === 'text' && !top[i].value.trim()) i--;
      const own = top[i];
      const label = kids(top[list]).find((c) => isEl(c, 'h2'));
      if (own && /^h[2-6]$/.test(own.tagName ?? '') && label) {
        const title = ctx.textContent(own).trim();
        ctx.removeNode(own);
        ctx.replaceNode(label, {
          ...label,
          properties: Object.fromEntries(Object.entries(label.properties ?? {}).filter(([k]) => k !== 'className' && k !== 'class')),
          children: latinRuns(title).map((r) => (r.latin ? { type: 'element', tagName: 'span', properties: { lang: 'en' }, children: [{ type: 'text', value: r.text }] } : { type: 'text', value: r.text })),
        });
      }
    }
    // The back links say ↩, which none of the site's fonts has and iOS draws as an emoji.
    for (const n of walk(root)) {
      if (isEl(n, 'a') && prop(n, 'dataFootnoteBackref', 'data-footnote-backref') !== undefined) {
        // Their labels are in English too ("Back to reference 1").
        const label = String(prop(n, 'ariaLabel', 'aria-label') ?? '').replace(/^Back to reference (.+)$/, '回到注释 $1 的引用处');
        const properties = { ...n.properties };
        delete properties['aria-label'];
        ctx.replaceNode(n, { ...n, properties: { ...properties, ariaLabel: label }, children: kids(n).map((c: any) => (c.type === 'text' ? { ...c, value: c.value.replace('↩', '↑') } : c)) });
      }
    }
    const notes = new Map<string, any[]>();
    for (const n of walk(root)) {
      if (!isEl(n, 'li') || !String(prop(n, 'id') ?? '').startsWith('user-content-fn-')) continue;
      const content: any[] = [];
      for (const block of kids(n)) {
        if (!isEl(block)) continue;
        const inline = isEl(block, 'p') ? kids(block) : [block];
        if (content.length) content.push({ type: 'text', value: ' ' });
        for (const c of inline) {
          if (isEl(c, 'a') && prop(c, 'dataFootnoteBackref', 'data-footnote-backref') !== undefined) continue;
          content.push(plain(c));
        }
      }
      notes.set(`#${prop(n, 'id')}`, content);
    }
    for (const n of walk(root)) {
      if (!isEl(n, 'sup')) continue;
      const a = kids(n).find((c) => isEl(c, 'a') && prop(c, 'dataFootnoteRef', 'data-footnote-ref') !== undefined);
      const content = a && notes.get(String(prop(a, 'href')));
      if (!content) continue;
      const number = ctx.textContent(a);
      // The note's number links back to its mark in the text (the note may sit lower than its
      // line when notes crowd together); pointing at it lights the mark up.
      const back = { type: 'element', tagName: 'a', properties: { className: ['sidenote-number'], href: `#${prop(a, 'id')}`, ariaLabel: `回到注释 ${number} 的引用处` }, children: [{ type: 'text', value: number }] };
      ctx.insertAfter(n, {
        type: 'element', tagName: 'span', properties: { className: ['sidenote'], role: 'note', dataPagefindIgnore: '' },
        children: [back, { type: 'text', value: ' ' }, ...content],
      } as any);
    }
  },
});
