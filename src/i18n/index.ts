// Interface language. The site is made of normal page loads, so the choice is saved in this browser and the page
// reloads when it changes: every string is then looked up once, with no state to pass around.
// Keys are the English texts themselves; a text without a translation shows in English.
import { DICTIONARY } from './dictionary';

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
] as const;

export type LangCode = (typeof LANGUAGES)[number]['code'];

export const LANG_STORAGE_KEY = 'ctg_lang_v1';

function isLang(x: unknown): x is LangCode {
  return LANGUAGES.some((l) => l.code === x);
}

function detect(): LangCode {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export const currentLang: LangCode = detect();

if (typeof document !== 'undefined') document.documentElement.lang = currentLang;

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
  window.location.reload();
}
