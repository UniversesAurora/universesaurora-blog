/* global hexo */
'use strict';

// The visit counter (busuanzi) and Google Analytics come from servers that can take a second or
// more to answer from mainland China, and the browser keeps showing the page as loading until
// they have. Nothing on the page needs them early, so start them only after the page has finished
// loading. Each script keeps its other attributes; the inline gtag() setup that the theme adds
// still runs right away and queues the page view until the library arrives.
// (Cloudflare Web Analytics is added by Cloudflare itself when it serves the page.)

const hosts = ['busuanzi.ibruce.info', 'www.googletagmanager.com'];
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

// Justified Gallery (photo grids) comes from jsDelivr as a module the theme imports on every page,
// and the browser holds DOMContentLoaded and load until it arrives (about 0.6 s from China). Few
// pages have a photo grid, and the theme's gallery code lays one out whenever the module shows up
// (on its 'hexo:gallery:ready' event), so import it once the page has loaded.
const galleryModule = /<script type="module">import \{ JustifiedGallery \} from ("[^"]+");\s*window\.JustifiedGallery = JustifiedGallery;\s*document\.dispatchEvent\(new Event\('hexo:gallery:ready'\)\);<\/script>/g;

hexo.extend.filter.register('after_render:html', html => html.replace(galleryModule,
    '<script>addEventListener(\'load\',function(){import($1).then(function(m){'
    + 'window.JustifiedGallery=m.JustifiedGallery;document.dispatchEvent(new Event(\'hexo:gallery:ready\'));});});</script>'));
