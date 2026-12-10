/* global hexo */
'use strict';

// Cloudflare Web Analytics (site: fusionphoenix.org). Cloudflare's automatic insertion is off for
// this site, so the beacon is added here; load-late.js starts it after the page has loaded.
hexo.extend.injector.register(
    'body_end',
    '<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{"token": "4d3e356a5dac4d9fb2777c9d2540579b"}\'></script>'
);
