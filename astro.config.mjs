// @ts-check
import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { callouts } from './src/lib/markdown/callouts.ts';
import { headings } from './src/lib/markdown/headings.ts';
import { math } from './src/lib/markdown/math.ts';
import { figures } from './src/lib/markdown/figures.ts';
import { exif } from './src/lib/markdown/exif.ts';
import { tables } from './src/lib/markdown/tables.ts';
import { sidenotes } from './src/lib/markdown/sidenotes.ts';
import { initial } from './src/lib/markdown/initial.ts';
import { anchors } from './src/lib/markdown/anchors.ts';
import { codeTransformers } from './src/lib/markdown/code.ts';
import { paperLight, paperDark } from './src/lib/markdown/shiki-themes.ts';
import siteFonts from './src/lib/fonts/integration.ts';
import imageSizes from './src/lib/image-sizes.ts';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: 'https://fusionphoenix.org',
  trailingSlash: 'always',
  integrations: [siteFonts(), imageSizes()],
  build: {
    // The CSS is small: put it in each page instead of making the browser fetch a file.
    inlineStylesheets: 'always',
  },
  image: {
    // Images in posts get several sizes, so phones download small ones.
    layout: 'constrained',
    // Remote images from these sites are fetched at build time and served from here like local
    // ones. Only the test pages (drafts) use them: Pixabay's photos, and sample photos from many
    // cameras (with their EXIF) from the metadata-extractor project. Posts keep theirs in their folders.
    domains: ['cdn.pixabay.com', 'raw.githubusercontent.com'],
  },
  markdown: {
    processor: satteri({
      mdastPlugins: [headings, callouts],
      hastPlugins: [math, exif, figures, tables, sidenotes, initial, anchors],
      features: {
        gfm: { footnotes: { label: '注释' } },
        math: true,
        directive: true,
        superscript: true,
        subscript: true,
        definitionList: true,
        attributes: true,
        smartPunctuation: false,
      },
    }),
    shikiConfig: {
      themes: { light: paperLight, dark: paperDark },
      // Write both themes as CSS variables; base.css picks the one matching the page.
      defaultColor: false,
      transformers: codeTransformers,
    },
  },
});
