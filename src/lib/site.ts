// Site-wide facts used by the layout, the feed and the pages.
export const SITE = {
  title: '浮枕星海',
  author: '浮枕',
  /**
   * A kernel address (x86-64, 4-level paging: canonical, in the upper half, 16-byte aligned):
   * ffff, then ed7 (3799), then 6d6e 6795 (浮枕 in UTF-16), then a 0 for the alignment.
   */
  motto: 'Kernel panic at 0xffffed76d6e67950',
  /** Where the author lives, under the name on the about page (Japanese). */
  place: '中央図書館断絶の壁分室',
  founded: new Date('2022-05-28T16:51:00+08:00'),
  /** Footer epigraph (Japanese). */
  epigraph: '世界は、あなたのスキで目覚め、変わってゆくものなのですから……',
  /** Used where a page has no description of its own: search results, feeds, the share card. */
  get description() { return this.epigraph; },
  /** Licences, by kind (the about page says what each allows; others' work keeps its own). The
   *  text's is also the post's in its structured data. */
  license: { name: 'CC BY-NC-SA 4.0', url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans' },
  /** The author's own photos and videos: shared as they are, not altered. */
  photoLicense: { name: 'CC BY-NC-ND 4.0', url: 'https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hans' },
  /** The author's own code in posts. */
  codeLicense: { name: 'MIT', url: 'https://opensource.org/license/mit' },
  /** Where the licences are explained. */
  licensePage: '/about/#授权',
  mastodon: 'https://mastodon.social/@universesaurora',
  /** Cloudflare Web Analytics site token (public: it is in every page). */
  analytics: '4d3e356a5dac4d9fb2777c9d2540579b',
  /** Only this host loads analytics, so previews and local builds are not counted. */
  host: 'fusionphoenix.org',
  /** Built for next.fusionphoenix.org (PREVIEW=1): kept out of search engines. */
  preview: Boolean(process.env.PREVIEW),
  social: [
    { name: 'Twitter', url: 'https://x.com/universesaurora' },
    // rel="me" lets Mastodon verify that this site is the author's.
    { name: 'Mastodon', url: 'https://mastodon.social/@universesaurora', rel: 'me' },
    { name: 'Bluesky', url: 'https://bsky.app/profile/universesaurora.bsky.social' },
    { name: 'Telegram', url: 'https://t.me/universesaurora' },
    { name: 'GitHub', url: 'https://github.com/UniversesAurora' },
    { name: 'Mail', url: 'mailto:universesaurora@gmail.com' },
  ] as { name: string; url: string; rel?: string }[],
  giscus: {
    repo: 'UniversesAurora/universesaurora-blog',
    repoId: 'R_kgDOHY6new',
    category: 'Announcements',
    categoryId: 'DIC_kwDOHY6ne84DNE0Q',
  },
} as const;
