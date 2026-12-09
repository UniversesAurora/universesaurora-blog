/* global hexo */
'use strict';

// The theme links the stylesheets of a few plugins in <head>, where the browser waits for them
// before it draws the page. They only style things that show up later (the cookie notice) or
// only on some pages (image galleries), and they come from jsDelivr, which takes about 0.6 s from
// mainland China. Load them without holding up the page: as print stylesheets, switched to all
// media once loaded.

const plugins = ['cookieconsent', 'justified-gallery'];
const pattern = new RegExp(
    `<link rel="stylesheet" href="([^"]*/(?:${plugins.join('|')})@[^"]*)"([^>]*)>`, 'g');

hexo.extend.filter.register('after_render:html', html => html.replace(pattern,
    '<link rel="stylesheet" href="$1"$2 media="print" onload="this.media=\'all\'">'
    + '<noscript><link rel="stylesheet" href="$1"></noscript>'));
