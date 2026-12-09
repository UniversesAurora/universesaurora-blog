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

// Web fonts. Google Fonts and npmmirror are both fast in mainland China.
// Source Serif 4 and JetBrains Mono stand in for Anthropic Serif and Anthropic Mono, which aren't
// licensed for use elsewhere. Both are variable fonts, loaded with weights 400 to 700 (and Source
// Serif's optical size axis).
const fonts = [
    'https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,400..700;1,8..60,400..700&family=JetBrains+Mono:ital,wght@0,400..700;1,400..700&family=Noto+Serif+SC&display=swap',
    'https://registry.npmmirror.com/@chinese-fonts/zqfs/3.0.0/files/dist/ZhuqueFangsong-Regular/result.css',
    'https://registry.npmmirror.com/@chinese-fonts/hqzmt/3.0.0/files/dist/Hangeuljaemin4-Regular/result.css',
    'https://registry.npmmirror.com/@chinese-fonts/syst/3.0.0/files/dist/SourceHanSerifCN/result.css'
];

const root = hexo.config.root || '/';
hexo.extend.injector.register('head_end', [
    ...fonts.map(href => `<link rel="stylesheet" href="${href}">`),
    `<link rel="stylesheet" href="${root}css/custom.css">`
].join(''));
