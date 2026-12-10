/* global hexo */
'use strict';

// The theme links the stylesheet of the photo grid plugin (Justified Gallery) in <head>, where the
// browser waits for it before it draws the page. Only a few pages have a photo grid, and the file
// comes from jsDelivr, which takes about 0.6 s from mainland China. Load it without holding up the
// page: as a print stylesheet, switched to all media once loaded.

const plugins = ['justified-gallery'];
const pattern = new RegExp(
    `<link rel="stylesheet" href="([^"]*/(?:${plugins.join('|')})@[^"]*)"([^>]*)>`, 'g');

hexo.extend.filter.register('after_render:html', html => html.replace(pattern,
    '<link rel="stylesheet" href="$1"$2 media="print" onload="this.media=\'all\'">'
    + '<noscript><link rel="stylesheet" href="$1"></noscript>'));
