// Posts start their sections at `#`, the way Markdown is usually written. The page title, from
// the front matter, is the page's only <h1>, so when the text uses `#` every heading moves down
// one level: `#` becomes <h2>, `##` <h3>, and so on (`#####` and `######` both end at <h6>).
// Text that already starts at `##` is left as it is.
import { defineMdastPlugin } from 'satteri';

const shifted = new WeakMap<object, boolean>();

const hasTopHeading = (node: any): boolean =>
  (node.type === 'heading' && node.depth === 1) || (node.children ?? []).some(hasTopHeading);

export const headings = defineMdastPlugin({
  name: 'headings',
  before(root, ctx) {
    shifted.set(ctx.data, hasTopHeading(root));
  },
  heading(node, ctx) {
    if (shifted.get(ctx.data)) ctx.setField(node, 'depth', Math.min(node.depth + 1, 6) as 1 | 2 | 3 | 4 | 5 | 6);
  },
});
