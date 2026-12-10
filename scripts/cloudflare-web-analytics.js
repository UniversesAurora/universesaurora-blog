/* global hexo */
'use strict';

// Cloudflare Web Analytics (site: fusionphoenix.org), started after the page has loaded by
// load-late.js. Keep Cloudflare's own insertion off (zone setting `rum`): its copy reports to
// /cdn-cgi/rum on this site, which answers 404, and stops this one from reporting.
hexo.extend.injector.register(
    'body_end',
    '<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{"token": "4d3e356a5dac4d9fb2777c9d2540579b"}\'></script>'
);
