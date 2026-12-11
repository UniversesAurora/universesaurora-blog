// Code blocks get a frame at build time: a header with the language's name and the file's name
// (the copy and wrap buttons are added to it by the page script). The fence can ask for more:
//
//   ```c showLineNumbers title="src/main.c" {3,5-7} /printf/
//
//   showLineNumbers     line numbers
//   title="…"           the file's name, shown in the header
//   {3,5-7}             highlight these lines
//   /printf/            highlight this word wherever it appears
//
// and a comment at the end of a line marks that line (the comment itself is removed):
//
//   // [!code ++]  // [!code --]       an added / removed line, as in a diff
//   // [!code highlight]               highlight the line (`highlight:3` the line and the next two)
//   // [!code word:name]               highlight a word from here on
//   // [!code error]  // [!code warning]
//
// Any comment syntax works (`#`, `--`, `<!-- -->` …). In a ```diff block, lines starting with
// + or - are coloured as well.
//
// Shiki runs this on each highlighted block; the block Astro puts in the page is the first child
// of the root, so wrapping the <pre> here wraps it in the page.
import type { ShikiTransformer } from 'shiki';
import {
  transformerMetaHighlight, transformerMetaWordHighlight, transformerNotationDiff,
  transformerNotationErrorLevel, transformerNotationHighlight, transformerNotationWordHighlight,
} from '@shikijs/transformers';

const NAMES: Record<string, string> = {
  bash: 'Bash', sh: 'Shell', shell: 'Shell', zsh: 'Zsh', powershell: 'PowerShell', ps1: 'PowerShell', bat: 'Batch',
  c: 'C', cpp: 'C++', csharp: 'C#', cs: 'C#', rust: 'Rust', go: 'Go', java: 'Java', python: 'Python', py: 'Python',
  js: 'JavaScript', javascript: 'JavaScript', ts: 'TypeScript', typescript: 'TypeScript', html: 'HTML', css: 'CSS',
  json: 'JSON', yaml: 'YAML', yml: 'YAML', toml: 'TOML', ini: 'INI', xml: 'XML', sql: 'SQL', diff: 'Diff',
  log: 'Log', makefile: 'Makefile', dockerfile: 'Dockerfile', nginx: 'Nginx', asm: 'Assembly', md: 'Markdown',
  markdown: 'Markdown', plaintext: '', text: '', txt: '',
};

/** The lines of the block being highlighted, split once rather than for every line. */
let split = { source: '', lines: [] as string[] };

const rawMeta = (meta: any): string => (typeof meta === 'string' ? meta : meta?.__raw ?? '');

const el = (tagName: string, className: string, children: any[] = []) =>
  ({ type: 'element', tagName, properties: { className: className.split(' ') }, children });

export const codeFrame: ShikiTransformer = {
  name: 'code-frame',
  pre(node) {
    if (/\bshowLineNumbers\b/.test(rawMeta(this.options.meta))) this.addClassToHast(node, 'line-numbers');
  },
  // Diffs: added and removed lines get a tint as well as their colour.
  line(node, n) {
    if (this.options.lang !== 'diff') return;
    if (split.source !== this.source) split = { source: this.source, lines: this.source.split('\n') };
    const first = split.lines[n - 1]?.[0];
    if (first === '+') this.addClassToHast(node, 'diff-add');
    else if (first === '-') this.addClassToHast(node, 'diff-del');
  },
  root(root) {
    const lang = String(this.options.lang ?? 'plaintext').toLowerCase();
    // Plain text shows no name.
    const name = NAMES[lang] ?? lang.charAt(0).toUpperCase() + lang.slice(1);
    const label = el('span', 'code-lang f-heavy', [{ type: 'text', value: name }]);
    // Language names are Latin: marked so, the label's letter-spacing does not pull them apart.
    (label.properties as Record<string, unknown>).lang = 'en';
    // The file's name, in the code font: <code> tells the font subsetter which font draws it.
    const title = /\btitle=(?:"([^"]*)"|'([^']*)')/.exec(rawMeta(this.options.meta));
    const file = title?.[1] ?? title?.[2];
    const head = el('div', 'code-head', [label, ...(file ? [el('code', 'code-title', [{ type: 'text', value: file }])] : [])]);
    root.children = [el('div', 'code-block', [head, ...root.children]) as any];
  },
};

// `v3` matches the notation the way the comment reads: `highlight:2` is this line and the next.
const v3 = { matchAlgorithm: 'v3' } as const;

/** All the transformers, in order: notations first, the frame last. */
export const codeTransformers: ShikiTransformer[] = [
  transformerMetaHighlight({ className: 'hl' }),
  transformerMetaWordHighlight({ className: 'hl-word' }),
  transformerNotationDiff({ ...v3, classLineAdd: 'diff-add', classLineRemove: 'diff-del' }),
  transformerNotationHighlight({ ...v3, classActiveLine: 'hl' }),
  transformerNotationWordHighlight({ ...v3, classActiveWord: 'hl-word' }),
  transformerNotationErrorLevel({ ...v3, classMap: { error: 'line-error', warning: 'line-warn' } }),
  codeFrame,
];
