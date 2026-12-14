// IndexNow: the site tells Bing (and Yandex, Seznam, Naver…, which share the protocol) which pages are new or changed,
// instead of waiting for their crawlers. The key is public by design: it is served at /<key>.txt to prove the site
// sends the list. See https://www.indexnow.org.
import { archivePath, utcDay } from '../src/utils/dailyArchive.ts';
import { sitemapXml } from './seo.ts';

export const INDEXNOW_KEY = '35514948b03501f43b27673ddc2e5d63';
const ENDPOINT = 'https://api.indexnow.org/indexnow';

/** Every address in the sitemap (all pages in all languages). */
export function allUrls(siteUrl: string, now: Date = new Date()): string[] {
  return [...sitemapXml(siteUrl, now).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
}

/** What changes at midnight UTC: the daily puzzle page in every language, the archive index and yesterday's archive page. */
export function dailyUrls(siteUrl: string, now: Date = new Date()): string[] {
  const today = utcDay(now);
  const xml = sitemapXml(siteUrl, now);
  const changed = [...xml.matchAll(/<url>\s*<loc>(.*?)<\/loc>\s*<lastmod>(.*?)<\/lastmod>/g)].filter((m) => m[2] === today).map((m) => m[1]);
  const yesterday = utcDay(new Date(now.getTime() - 86_400_000));
  const archived = siteUrl + archivePath(yesterday);
  return [...new Set([...changed, ...(xml.includes(`<loc>${archived}</loc>`) ? [archived] : [])])];
}

/** The JSON body IndexNow expects. */
export function indexNowBody(siteUrl: string, urls: string[]) {
  const host = new URL(siteUrl).host;
  return { host, key: INDEXNOW_KEY, keyLocation: `${siteUrl}/${INDEXNOW_KEY}.txt`, urlList: urls.slice(0, 10_000) };
}

/** Sends the list; never throws (a failed ping only means the crawler finds the pages a bit later). */
export async function submitIndexNow(siteUrl: string, urls: string[], doFetch: typeof fetch = fetch): Promise<number | null> {
  if (urls.length === 0) return null;
  try {
    const response = await doFetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(indexNowBody(siteUrl, urls)),
    });
    return response.status;
  } catch {
    return null;
  }
}

/** Only a real, public address is worth announcing (not localhost or a preview). */
export function isPublicSite(siteUrl: string): boolean {
  try {
    const { hostname, protocol } = new URL(siteUrl);
    return protocol === 'https:' && hostname.includes('.') && !/localhost|onrender\.com$/.test(hostname);
  } catch {
    return false;
  }
}
