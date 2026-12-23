// The server's half of the translations: the page text it writes into the HTML of /ru/..., /sr/... is translated
// with the same dictionaries (src/i18n/lang/*.json and src/i18n/dictionary.ts) and the same rules (src/i18n/lookup.ts)
// as in the browser, so a search engine reads the page in its language before any JavaScript has run.
import fs from 'node:fs';
import { DICTIONARY } from '../src/i18n/dictionary.ts';
import { lookup, type Dict } from '../src/i18n/lookup.ts';
import { isTranslatedPath, localizedPath, splitLangPath, type SiteLang } from '../src/i18n/paths.ts';

const dicts = new Map<string, Dict>();

/** The dictionary of a language, read once. */
export function dictFor(lang: string): Dict {
  let dict = dicts.get(lang);
  if (!dict) {
    let big: Dict = {};
    try {
      big = JSON.parse(fs.readFileSync(new URL(`../src/i18n/lang/${lang}.json`, import.meta.url), 'utf8')) as Dict;
    } catch {
      big = {};
    }
    const small: Dict = {};
    for (const [key, values] of Object.entries(DICTIONARY)) if (values[lang]) small[key] = values[lang];
    dict = { ...big, ...small };
    dicts.set(lang, dict);
  }
  return dict;
}

export function translator(lang: SiteLang): (text: string) => string | null {
  if (lang === 'en') return () => null;
  const dict = dictFor(lang);
  return (text) => lookup(dict, lang, text);
}

const decode = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
const encode = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Links that are not pages (files, the API) keep their address.
const NOT_PAGES = /^\/(?:api|assets|pieces|covers|sounds|welcome|fonts|ebooks)\/|\.[a-z0-9]+$/i;

/**
 * The page text in a language: every text between tags that the dictionary knows is replaced (the rest stays
 * English), and every link to a page that exists in the language gets the language's address.
 */
export function translateHtml(html: string, lang: SiteLang): string {
  if (lang === 'en') return html;
  const t = translator(lang);
  return html
    .replace(/(<style[\s\S]*?<\/style>)|>([^<]+)</g, (whole, style: string | undefined, text: string | undefined) => {
      if (style || text === undefined || !/[A-Za-z]{2}/.test(text)) return whole;
      const translated = t(decode(text));
      if (translated === null) return whole;
      const lead = text.match(/^\s*/)?.[0] ?? '';
      const trail = text.match(/\s*$/)?.[0] ?? '';
      return `>${lead}${encode(translated)}${trail}<`;
    })
    .replace(/href="(\/[^"]*)"/g, (whole, href: string) => {
      const path = href.split(/[?#]/, 1)[0];
      if (href.startsWith('//') || NOT_PAGES.test(path) || splitLangPath(path).lang !== 'en' || !isTranslatedPath(path)) return whole;
      return `href="${localizedPath(lang, path)}${href.slice(path.length)}"`;
    });
}
