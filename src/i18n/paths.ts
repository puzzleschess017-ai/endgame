// One address per language: English at the root (/woodpecker), every other language below its code
// (/ru/woodpecker, /sr/endgames/lucena-position). Search engines then see each language as its own page, linked
// together with hreflang (server/seo.ts). Used by the browser and the server alike.

export const LOCALIZED_LANGS = ['ru', 'hi', 'es', 'de', 'ja', 'zh', 'fr', 'pt', 'sr', 'tr', 'fa'] as const;
export type LocalizedLang = (typeof LOCALIZED_LANGS)[number];
export type SiteLang = 'en' | LocalizedLang;

/** The locale for dates in each language (Serbian is written in Latin letters on this site). */
export const DATE_LOCALES: Record<SiteLang, string> = {
  en: 'en-GB', ru: 'ru-RU', hi: 'hi-IN', es: 'es-ES', de: 'de-DE', ja: 'ja-JP', zh: 'zh-CN',
  fr: 'fr-FR', pt: 'pt-PT', sr: 'sr-Latn-RS', tr: 'tr-TR', fa: 'fa-IR',
};

export function isLocalizedLang(code: string): code is LocalizedLang {
  return (LOCALIZED_LANGS as readonly string[]).includes(code);
}

/** "/ru/woodpecker" → ru and "/woodpecker"; "/ru" → ru and "/"; "/woodpecker" → en and "/woodpecker". */
export function splitLangPath(pathname: string): { lang: SiteLang; path: string } {
  const match = /^\/([a-z]{2})(?=\/|$)(.*)$/.exec(pathname);
  if (match && isLocalizedLang(match[1])) return { lang: match[1], path: match[2] || '/' };
  return { lang: 'en', path: pathname || '/' };
}

/** The address of a page in a language: "/woodpecker" in ru is "/ru/woodpecker", Home in ru is "/ru". */
export function localizedPath(lang: SiteLang, path: string): string {
  if (lang === 'en') return path;
  return path === '/' ? `/${lang}` : `/${lang}${path}`;
}

// Pages that exist in English only: their text is mostly not translated (prices, the legal pages), new
// every day (the archive) or private to a visitor (sign-in, statistics). The server sends /ru/pricing to /pricing.
const ENGLISH_ONLY = new Set([
  '/pricing', '/about', '/privacy', '/terms', '/refunds', '/contact', '/daily/archive',
  '/login', '/statistics', '/badges', '/levels', '/review', '/unsubscribe', '/gift',
]);

/** True for a page that has an address in every language: not the daily archive nor an annotated champion's game. */
export function isTranslatedPath(path: string): boolean {
  return !ENGLISH_ONLY.has(path) && !path.startsWith('/gift/') && !/^\/daily\/\d{4}-\d{2}-\d{2}$/.test(path) && !/^\/world-champions\/[^/]+\/./.test(path);
}

/** The page's own path, without the language: what the app uses to pick the page. */
export function appPathname(): string {
  if (typeof window === 'undefined') return '/';
  return splitLangPath(window.location.pathname).path;
}

/** The language in the address of this page, if it has one. */
export function urlLang(): SiteLang | null {
  if (typeof window === 'undefined') return null;
  const { lang } = splitLangPath(window.location.pathname);
  return lang === 'en' ? null : lang;
}

// Addresses that are not pages: they are never given a language. /auth/... is the Lichess sign-in, which the server
// answers itself; with a language in front it would reach the app instead and land on Home.
const NOT_PAGES = /^\/(?:api|assets|pieces|sounds|welcome|fonts)\/|^\/auth(?:\/|$)|\.[a-z0-9]+$/i;

/** A link of the site in a language: "/woodpecker?x=1" in ru is "/ru/woodpecker?x=1"; files, the API and sign-in stay. */
export function localizedHref(lang: SiteLang, href: string): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  const path = href.split(/(?=[?#])/, 1)[0];
  if (NOT_PAGES.test(path) || splitLangPath(path).lang !== 'en') return href;
  return localizedPath(lang, path) + href.slice(path.length);
}
