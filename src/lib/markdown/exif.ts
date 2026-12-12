// A photo's shooting details, read from its EXIF at build time and written onto the <img> as
// data attributes: the post shows them under a single photo's caption (figures.ts) and in the
// full-screen viewer ([id].astro). Only what a photographer would print beside a picture is read:
// camera, lens, focal length, aperture, shutter speed, ISO, exposure compensation and when it was
// taken; never the location. The published copies of the images carry no EXIF at all (Astro
// re-encodes them), so these attributes are all that is left of it.
//
// Local images are read from the post's folder; remote ones (test pages) by fetching their first
// 256 KB, where a JPEG keeps its EXIF. A photo without EXIF (most stock photos) gets nothing.
import { defineHastPlugin } from 'satteri';
import exifr from 'exifr';
import { imageMetadata } from 'astro/assets/utils';
import { open } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { originalUrl } from '../originals';

const HEAD = 256 * 1024;

export interface Shot { camera?: string; lens?: string; exposure?: string; taken?: string }
interface Read { shot: Shot; width?: number; height?: number }

/** The first HEAD bytes of an image (exifr's own file reading fails on Node 26). */
async function head(src: string, base: URL | undefined): Promise<Uint8Array | null> {
  try {
    if (/^https?:\/\//.test(src)) {
      const res = await fetch(src, { headers: { Range: `bytes=0-${HEAD - 1}`, 'User-Agent': 'blog-build/1.0' } });
      if (!res.ok) return null;
      return new Uint8Array(await res.arrayBuffer()).slice(0, HEAD);
    }
    if (!base || /^[a-z]+:/i.test(src) || src.startsWith('/')) return null;
    const file = await open(fileURLToPath(new URL(decodeURI(src.split(/[?#]/)[0]), base)));
    try {
      const buf = new Uint8Array(HEAD);
      const { bytesRead } = await file.read(buf, 0, HEAD, 0);
      return buf.subarray(0, bytesRead);
    } finally {
      await file.close();
    }
  } catch {
    return null;
  }
}

/** Makers as they write themselves in EXIF, and as people know them. */
const MAKERS: [RegExp, string][] = [
  [/^nikon/i, 'Nikon'], [/^canon/i, 'Canon'], [/^sony/i, 'Sony'], [/^fujifilm|^fuji/i, 'Fujifilm'],
  [/^olympus|^om digital/i, 'OM System'], [/^panasonic/i, 'Panasonic'], [/^pentax|^ricoh/i, 'Pentax'],
  [/^leica/i, 'Leica'], [/^hasselblad/i, 'Hasselblad'], [/^apple/i, 'Apple'], [/^samsung/i, 'Samsung'],
  [/^xiaomi/i, 'Xiaomi'], [/^huawei/i, 'Huawei'], [/^google/i, 'Google'], [/^dji/i, 'DJI'], [/^sigma/i, 'Sigma'],
];

function camera(make?: string, model?: string): string | undefined {
  const m = (make ?? '').trim(), mo = (model ?? '').trim();
  if (!mo) return m || undefined;
  const brand = MAKERS.find(([re]) => re.test(m))?.[1] ?? m.split(/\s+/)[0];
  // The model often repeats the make ("NIKON D90", "Canon EOS 600D"): keep it once.
  const bare = mo.replace(new RegExp(`^(${brand}|${m.split(/\s+/)[0]})\\s*`, 'i'), '');
  return brand ? `${brand} ${bare}` : bare;
}

const num = (n: number, digits = 1) => String(Number(n.toFixed(digits)));

function exposure(t: Record<string, any>): string | undefined {
  const parts: string[] = [];
  if (t.FocalLength) parts.push(`${num(t.FocalLength, 0)}mm`);
  if (t.FNumber) parts.push(`ƒ/${num(t.FNumber)}`);
  const s = t.ExposureTime;
  if (s) parts.push(s >= 1 ? `${num(s)}s` : `1/${Math.round(1 / s)}s`);
  const iso = t.ISO ?? t.ISOSpeedRatings;
  if (iso) parts.push(`ISO ${Array.isArray(iso) ? iso[0] : iso}`);
  const ev = t.ExposureCompensation;
  if (ev) parts.push(`${ev > 0 ? '+' : '−'}${num(Math.abs(ev))}EV`);
  return parts.length ? parts.join('  ') : undefined;
}

/** "2024:05:03 14:22:10" (the camera's own clock, no time zone) → "2024.05.03 14:22". */
function taken(raw?: string): string | undefined {
  const m = /^(\d{4}):(\d\d):(\d\d)[ T](\d\d):(\d\d)/.exec(String(raw ?? ''));
  return m && m[1] !== '0000' ? `${m[1]}.${m[2]}.${m[3]} ${m[4]}:${m[5]}` : undefined;
}

/**
 * A text field as the camera wrote it, up to its end: some cameras fill the rest of a fixed-size
 * field with stray bytes after the terminating NUL (a Samsung NX1's lens: "NX 50-150mm F2.8 S\0\1…").
 */
const field = (v: unknown): string =>
  String(v ?? '').split('\0')[0].replace(/[\u0000-\u001f\u007f-\u009f\ufffd]/g, '').trim();

const cache = new Map<string, Promise<Read>>();

/** The picture's size from its first bytes, or for a remote one whose header runs longer, the whole file. */
async function sizeOf(bytes: Uint8Array, src: string) {
  try {
    return await imageMetadata(bytes, src);
  } catch {
    if (!/^https?:\/\//.test(src)) return undefined;
    const res = await fetch(src, { headers: { 'User-Agent': 'blog-build/1.0' } }).catch(() => null);
    return res?.ok ? imageMetadata(new Uint8Array(await res.arrayBuffer()), src).catch(() => undefined) : undefined;
  }
}

export function readShot(src: string, base: URL | undefined): Promise<Read> {
  const key = /^https?:/.test(src) ? src : `${base}|${src}`;
  let p = cache.get(key);
  if (!p) {
    p = (async () => {
      const bytes = await head(src, base);
      if (!bytes) return { shot: {} };
      const size = /^https?:\/\//.test(src) ? await sizeOf(bytes, src) : undefined;
      const t = await exifr
        .parse(bytes, { tiff: true, exif: true, gps: false, xmp: false, icc: false, iptc: false, jfif: false, ihdr: false, reviveValues: true, translateValues: false })
        .catch(() => null);
      const lens = t ? field(t.LensModel) : '';
      return {
        width: size?.width, height: size?.height,
        shot: t ? {
          camera: camera(field(t.Make), field(t.Model)),
          lens: lens && !/^-+$/.test(lens) ? lens : undefined,
          exposure: exposure(t),
          taken: taken(typeof t.DateTimeOriginal === 'string' ? t.DateTimeOriginal : undefined) ?? dateOf(t.DateTimeOriginal),
        } : {},
      };
    })();
    cache.set(key, p);
  }
  return p;
}

/** exifr turns the date into a Date read as local time; read it back the same way. */
function dateOf(d: unknown): string | undefined {
  if (!(d instanceof Date) || isNaN(d.getTime())) return undefined;
  const z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${z(d.getMonth() + 1)}.${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`;
}

export const exif = (factory: { fileURL: URL | undefined }) =>
  defineHastPlugin({
    name: 'exif',
    element: {
      filter: ['img'],
      async visit(node: any, ctx) {
        const src = String(node.properties?.src ?? '');
        if (!src) return;
        const { shot, width, height } = await readShot(src, factory.fileURL);
        const props: Record<string, unknown> = Object.fromEntries(Object.entries(shot).filter(([, v]) => v).map(([k, v]) => [`data-${k}`, v]));
        if (/^https?:\/\//.test(src)) {
          // A remote picture is shown from where it is, as it is; the build only reads its size (so
          // the page does not shift as it loads) and details, and it loads when scrolled near.
          if (width && height) Object.assign(props, { width, height });
          Object.assign(props, { loading: 'lazy', decoding: 'async' });
        } else {
          // A picture of the post's own: the page shows the build's compressed copies, the viewer
          // the file itself, copied as it is to /originals/ (src/lib/originals.ts).
          const original = originalUrl(src, factory.fileURL);
          if (original) props['data-original'] = original;
        }
        if (!Object.keys(props).length) return;
        ctx.replaceNode(node, { ...node, properties: { ...node.properties, ...props } });
      },
    },
  });
