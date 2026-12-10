// Section numbers as links: each level-2 and level-3 heading starts with a link to itself, which
// CSS draws as the heading's number (§1, §2 …) or a § mark. Clicking it puts the section's
// address in the address bar, ready to copy.
//
// Astro gives headings their ids only after this plugin has run, so it gives them here instead,
// to every heading and the same way Astro would (github-slugger); Astro keeps ids that exist.
import { defineHastPlugin } from 'satteri';
import Slugger from 'github-slugger';

const sluggers = new WeakMap<object, Slugger>();

export const anchors = defineHastPlugin({
  name: 'anchors',
  before(_root, ctx) {
    sluggers.set(ctx.data, new Slugger());
  },
  element: {
    filter: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
    visit(node: any, ctx) {
      let id = node.properties?.id;
      if (typeof id !== 'string') id = sluggers.get(ctx.data)!.slug(ctx.textContent(node));
      const linked = (node.tagName === 'h2' || node.tagName === 'h3') && id !== 'footnote-label';
      const link = { type: 'element', tagName: 'a', properties: { className: ['anchor'], href: `#${id}`, ariaHidden: 'true', tabIndex: -1 }, children: [] };
      ctx.replaceNode(node, { ...node, properties: { ...node.properties, id }, children: linked ? [link, ...node.children] : node.children });
    },
  },
});
