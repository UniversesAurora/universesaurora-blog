// What embedded posts and videos (src/lib/markdown/embeds.ts) need to know at build time, fetched
// from the sites they come from: a tweet's text and details, a YouTube video's title. Only words
// and numbers: pictures and videos are not fetched or kept, the reader's browser loads them from
// those sites when they are scrolled near (and does without them where it cannot reach them).
//
// Answers are kept for a day in node_modules/.cache/embeds/, so the dev server and repeated local
// builds do not ask again; CI starts empty and asks afresh on every build.
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CACHE = fileURLToPath(new URL('../../node_modules/.cache/embeds/', import.meta.url));
const DAY = 24 * 60 * 60 * 1000;
const UA = 'Mozilla/5.0 (compatible; blog-build/1.0)';

export type Fetched<T> = { ok: true; data: T } | { ok: false; gone: boolean };

/**
 * JSON from another site. `gone` when the site says there is no such thing: 404, 410, and any
 * other status that means so there (`goneToo`). Any other refusal says nothing about the thing
 * itself, only that we were not answered.
 */
export async function fetchJson<T>(key: string, url: string, { headers = {}, goneToo = [] }: { headers?: Record<string, string>; goneToo?: number[] } = {}): Promise<Fetched<T>> {
  const file = join(CACHE, `${key}.json`);
  const st = await stat(file).catch(() => null);
  if (st && Date.now() - st.mtimeMs < DAY) {
    const kept = await readFile(file, 'utf8').catch(() => null);
    if (kept) return JSON.parse(kept) as Fetched<T>;
  }
  let out: Fetched<T>;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(20_000) });
    if (res.ok) out = { ok: true, data: (await res.json()) as T };
    else if ([404, 410, ...goneToo].includes(res.status)) out = { ok: false, gone: true };
    else {
      console.warn(`[embeds] ${key}: refused with ${res.status}`);
      return { ok: false, gone: false };
    }
  } catch {
    // No answer at all (no network, a timeout): not kept, like a refusal, so the next build asks again.
    return { ok: false, gone: false };
  }
  await mkdir(CACHE, { recursive: true });
  await writeFile(file, JSON.stringify(out));
  return out;
}

/** The first bytes of a file, local or remote (for a video's size). */
export async function headBytes(src: string | URL, length = 512 * 1024): Promise<Uint8Array | null> {
  try {
    if (typeof src === 'string' && /^https?:\/\//.test(src)) {
      const res = await fetch(src, { headers: { Range: `bytes=0-${length - 1}`, 'User-Agent': UA }, signal: AbortSignal.timeout(20_000) });
      if (!res.ok) return null;
      return new Uint8Array(await res.arrayBuffer()).slice(0, length);
    }
    return new Uint8Array(await readFile(src));
  } catch {
    return null;
  }
}

/**
 * A video's width and height from its MP4 header (the first track with a picture), turned upright
 * if it is stored on its side (phones film that way). Undefined when the header is not in the
 * bytes given (a file whose index is at its end).
 */
export function mp4Size(b: Uint8Array): { width: number; height: number } | undefined {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  for (let i = 4; i + 92 < b.length; i++) {
    if (b[i] !== 0x74 || b[i + 1] !== 0x6b || b[i + 2] !== 0x68 || b[i + 3] !== 0x64) continue; // "tkhd"
    const at = i + 4, version = b[at];
    const matrix = at + (version === 1 ? 52 : 40), size = matrix + 36;
    if (size + 8 > b.length) return undefined;
    let width = v.getUint32(size) >>> 16, height = v.getUint32(size + 4) >>> 16;
    if (!width || !height) continue;
    const a = v.getInt32(matrix), c = v.getInt32(matrix + 4);
    if (a === 0 && c !== 0) [width, height] = [height, width];
    return { width, height };
  }
  return undefined;
}
