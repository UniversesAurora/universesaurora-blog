// Tweets, YouTube videos and video files, written like a picture on a line of its own (as in
// Obsidian):
//
//   ![说明](https://x.com/用户/status/1234567890)     a tweet, drawn at build time as a card
//   ![说明](https://www.youtube.com/watch?v=xxxx)     a YouTube video: its cover, played on a click
//   ![说明](./片段.mp4)  or  ![说明](https://…/a.mp4)   a video file, in the browser's own player
//
// The build fetches only words and numbers (src/lib/embeds.ts): a tweet's text, author, time,
// counts, link preview and quoted tweet; a video's title. Every picture and video stays where it
// is: the reader's browser loads it from X, YouTube or wherever when it is scrolled near, and does
// without it if it cannot reach it. A tweet the build could not fetch (no network, or X refused) is
// left to X's own embed, loaded when scrolled near; one that is gone (deleted, made private) says so.
//
// The caption is the alt text; a video gets a number like a figure ("视频 1"). A video of the
// post's own is served as it is from /originals/ (src/lib/originals.ts).
import { defineMdastPlugin } from 'satteri';
import { fileURLToPath } from 'node:url';
import { fetchJson, headBytes, mp4Size } from '../embeds.ts';
import { originalUrl } from '../originals.ts';
import { loadPostmarkFont, postmark, returnStamp } from '../postmark.ts';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const unescape = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const svg = (d: string, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
/** Pictures from other sites are asked for without saying which page wants them. */
const REMOTE = 'loading="lazy" decoding="async" referrerpolicy="no-referrer"';

const TWEET = /^https?:\/\/(?:www\.|mobile\.)?(?:twitter|x)\.com\/(?:#!\/)?(?:(\w+)|i\/web)\/status(?:es)?\/(\d+)/i;
const VIDEO_FILE = /\.(mp4|m4v|webm|mov)(?:[?#]|$)/i;

function youtube(url: string): { id: string; start: number; short: boolean } | undefined {
  let u: URL;
  try { u = new URL(url) } catch { return undefined }
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  let id: string | undefined, short = false;
  if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const m = /^\/(shorts|embed|live|v)\/([\w-]{11})/.exec(u.pathname);
    if (m) { id = m[2]; short = m[1] === 'shorts' } else if (u.pathname === '/watch') id = u.searchParams.get('v') ?? undefined;
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return undefined;
  // t=90, t=90s, t=1m30s, start=90
  const t = u.searchParams.get('t') ?? u.searchParams.get('start') ?? '';
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(t);
  const start = m ? (+(m[1] ?? 0)) * 3600 + (+(m[2] ?? 0)) * 60 + (+(m[3] ?? 0)) : 0;
  return { id, start, short };
}

// ---------- Tweets ----------

/** The token X's own embed sends with its request for a tweet (as react-tweet works it out). */
const token = (id: string) => ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, '');

/**
 * The further parameters X asks for since December 2026, worked out from the tweet's id as its own
 * embed does; without them, and without the embed's Origin, every tweet is refused (403). From
 * react-tweet (https://github.com/vercel/react-tweet/pull/229, MIT, © 2023 Luis Alvarez), kept line for
 * line: the order of the calls to rand() matters. If X changes this again, all tweets fall back to
 * its own embed and the build log says "refused with 403": see what react-tweet does then.
 */
function signature(id: string): Record<string, string> {
  let seed = 9;
  for (const c of id) seed = Math.imul(seed ^ c.charCodeAt(0), 9 ** 9);
  seed ^= seed >>> 9;
  const rand = () => {
    let h = (seed += 0x6d2b79f5);
    h = Math.imul(h ^ (h >>> 15), h | 1);
    h ^= h + Math.imul(h ^ (h >>> 7), h | 61);
    return ((h ^ (h >>> 14)) >>> 0) / 2 ** 32;
  };
  const byte = () => Math.floor(rand() * 256);
  const range = (lo: number, hi: number) => Number(((byte() * (hi - lo)) / 255 + lo).toFixed(2));
  const params: Record<string, string> = {};
  for (let i = 0; i < range(4, 10); i++) {
    const name = rand().toString(36).slice(2, 8);
    const digits = String(Number(id) * byte()).slice(-range(7, 15)).split('e')[0] || '-1';
    const reversed = [...digits].reverse().join('').replace(/0/g, '');
    params[name] = (Number(reversed) * Math.PI).toString(36).replace('.', '8');
  }
  return params;
}

const ICONS = {
  bird: '<path fill="currentColor" stroke="none" d="M23.643 4.937c-.835.37-1.732.62-2.675.733.962-.576 1.7-1.49 2.048-2.578-.9.534-1.897.922-2.958 1.13-.85-.904-2.06-1.47-3.4-1.47-2.572 0-4.658 2.086-4.658 4.66 0 .364.042.718.12 1.06-3.873-.195-7.304-2.05-9.602-4.868-.4.69-.63 1.49-.63 2.342 0 1.616.823 3.043 2.072 3.878-.764-.025-1.482-.234-2.11-.583v.06c0 2.257 1.605 4.14 3.737 4.568-.392.106-.803.162-1.227.162-.3 0-.593-.028-.877-.082.593 1.85 2.313 3.198 4.352 3.234-1.595 1.25-3.604 1.995-5.786 1.995-.376 0-.747-.022-1.112-.065 2.062 1.323 4.51 2.093 7.14 2.093 8.57 0 13.255-7.098 13.255-13.254 0-.2-.005-.402-.014-.602.91-.658 1.7-1.477 2.323-2.41z"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.1A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
  reply: '<path d="M4.5 11.5a7.5 7 0 1 1 3.4 5.8L4 18.5l1.2-3.5a6.7 6.7 0 0 1-.7-3.5z"/>',
  badge: '<path fill="currentColor" stroke="none" d="M12 1.8l2.4 1.9 3-.3 1 2.9 2.6 1.6-.8 2.9 1.2 2.8-2.4 1.8-.4 3-3 .4-1.8 2.4-2.8-1.2-2.9.8-1.6-2.6-2.9-1-.3-3L1.8 12l1.9-2.4-.3-3 2.9-1 1.6-2.6 2.9.8z"/><path fill="none" stroke="var(--paper)" stroke-width="2" d="M8 12.2l2.7 2.6L16.2 9"/>',
  play: '<path fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round" d="M6.5 3.8v16.4l13.6-8.2z"/>',
};

function number(n: unknown): string {
  const v = Number(n ?? 0);
  if (v >= 1e8) return `${(v / 1e8).toFixed(1).replace(/\.0$/, '')} 亿`;
  if (v >= 1e4) return `${(v / 1e4).toFixed(1).replace(/\.0$/, '')} 万`;
  return String(v);
}

/** "2026 年 11 月 24 日 10:38", in Beijing time like the rest of the site. */
function when(iso: string): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Shanghai', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year} 年 ${+p.month} 月 ${+p.day} 日 ${p.hour}:${p.minute}`;
}

/** The tweet's text with its links, mentions and tags, without the links shown otherwise below it. */
function tweetText(t: any, hide: (url: string) => boolean): string {
  const chars = Array.from(String(t.text ?? ''));
  const [from, to] = t.display_text_range ?? [0, chars.length];
  const e = t.entities ?? {};
  const ents = [
    ...(e.urls ?? []).map((x: any) => ({ ...x, kind: 'url' })),
    ...(e.user_mentions ?? []).map((x: any) => ({ ...x, kind: 'mention' })),
    ...(e.hashtags ?? []).map((x: any) => ({ ...x, kind: 'tag' })),
    ...(e.symbols ?? []).map((x: any) => ({ ...x, kind: 'symbol' })),
  ].filter((x) => x.indices && x.indices[0] >= from && x.indices[1] <= to).sort((a, b) => a.indices[0] - b.indices[0]);
  const plain = (a: number, b: number) => esc(unescape(chars.slice(a, b).join('')));
  let out = '', at = from;
  for (const x of ents) {
    if (x.indices[0] < at) continue;
    out += plain(at, x.indices[0]);
    const raw = chars.slice(x.indices[0], x.indices[1]).join('');
    if (x.kind === 'url') out += hide(x.url) ? '' : `<a href="${esc(x.expanded_url ?? x.url)}">${esc(x.display_url ?? raw)}</a>`;
    else if (x.kind === 'mention') out += `<a href="https://x.com/${esc(x.screen_name)}">${esc(raw)}</a>`;
    else if (x.kind === 'tag') out += `<a href="https://x.com/hashtag/${encodeURIComponent(x.text)}">${esc(raw)}</a>`;
    else out += `<a href="https://x.com/search?q=%24${encodeURIComponent(x.text)}">${esc(raw)}</a>`;
    at = x.indices[1];
  }
  out += plain(at, to);
  return out.trim().replace(/\n/g, '<br>');
}

/** A picture on X at a given size: name=small (680), medium (1200), large (2048), orig. */
const twimg = (url: string, name: string) => {
  const m = /^(.*)\.(jpe?g|png|webp)$/i.exec(url);
  return m ? `${m[1]}?format=${m[2].toLowerCase() === 'jpeg' ? 'jpg' : m[2].toLowerCase()}&name=${name}` : url;
};

function media(t: any): string {
  const all: any[] = t.mediaDetails ?? [];
  const photos = all.filter((m) => m.type === 'photo');
  const videos = all.filter((m) => m.type === 'video' || m.type === 'animated_gif');
  let out = '';
  if (photos.length) {
    out += `<div class="tweet-photos n${Math.min(photos.length, 4)}${photos.length > 4 ? ' many' : ''}">` + photos.map((m) => {
      const w = m.original_info?.width, h = m.original_info?.height, u = m.media_url_https;
      return `<img class="tweet-photo" src="${esc(twimg(u, 'small'))}" srcset="${esc(twimg(u, 'small'))} 680w, ${esc(twimg(u, 'medium'))} 1200w, ${esc(twimg(u, 'large'))} 2048w" sizes="(max-width: 40rem) 100vw, 36rem" data-original="${esc(twimg(u, 'orig'))}"${w && h ? ` width="${w}" height="${h}"` : ''} alt="${esc(m.ext_alt_text ?? '')}" ${REMOTE}>`;
    }).join('') + '</div>';
  }
  for (const m of videos) {
    const mp4 = (m.video_info?.variants ?? []).filter((v: any) => v.content_type === 'video/mp4').sort((a: any, b: any) => (a.bitrate ?? 0) - (b.bitrate ?? 0));
    const pick = [...mp4].reverse().find((v: any) => (v.bitrate ?? 0) <= 2_500_000) ?? mp4[0];
    const w = m.original_info?.width, h = m.original_info?.height;
    if (!pick) continue;
    // X's video server refuses a request that says it comes from another site (403), and a
    // <video> cannot be told not to say so. So the post's script puts the video, once scrolled
    // near, in a frame of its own whose page sends no referrer; until then (and without the
    // script) the poster stands in its place. A "GIF" on X is a short silent video that loops,
    // played while in view.
    out += `<div class="tweet-video"${m.type === 'animated_gif' ? ' data-gif' : ''} data-video="${esc(pick.url)}"` +
      (w && h ? ` style="aspect-ratio: ${w} / ${h}"` : '') +
      `><img class="no-view" src="${esc(m.media_url_https)}" alt="" ${REMOTE}></div>`;
  }
  return out;
}

const binding = (card: any, key: string) => card?.binding_values?.[key];

/** The link preview under a tweet (X's summary cards), or a poll's results. */
function card(t: any, urlOf: (tco: string) => string): string {
  const c = t.card;
  if (!c) return '';
  if (/^poll\dchoice/.test(c.name)) {
    const n = Number(/^poll(\d)/.exec(c.name)![1]);
    const choices = Array.from({ length: n }, (_, i) => ({ label: binding(c, `choice${i + 1}_label`)?.string_value ?? '', count: Number(binding(c, `choice${i + 1}_count`)?.string_value ?? 0) }));
    const total = choices.reduce((s, x) => s + x.count, 0) || 1;
    return `<ol class="tweet-poll">${choices.map((x) => `<li style="--share:${((x.count / total) * 100).toFixed(1)}%"><span>${esc(x.label)}</span><span class="tweet-poll-n">${Math.round((x.count / total) * 100)}%</span></li>`).join('')}</ol>`;
  }
  if (!/^summary/.test(c.name)) return '';
  const title = binding(c, 'title')?.string_value, desc = binding(c, 'description')?.string_value;
  const domain = binding(c, 'vanity_url')?.string_value ?? binding(c, 'domain')?.string_value;
  const large = c.name === 'summary_large_image';
  const img = (large
    ? binding(c, 'summary_photo_image_large') ?? binding(c, 'photo_image_full_size_large') ?? binding(c, 'thumbnail_image_large')
    : binding(c, 'thumbnail_image_large') ?? binding(c, 'thumbnail_image'))?.image_value;
  const href = urlOf(c.url) || binding(c, 'card_url')?.string_value || c.url;
  if (!title) return '';
  return `<a class="tweet-link${large ? ' large' : ''}" href="${esc(href)}">` +
    (img ? `<img class="no-view" src="${esc(img.url)}" width="${img.width}" height="${img.height}" alt="" ${REMOTE}>` : '') +
    `<span class="tweet-link-text">${domain ? `<span class="tweet-link-domain" lang="en">${esc(domain)}</span>` : ''}<span class="tweet-link-title f-heavy">${esc(title)}</span>${desc ? `<span class="tweet-link-desc">${esc(desc)}</span>` : ''}</span></a>`;
}

function author(u: any, small = false): string {
  const avatar = String(u.profile_image_url_https ?? '').replace('_normal.', small ? '_normal.' : '_bigger.');
  const badge = u.is_blue_verified || u.verified || u.verified_type
    ? svg(ICONS.badge, `tweet-badge${u.verified_type === 'Business' ? ' business' : u.verified_type === 'Government' ? ' government' : ''}`) : '';
  return `<a class="tweet-author" href="https://x.com/${esc(u.screen_name)}">` +
    `<span class="tweet-avatar${u.profile_image_shape === 'Square' ? ' square' : ''}">${avatar ? `<img class="no-view" src="${esc(avatar)}" alt="" width="48" height="48" ${REMOTE}>` : ''}</span>` +
    `<span class="tweet-who"><span class="tweet-name f-heavy"><span>${esc(u.name)}</span>${badge}</span><span class="tweet-handle" lang="en">@${esc(u.screen_name)}</span></span></a>`;
}

function tweetBody(t: any, quoted = false): string {
  const urls: any[] = t.entities?.urls ?? [];
  const urlOf = (tco: string) => urls.find((x) => x.url === tco)?.expanded_url ?? '';
  const q = t.quoted_tweet;
  const chars = Array.from(String(t.text ?? '')), end = (t.display_text_range ?? [0, chars.length])[1];
  // A link shown as a preview card or a quoted tweet below is not repeated at the end of the text.
  const hide = (tco: string) => {
    const x = urls.find((u) => u.url === tco);
    if (!x || x.indices[1] < end - 1) return false;
    return (t.card && t.card.url === tco && /^summary/.test(t.card.name)) || (q && new RegExp(`/status/${q.id_str}\\b`).test(x.expanded_url ?? ''));
  };
  const link = `https://x.com/${t.user?.screen_name ?? 'i'}/status/${t.id_str}`;
  const text = tweetText(t, hide);
  const lang = t.lang && !/^(zh|und|qme|qht|zxx|art)/.test(t.lang) ? ` lang="${esc(t.lang)}"` : '';
  return `<div class="tweet-head">${author(t.user ?? {}, quoted)}` +
    (quoted ? `<a class="tweet-date" href="${esc(link)}"><time datetime="${esc(t.created_at)}">${when(t.created_at)}</time></a>`
      : `<a class="tweet-stamp" href="${esc(link)}" aria-label="在推特上看这条推文"><span class="tweet-stamp-face">${svg(ICONS.bird)}</span></a>${postmark(t.created_at, String(t.id_str))}`) + '</div>' +
    (text ? `<p class="tweet-text"${lang}>${text}</p>` : '') +
    media(t) + (quoted ? '' : card(t, urlOf)) +
    (!quoted && q ? `<div class="tweet-quote"${q.user ? ` data-href="https://x.com/${esc(q.user.screen_name)}/status/${esc(q.id_str)}"` : ''}>${q.__typename === 'TweetTombstone' || !q.user ? '<p class="tweet-gone">被引用的推文已经删除，或者不再公开。</p>' : tweetBody(q, true)}</div>` : '') +
    (quoted ? '' : `<div class="tweet-foot"><a href="${esc(link)}"><time datetime="${esc(t.created_at)}">${when(t.created_at)}</time></a><span class="tweet-leader" aria-hidden="true"></span>` +
      `<span class="tweet-stat likes" title="喜欢">${svg(ICONS.heart)}${number(t.favorite_count)}</span>` +
      (t.conversation_count != null ? `<span class="tweet-stat replies" title="回复">${svg(ICONS.reply)}${number(t.conversation_count)}</span>` : '') + '</div>');
}

async function tweet(user: string | undefined, id: string, url: string, alt: string): Promise<string> {
  const caption = alt ? `<figcaption>${esc(alt)}</figcaption>` : '';
  await loadPostmarkFont();
  const query = new URLSearchParams({ id, lang: 'zh-cn', token: token(id), ...signature(id) });
  const got = await fetchJson<any>(`tweet-${id}`, `https://cdn.syndication.twimg.com/tweet-result?${query}`, { headers: { Origin: 'https://platform.twitter.com' } });
  const link = `https://x.com/${user ?? 'i'}/status/${id}`;
  if (got.ok && got.data?.__typename !== 'TweetTombstone' && got.data?.user) {
    return `<figure class="tweet"><blockquote class="tweet-card" cite="${esc(link)}" data-href="${esc(link)}">${tweetBody(got.data)}</blockquote>${caption}</figure>`;
  }
  if ((got.ok && (got.data?.__typename === 'TweetTombstone' || !got.data?.user)) || (!got.ok && got.gone)) {
    return `<figure class="tweet"><div class="tweet-card tweet-gone">${returnStamp(id)}<p>这条推文已经删除，或者不再公开。</p><p><a href="${esc(link)}" lang="en">${esc(link.replace(/^https:\/\//, ''))}</a></p></div>${caption}</figure>`;
  }
  // Not fetched (no network while building, or refused): X's own embed, which the post's script loads when
  // scrolled near; until then, and where X cannot be reached, a link.
  console.warn(`[embeds] tweet ${id} could not be fetched; left to X's own embed`);
  return `<figure class="tweet"><blockquote class="twitter-tweet" data-dnt="true"><p><a href="${esc(link)}">在推特上看这条推文</a></p></blockquote>${caption}</figure>`;
}

// ---------- YouTube ----------

async function youtubeEmbed(v: { id: string; start: number; short: boolean }, alt: string, n: number): Promise<string> {
  const watch = `https://www.youtube.com/watch?v=${v.id}${v.start ? `&t=${v.start}s` : ''}`;
  const got = await fetchJson<any>(`youtube-${v.id}`, `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${v.id}`)}&format=json`, { goneToo: [401, 403] }); // private, or not to be embedded
  const info = got.ok ? got.data : undefined;
  const title = info?.title ?? '';
  const number = `<span class="figure-number f-heavy">视频 ${n}</span>`;
  if (!got.ok && got.gone) {
    return `<figure class="youtube"><div class="tweet-card tweet-gone"><p>这个视频已经删除、不再公开，或者不允许嵌入。</p><p><a href="${esc(watch)}" lang="en">${esc(watch.replace(/^https:\/\//, ''))}</a></p></div>${alt ? `<figcaption>${number}${esc(alt)}</figcaption>` : ''}</figure>`;
  }
  // The player's shape as YouTube gives it (upright for most Shorts), else a guess from the address.
  const ratio = info?.width && info?.height ? `${info.width} / ${info.height}` : v.short ? '9 / 16' : '16 / 9';
  v.short = info?.width && info?.height ? info.height > info.width : v.short;
  const from = info?.author_name ? `<a href="${esc(watch)}">${esc(info.author_name)} · YouTube</a>` : `<a href="${esc(watch)}" lang="en">YouTube</a>`;
  // Not fetched: the video still plays, without its title; said after the build (scripts/check-external.ts).
  return `<figure class="youtube${v.short ? ' short' : ''}"${got.ok ? '' : ' data-unfetched'}><div class="yt" data-yt="${v.id}"${v.start ? ` data-start="${v.start}"` : ''} data-title="${esc(title || alt)}" style="aspect-ratio: ${ratio}">` +
    `<img class="no-view" src="https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg" data-fallback="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" ${REMOTE}>` +
    `<button class="yt-play" type="button" aria-label="播放视频${title ? `：${esc(title)}` : ''}">${svg(ICONS.play)}</button></div>` +
    `<figcaption>${number}${esc(alt || title || 'YouTube 视频')}<span class="video-from">${from}</span></figcaption></figure>`;
}

// ---------- Video files ----------

async function videoFile(url: string, alt: string, n: number, base: URL | undefined): Promise<string> {
  const remote = /^https?:\/\//.test(url);
  const src = remote ? url : originalUrl(url, base);
  if (!src) return '';
  const bytes = await headBytes(remote ? url : fileURLToPath(new URL(decodeURI(url.split(/[?#]/)[0]), base)));
  const size = bytes ? mp4Size(bytes) : undefined;
  // #t=0.001 makes Safari show the first frame instead of an empty box.
  return `<figure class="video"><video controls playsinline preload="metadata" src="${esc(src.split('#')[0])}#t=0.001"${size ? ` width="${size.width}" height="${size.height}"` : ''}></video>` +
    `<figcaption><span class="figure-number f-heavy">视频 ${n}</span>${esc(alt)}</figcaption></figure>`;
}

export const embeds = (factory: { fileURL: URL | undefined }) => {
  let videos = 0;
  return defineMdastPlugin({
    name: 'embeds',
    async paragraph(node: any, ctx) {
      // A row of a gallery stays a row.
      if (([] as unknown[]).concat(node.data?.hProperties?.className ?? []).includes('gallery-row')) return;
      const kids = (node.children ?? []).filter((c: any) => !(c.type === 'text' && !c.value.trim()));
      if (kids.length !== 1 || kids[0].type !== 'image') return;
      const url = String(kids[0].url ?? ''), alt = String(kids[0].alt ?? '').trim();
      let html = '';
      const tw = TWEET.exec(url), yt = youtube(url);
      if (tw) html = await tweet(tw[1], tw[2], url, alt);
      else if (yt) html = await youtubeEmbed(yt, alt, ++videos);
      else if (VIDEO_FILE.test(url)) html = await videoFile(url, alt, ++videos, factory.fileURL);
      if (html) ctx.replaceNode(node, { type: 'html', value: html } as any);
    },
  });
};
