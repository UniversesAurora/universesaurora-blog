// Downloads a pinned font once into node_modules/.cache/site-fonts and checks its hash. Files
// are kept under their hash, so two faces cut from one file share the download.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import '../remote.ts'; // the time a site is given to answer
import type { FontSource } from './sources.ts';

const CACHE = join(process.cwd(), 'node_modules', '.cache', 'site-fonts');
const sha256 = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');

/** One download of the font, unpacked from its archive if it is in one, and checked. */
async function download(font: FontSource): Promise<Uint8Array> {
  const res = await fetch(font.url);
  if (!res.ok) throw new Error(`Could not download ${font.id}: HTTP ${res.status} from ${font.url}`);
  let data: Uint8Array = new Uint8Array(await res.arrayBuffer());
  if (font.entry) {
    const files = unzipSync(data, { filter: (f) => f.name.split('/').pop() === font.entry });
    const found = Object.values(files)[0];
    if (!found) throw new Error(`${font.entry} is not in ${font.url}`);
    data = found;
  }
  const hash = sha256(data);
  if (font.sha256 && hash !== font.sha256) throw new Error(`${font.id}: expected sha256 ${font.sha256}, got ${hash}`);
  if (!font.sha256) console.warn(`[fonts] ${font.id} has no pinned sha256; downloaded file is ${hash}`);
  return data;
}

/**
 * Some of the fonts' own sites are slow or unsteady from the build servers (Unifont's has timed
 * out, and sent back a cut-short file), so a failed or wrong download is tried again, three times
 * in all, a few seconds apart, before the build gives up.
 */
export async function fontFile(font: FontSource): Promise<string> {
  const path = join(CACHE, `${font.sha256.slice(0, 16)}.ttf`);
  if (existsSync(path)) return path;
  await mkdir(CACHE, { recursive: true });
  for (let attempt = 1; ; attempt++) {
    try {
      await writeFile(path, await download(font));
      return path;
    } catch (e) {
      if (attempt >= 3) throw e;
      console.warn(`[fonts] ${(e as Error).message}; trying again`);
      await new Promise((r) => setTimeout(r, 5000 * attempt));
    }
  }
}

export const readFont = async (font: FontSource) => readFile(await fontFile(font));
