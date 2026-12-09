/* global hexo */
'use strict';

// Cloudflare Web Analytics (site: fusionphoenix.org).
// Injected at build time because the CI HTML minifier strips </body>,
// which prevents Cloudflare's edge auto-injection from working.
hexo.extend.injector.register(
  'body_end',
  '<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{"token": "4d3e356a5dac4d9fb2777c9d2540579b"}\'></script>'
);
