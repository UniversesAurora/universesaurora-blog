// Looks at the built pages in dist/ for what comes from other sites, and says what is broken:
//
//   - pictures, videos and covers shown from another site: is each still there?
//   - tweets and YouTube videos: did the build get them, or were they refused, or are they gone?
//   - the scripts pages load from elsewhere (comments, statistics, X's embed);
//   - the fonts' own sites: the files are cached, so a dead address would stay unseen until the
//     cache is emptied and the build fails.
//
// The finished pages are read, rather than each fetch reporting for itself, because Astro keeps
// rendered posts: a later build does not run their fetches again.
//
//   npm run build            checks at the end and lists problems, without failing (not on CI)
//   npm run check:external   the same on an existing dist/, failing if there is a problem:
//                            .github/workflows/external.yml, on every push and once a week
import { appendFile, readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FONTS } from '../src/lib/fonts/sources.ts';
import { STAMP_FONT } from '../src/lib/postmark.ts';
import { get } from '../src/lib/remote.ts';

/** Known to be gone, and left so: not reported. Parts of addresses. */
const KNOWN = [
  'x.com/elonmusk/status/1629307668568633344', // embed-test: shows how a deleted tweet looks
];

const SCRIPTS = [
  'https://giscus.app/client.js',
  // Networks with an ad blocker (the author's among them) refuse this one: only asked for on CI.
  ...(process.env.CI ? ['https://static.cloudflareinsights.com/beacon.min.js'] : []),
  'https://platform.twitter.com/widgets.js',
];

const afterBuild = process.argv.includes('--after-build');
if (afterBuild && process.env.CI) process.exit(0);

/** dist/, or the folder given (to try the check on pages broken on purpose). */
const DIST = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? fileURLToPath(new URL('../dist/', import.meta.url));
const unescape = (s: string) => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attr = (tag: string, name: string) => {
  const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return m ? unescape(m[1]) : undefined;
};

/** What is wrong → the pages it is on. */
const problems = new Map<string, Set<string>>();
const problem = (what: string, where: string) => {
  if (!KNOWN.some((k) => what.includes(k))) (problems.get(what) ?? problems.set(what, new Set()).get(what)!).add(where);
};

/** Address → what it is, and the pages it is on. */
const wanted = new Map<string, { kind: '图片' | '视频' | '脚本' | '字体'; on: Set<string> }>();
const want = (url: string | undefined, kind: '图片' | '视频' | '脚本' | '字体', where: string) => {
  if (!url || !/^https?:\/\//.test(url)) return;
  const u = url.split('#')[0];
  (wanted.get(u) ?? wanted.set(u, { kind, on: new Set() }).get(u)!).on.add(where);
};

for (const file of (await readdir(DIST, { recursive: true })).filter((f) => f.endsWith('.html'))) {
  const html = await readFile(join(DIST, file), 'utf8');
  const page = `/${relative('.', dirname(file)).replaceAll('\\', '/')}/`.replace('//', '/');
  for (const [tag, name] of html.matchAll(/<(img|video|source|div)\s[^>]*>/g)) {
    // A YouTube cover that is not there in full size is swapped for the smaller one, which is.
    if (name === 'img') want(attr(tag, 'data-fallback') ?? attr(tag, 'src'), '图片', page);
    else if (name === 'div') want(attr(tag, 'data-video'), '视频', page);
    else want(attr(tag, 'src'), '视频', page);
  }
  for (const [figure, kind] of html.matchAll(/<figure class="(tweet|youtube)\b[\s\S]*?<\/figure>/g)) {
    const name = kind === 'tweet' ? '推文' : 'YouTube 视频';
    const link = /href="(https:\/\/(?:x\.com\/\w+\/status\/|www\.youtube\.com\/watch)[^"]*)"/.exec(figure)?.[1] ?? '';
    const what = `${name} ${unescape(link)}`;
    if (figure.includes('class="tweet-card tweet-gone"')) problem(`${what}：已经删除，或者不再公开`, page);
    else if (figure.includes('class="twitter-tweet"') || figure.includes('data-unfetched')) problem(`${what}：构建时没取到内容（网络不通，或者对方改了接口）`, page);
    else if (kind === 'tweet' && !figure.includes('class="tweet-postmark"')) problem('推文的邮戳没画出来：邮戳字体没下载到', page);
  }
}
for (const url of SCRIPTS) want(url, '脚本', '全站');
for (const font of [...FONTS, STAMP_FONT]) want(font.url, '字体', font.id);

/** Why the address does not give what it should, or nothing if it does. */
async function wrong(url: string, kind: string): Promise<string | undefined> {
  try {
    const res = await get(url, { Range: 'bytes=0-1023' });
    const type = res.headers.get('content-type') ?? '';
    await res.body?.cancel();
    if (!res.ok) return `HTTP ${res.status}`;
    // A site may answer a missing picture with a page that says so.
    if (kind !== '脚本' && /^text\/html/.test(type)) return '返回的是网页，不是文件';
  } catch (e) {
    return `连不上（${((e as Error).cause as Error | undefined)?.message || (e as Error).message}）`;
  }
}

/** Asks for the addresses, and gives back those that are wrong, and why. */
async function ask(urls: string[]): Promise<Map<string, string>> {
  const queue = [...urls];
  const bad = new Map<string, string>();
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let url = queue.shift(); url; url = queue.shift()) {
      const why = await wrong(url, wanted.get(url)!.kind);
      if (why) bad.set(url, why);
    }
  }));
  return bad;
}

let bad = await ask([...wanted.keys()].filter((url) => !KNOWN.some((k) => url.includes(k))));
// On CI a problem sends an e-mail: a site that is only down for a moment is asked again first.
if (bad.size && process.env.CI) {
  console.log(`[external] ${bad.size} 个地址有问题，一分钟后再查一遍：\n${[...bad].map(([url, why]) => `  - ${url}：${why}`).join('\n')}`);
  await new Promise((r) => setTimeout(r, 60_000));
  bad = await ask([...bad.keys()]);
}
for (const [url, why] of bad) {
  const { kind, on } = wanted.get(url)!;
  for (const page of on) problem(`${kind} ${url}：${why}`, page);
}

if (!problems.size) {
  console.log(`[external] 外部内容正常（查了 ${wanted.size} 个地址）`);
} else {
  const lines = [...problems].map(([what, on]) => `${what}（${[...on].join('、')}）`);
  console.log(`\n${'!'.repeat(72)}\n[external] 外部内容有 ${lines.length} 处问题：\n${lines.map((l) => `  - ${l}`).join('\n')}\n${'!'.repeat(72)}`);
  if (process.env.GITHUB_ACTIONS) for (const l of lines) console.log(`::error title=外部内容::${l.replaceAll('%', '%25')}`);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `### 外部内容有 ${lines.length} 处问题\n\n${lines.map((l) => `- ${l}`).join('\n')}\n`);
  if (!afterBuild) process.exitCode = 1;
}
