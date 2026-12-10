// Section marks as links: each heading starts with a link to itself, which CSS draws as § and the
// heading's number (§1, §1.2, §1.2.3, §1.2.3.4; see src/lib/sections.ts), or a bare § for
// headings deeper than the fourth level.
// Clicking it puts the section's address in the address bar, ready to copy.
//
// Astro gives headings their ids only after this plugin has run, so it gives them here instead,
// to every heading and the same way Astro would (github-slugger); Astro keeps ids that exist.
import { defineHastPlugin } from 'satteri';
import Slugger from 'github-slugger';
import { SectionCounter } from '../sections.ts';

const sluggers = new WeakMap<object, Slugger>();
const counters = new WeakMap<object, SectionCounter>();

export const anchors = defineHastPlugin({
  name: 'anchors',
  before(_root, ctx) {
    sluggers.set(ctx.data, new Slugger());
    counters.set(ctx.data, new SectionCounter());
  },
  element: {
    filter: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
    visit(node: any, ctx) {
      let id = node.properties?.id;
      if (typeof id !== 'string') id = sluggers.get(ctx.data)!.slug(ctx.textContent(node));
      // The footnotes' own heading is not a section.
      const linked = node.tagName !== 'h1' && id !== 'footnote-label';
      const number = linked ? counters.get(ctx.data)!.next(Number(node.tagName[1])) : undefined;
      const link = { type: 'element', tagName: 'a', properties: { className: ['anchor'], href: `#${id}`, ariaHidden: 'true', tabIndex: -1, dataN: number }, children: [] };
      ctx.replaceNode(node, { ...node, properties: { ...node.properties, id }, children: linked ? [link, ...node.children] : node.children });
    },
  },
});
