// Checks that every script and stylesheet that the built site loads from another host can be
// downloaded, so a CDN that drops a file or goes away (as ByteDance's did) fails the build instead
// of breaking the site quietly.
//
// Usage: node tools/check-external-assets.mjs [public directory]

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const publicDir = process.argv[2] || 'public';

// Hosts that refuse requests from servers or only answer real browsers; they are not CDNs that
// the site depends on for its look.
const SKIP = [
    'www.googletagmanager.com',
    'static.cloudflareinsights.com',
    'busuanzi.ibruce.info',
    'fonts.cdnfonts.com'
];

async function* htmlFiles(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) yield* htmlFiles(file);
        else if (entry.name.endsWith('.html')) yield file;
    }
}

const urls = new Set();
for await (const file of htmlFiles(publicDir)) {
    const html = await readFile(file, 'utf8');
    const tags = html.match(/<(?:script|link)\b[^>]*>/g) || [];
    for (const tag of tags) {
        if (tag.startsWith('<link') && !/rel="?(stylesheet|preload)/.test(tag)) continue;
        const url = (tag.match(/\s(?:src|href)="?(https?:)?\/\/([^"\s>]+)/) || [])[2];
        if (url) urls.add('https://' + url.replace(/&amp;/g, '&'));
    }
    // Scripts that inline code loads later, such as the gallery and the cookie notice
    for (const [, url] of html.matchAll(/["'](https:\/\/[^"'\s]+\.(?:js|css))["']/g)) urls.add(url);
}

const results = await Promise.all([...urls].sort().map(async url => {
    if (SKIP.includes(new URL(url).hostname)) return { url, status: 'skipped' };
    try {
        const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (asset check)' } });
        return { url, status: res.status, ok: res.ok };
    } catch (e) {
        return { url, status: e.cause?.code || e.message };
    }
}));

let failed = 0;
for (const { url, status, ok } of results) {
    if (status !== 'skipped' && !ok) failed++;
    console.log(`${status === 'skipped' || ok ? '  ' : '✗ '}${status}\t${url}`);
}
console.log(`${results.length} external assets, ${failed} failed`);
process.exit(failed ? 1 : 0);
