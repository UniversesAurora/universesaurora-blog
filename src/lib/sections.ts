// Section numbers (1, 1.2, 1.2.3, 1.2.3.4), shared by the headings in the text
// (src/lib/markdown/anchors.ts) and the table of contents (src/components/Toc.astro), so the
// two always agree. Numbers follow the nesting, not the heading tags: a level-4 heading straight
// under a level-2 one is numbered 1.1. Deeper than four levels, headings get no number.
export const MAX_LEVELS = 4;

export class SectionCounter {
  private stack: { depth: number; count: number }[] = [];

  /** Counts a heading (depth 2 to 6) and returns its number, or undefined if it is too deep. */
  next(depth: number): string | undefined {
    while (this.stack.length && this.stack.at(-1)!.depth > depth) this.stack.pop();
    const top = this.stack.at(-1);
    if (top && top.depth === depth) top.count++;
    else this.stack.push({ depth, count: 1 });
    return this.stack.length <= MAX_LEVELS ? this.stack.map((s) => s.count).join('.') : undefined;
  }
}

export interface TocEntry { slug: string; text: string; number: string; children: TocEntry[] }

/** Nests headings into a tree for the contents, numbered as in the text. */
export function sectionTree(headings: { depth: number; slug: string; text: string }[]): TocEntry[] {
  const counter = new SectionCounter();
  const root: TocEntry[] = [];
  const open: TocEntry[] = [];
  for (const h of headings) {
    const number = counter.next(h.depth);
    if (!number) continue;
    const level = number.split('.').length;
    const entry: TocEntry = { slug: h.slug, text: h.text, number, children: [] };
    open.length = level - 1;
    (level === 1 ? root : open[level - 2].children).push(entry);
    open[level - 1] = entry;
  }
  return root;
}
