// Interface language. The site is made of normal page loads, so the choice is saved in this browser and the page
// reloads when it changes: every string is then looked up once, with no state to pass around.
// Keys are the English texts themselves; a text without a translation shows in English.
import { DICTIONARY } from './dictionary';
import { localizedPath, splitLangPath } from './paths.ts';

export const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', short: 'EN' },
  { code: 'ru', name: 'Russian', native: 'Русский', short: 'RU' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', short: 'HI' },
  { code: 'es', name: 'Spanish', native: 'Español', short: 'ES' },
  { code: 'de', name: 'German', native: 'Deutsch', short: 'DE' },
  { code: 'ja', name: 'Japanese', native: '日本語', short: 'JA' },
  { code: 'zh', name: 'Chinese', native: '中文', short: 'ZH' },
  { code: 'fr', name: 'French', native: 'Français', short: 'FR' },
  { code: 'pt', name: 'Portuguese', native: 'Português', short: 'PT' },
  { code: 'sr', name: 'Serbian', native: 'Srpski', short: 'SR' },
  { code: 'tr', name: 'Turkish', native: 'Türkçe', short: 'TR' },
  { code: 'fa', name: 'Persian', native: 'فارسی', short: 'FA' },
] as const;

export type LangCode = (typeof LANGUAGES)[number]['code'];

export const LANG_STORAGE_KEY = 'ctg_lang_v1';

function isLang(x: unknown): x is LangCode {
  return LANGUAGES.some((l) => l.code === x);
}

function detect(): LangCode {
  if (typeof window === 'undefined') return 'en';
  // An address in a language (/ru/woodpecker) shows that language, and remembers it.
  const fromUrl = splitLangPath(window.location.pathname).lang;
  if (fromUrl !== 'en') {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, fromUrl);
    } catch {
      // ignore storage errors
    }
    return fromUrl;
  }
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export const currentLang: LangCode = detect();

/** The locale for dates in the chosen language (Serbian is written in Latin letters on this site). */
const DATE_LOCALES: Record<LangCode, string> = {
  en: 'en-GB', ru: 'ru-RU', hi: 'hi-IN', es: 'es-ES', de: 'de-DE', ja: 'ja-JP', zh: 'zh-CN',
  fr: 'fr-FR', pt: 'pt-PT', sr: 'sr-Latn-RS', tr: 'tr-TR', fa: 'fa-IR',
};
export const dateLocale: string = DATE_LOCALES[currentLang];

/** Languages written from right to left. */
export const RTL_LANGS: readonly string[] = ['fa'];

if (typeof document !== 'undefined') {
  document.documentElement.lang = currentLang;
  document.documentElement.dir = RTL_LANGS.includes(currentLang) ? 'rtl' : 'ltr';
}

// Someone who chose a language and opens an English address sees that language: the address follows, so every page
// they see has the address of its language.
if (typeof window !== 'undefined' && currentLang !== 'en') {
  const { lang, path } = splitLangPath(window.location.pathname);
  if (lang === 'en') window.history.replaceState(window.history.state, '', localizedPath(currentLang, path) + window.location.search + window.location.hash);
}

/** Translate an English text into the chosen language. */
export function tr(text: string): string {
  if (currentLang === 'en') return text;
  return DICTIONARY[text]?.[currentLang] ?? text;
}

export function setLang(code: LangCode): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, code);
  } catch {
    // ignore storage errors
  }
  // The same page at the address of the new language.
  const { path } = splitLangPath(window.location.pathname);
  window.location.assign(localizedPath(code, path) + window.location.search + window.location.hash);
}
