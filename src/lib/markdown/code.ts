// Code blocks get a frame at build time: a header with the language's name (the copy button is
// added to it by the page script), and line numbers when the fence asks for them:
//
//   ```c showLineNumbers
//
// Shiki runs this on each highlighted block; the block Astro puts in the page is the first child
// of the root, so wrapping the <pre> here wraps it in the page.
import type { ShikiTransformer } from 'shiki';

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

const el = (tagName: string, className: string, children: any[] = []) =>
  ({ type: 'element', tagName, properties: { className: className.split(' ') }, children });

export const codeFrame: ShikiTransformer = {
  name: 'code-frame',
  pre(node) {
    const meta: any = this.options.meta;
    const raw = typeof meta === 'string' ? meta : meta?.__raw ?? '';
    if (/\bshowLineNumbers\b/.test(raw)) this.addClassToHast(node, 'line-numbers');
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
    const head = el('div', 'code-head', [label]);
    root.children = [el('div', 'code-block', [head, ...root.children]) as any];
  },
};
