/* global hexo */
'use strict';

// Visit counters and analytics (busuanzi, Google Analytics, Cloudflare Web Analytics) come from
// servers that can take a second or more to answer from mainland China, and the browser keeps
// showing the page as loading until they have. Nothing on the page needs them early, so start
// them only after the page has finished loading. Each script keeps its other attributes (such as
// Cloudflare's data-cf-beacon); the inline gtag() setup that the theme adds still runs right away
// and queues the page view until the library arrives.

const hosts = ['busuanzi.ibruce.info', 'www.googletagmanager.com', 'static.cloudflareinsights.com'];
const tag = /<script\b([^>]*)\bsrc="([^"]+)"([^>]*)><\/script>/g;
const attribute = /([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'))?/g;

function loadLate(match, before, src, after) {
    if (!hosts.some(host => src.includes(`//${host}/`))) return match;
    const attrs = {};
    for (const [, name, double, single] of `${before} ${after}`.matchAll(attribute)) {
        if (name !== 'defer' && name !== 'async') attrs[name] = double ?? single ?? '';
    }
    const script = `var s=document.createElement('script');s.src=${JSON.stringify(src)};`
        + `var a=${JSON.stringify(attrs)};for(var k in a)s.setAttribute(k,a[k]);document.head.appendChild(s);`;
    return `<script>addEventListener('load',function(){${script}});</script>`;
}

hexo.extend.filter.register('after_render:html', html => html.replace(tag, loadLate));
