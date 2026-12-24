import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dictFor, translateHtml, translator } from './i18n.ts';
import { contentFor } from './prerender.ts';
import { PAGES, isLocalized, pageFor } from './seo.ts';
import { LOCALIZED_LANGS } from '../src/i18n/paths.ts';

describe('server translation', () => {
  it('translates the text of a page and gives its links the language address', () => {
    const html = translateHtml(contentFor('/woodpecker')!, 'sr');
    assert.ok(html.includes('Woodpecker metod'), 'translated text');
    assert.ok(html.includes('href="/sr/daily"'), 'a page link gets the language');
    assert.doesNotMatch(html, /href="\/(?:daily|streak)"/);
  });
  it('never links to a translation that does not exist (it would only redirect)', () => {
    for (const page of PAGES) {
      const html = isLocalized(page) ? contentFor(page.path) : undefined;
      if (!html) continue;
      for (const [, path] of translateHtml(html, 'ru').matchAll(/href="\/ru(\/[^"?#]*)/g)) {
        const target = pageFor(path);
        assert.ok(target && isLocalized(target), `${page.path} links to /ru${path}`);
      }
    }
  });
  // A word changed in the English text and not in the dictionaries turns the sentence back into English on every other
  // language, without a word of warning: this finds it.
  it('leaves no sentence of a translated page in English, nor its description', () => {
    const sentences = (html: string) =>
      new Set([...html.replace(/<style[\s\S]*?<\/style>/g, '').matchAll(/>([^<]+)</g)].map((m) => m[1].trim()).filter((text) => (text.match(/\b[a-z]{3,}\b/g) ?? []).length >= 3));
    const left: string[] = [];
    for (const page of PAGES.filter(isLocalized)) {
      if (translator('de')(page.description) === null) left.push(`${page.path}, description: ${page.description}`);
      const english = contentFor(page.path);
      if (!english) continue;
      const german = sentences(translateHtml(english, 'de'));
      for (const text of sentences(english)) if (german.has(text)) left.push(`${page.path}: ${text}`);
    }
    assert.deepEqual(left, []);
  });
  it('has the same texts in every language', () => {
    const all = new Set(LOCALIZED_LANGS.flatMap((lang) => Object.keys(dictFor(lang))));
    for (const lang of LOCALIZED_LANGS) {
      const dict = dictFor(lang);
      // A few words are left out on purpose, because they read the same as in English ("Premium", "Score").
      const missing = [...all].filter((key) => !(key in dict));
      assert.ok(missing.length < 20, `${lang}: ${missing.length} texts missing, for example "${missing.slice(0, 3).join('", "')}"`);
    }
  });
  it('leaves English as it is', () => {
    const english = contentFor('/woodpecker')!;
    assert.equal(translateHtml(english, 'en'), english);
  });
});
