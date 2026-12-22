// Asking another site for something at build time: given 20 seconds, and asked again, three times
// in all, when there is no answer or the site says it is busy or broken (429, 5xx), so that one
// bad moment does not leave a post without a picture's size or a tweet. What still fails is told
// after the build by scripts/check-external.ts, which looks at the finished pages.
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';

// Where a site has both an IPv4 and an IPv6 address, Node gives each only half a second to answer
// and then reports a "10000ms" timeout. GitHub's servers have no IPv6, so half a second was all a
// slow site got. Set for the whole process: the fonts' downloads (fonts/fetch.ts) need it too.
setDefaultAutoSelectFamilyAttemptTimeout(5000);

const WAITS = [1000, 4000];

export async function get(url: string, headers: Record<string, string> = {}): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; blog-build/1.0)', ...headers }, signal: AbortSignal.timeout(20_000) });
      if (attempt >= WAITS.length || !(res.status === 429 || res.status >= 500)) return res;
      await res.body?.cancel();
    } catch (e) {
      if (attempt >= WAITS.length) throw e;
    }
    await new Promise((r) => setTimeout(r, WAITS[attempt]));
  }
}
