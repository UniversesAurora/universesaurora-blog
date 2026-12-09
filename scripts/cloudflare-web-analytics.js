/* global hexo */
'use strict';

// Cloudflare Web Analytics (site: fusionphoenix.org), injected here rather than by Cloudflare's
// automatic setup so that it is part of the built pages. scripts/load-trackers-late.js makes it
// load after the page has finished loading.
hexo.extend.injector.register(
  'body_end',
  '<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{"token": "4d3e356a5dac4d9fb2777c9d2540579b"}\'></script>'
);
