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
import { open } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const HEAD = 256 * 1024;

export interface Shot { camera?: string; lens?: string; exposure?: string; taken?: string }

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

const cache = new Map<string, Promise<Shot>>();

export function readShot(src: string, base: URL | undefined): Promise<Shot> {
  const key = /^https?:/.test(src) ? src : `${base}|${src}`;
  let p = cache.get(key);
  if (!p) {
    p = (async () => {
      const bytes = await head(src, base);
      if (!bytes) return {};
      const t = await exifr
        .parse(bytes, { tiff: true, exif: true, gps: false, xmp: false, icc: false, iptc: false, jfif: false, ihdr: false, reviveValues: true, translateValues: false })
        .catch(() => null);
      if (!t) return {};
      const lens = String(t.LensModel ?? '').trim();
      return {
        camera: camera(t.Make, t.Model),
        lens: lens && !/^-+$/.test(lens) ? lens : undefined,
        exposure: exposure(t),
        taken: taken(typeof t.DateTimeOriginal === 'string' ? t.DateTimeOriginal : undefined) ?? dateOf(t.DateTimeOriginal),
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
        const shot = await readShot(src, factory.fileURL);
        const data = Object.fromEntries(Object.entries(shot).filter(([, v]) => v).map(([k, v]) => [`data-${k}`, v]));
        if (!Object.keys(data).length) return;
        ctx.replaceNode(node, { ...node, properties: { ...node.properties, ...data } });
      },
    },
  });
