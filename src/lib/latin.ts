// Chinese labels are often tracked out (letter-spacing), which pulls Latin words apart. Latin
// words inside such text are marked lang="en", and base.css gives them their normal spacing.
// Use this (or the Mixed component) wherever text that may hold Latin words is set in a tracked
// element: tags, code languages, callout titles, link names.

/** A Latin word, or several separated by spaces ("Linux", "IPv6", "C++", "sk_buff", "AltStore 1.5"). */
const RUN = /[A-Za-z][\w.+#'’-]*(?: +[A-Za-z0-9][\w.+#'’-]*)*/g;

export interface Run { text: string; latin: boolean }

/** Splits text into Latin words and the rest. */
export function latinRuns(text: string): Run[] {
  const runs: Run[] = [];
  let at = 0;
  for (const m of text.matchAll(RUN)) {
    if (m.index > at) runs.push({ text: text.slice(at, m.index), latin: false });
    runs.push({ text: m[0], latin: true });
    at = m.index + m[0].length;
  }
  if (at < text.length) runs.push({ text: text.slice(at), latin: false });
  return runs;
}

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** The same, as HTML. */
export const markLatin = (text: string) =>
  latinRuns(text).map((r) => (r.latin ? `<span lang="en">${escape(r.text)}</span>` : escape(r.text))).join('');
