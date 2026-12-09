/* global hexo */
'use strict';

// Lets Mastodon verify that this site belongs to the profile (the green check mark next to the
// website link on https://mastodon.social/@universesaurora).
hexo.extend.injector.register(
    'head_end',
    '<link rel="me" href="https://mastodon.social/@universesaurora">',
    'home'
);
