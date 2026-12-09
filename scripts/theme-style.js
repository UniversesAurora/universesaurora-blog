/* global hexo */
'use strict';

// Customizes the look of the Icarus theme without editing its files in node_modules:
//   styles/variables.styl  theme and Bulma variables (colors, fonts, breakpoints, sizes)
//   source/css/custom.styl extra style rules, built to /css/custom.css
// and loads the web fonts that the variables name.

const path = require('path');

// Compile every Stylus stylesheet (the theme's included) with our variables defined first.
const variables = path.join(hexo.base_dir, 'styles', 'variables.styl');
hexo.extend.filter.register('stylus:renderer', style => {
    style.import(variables);
});

// Web fonts, from Google Fonts and npmmirror (both fast in mainland China).
// Source Serif 4 stands in for Anthropic Serif, which isn't licensed for use elsewhere. Both it and
// Roboto Mono (code) are variable fonts, loaded with weights 400 to 700 (and Source Serif's
// optical size axis). Source Han Serif (syst) covers the Chinese that Zhuque Fangsong lacks.
const fonts = [
    'https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,400..700;1,8..60,400..700&family=Roboto+Mono:ital,wght@0,400..700;1,400..700&display=swap',
    'https://registry.npmmirror.com/@chinese-fonts/zqfs/3.0.0/files/dist/ZhuqueFangsong-Regular/result.css',
    'https://registry.npmmirror.com/@chinese-fonts/hqzmt/3.0.0/files/dist/Hangeuljaemin4-Regular/result.css',
    'https://registry.npmmirror.com/@chinese-fonts/syst/3.0.0/files/dist/SourceHanSerifCN/result.css'
];

// The font stylesheets load without holding up the page (as print stylesheets, switched to all
// media once loaded): the page shows in system fonts first and switches when the web fonts arrive.
// Safari otherwise keeps the screen blank until the fonts of the visible text have downloaded,
// which behind a slow proxy took 15 to 20 seconds on an iPad.
const root = hexo.config.root || '/';
hexo.extend.injector.register('head_end', [
    ...fonts.map(href => `<link rel="stylesheet" href="${href}" media="print" onload="this.media='all'">`
        + `<noscript><link rel="stylesheet" href="${href}"></noscript>`),
    `<link rel="stylesheet" href="${root}css/custom.css">`
].join(''));

// The theme links Google Fonts for its own fonts (Ubuntu and Source Code Pro), which the variables
// above replace. Drop that link so the browser doesn't download them for nothing.
const themeFonts = /<link data-variant rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/[^"]*">/g;
hexo.extend.filter.register('after_render:html', html => html.replace(themeFonts, ''));
