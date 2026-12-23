import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { translateHtml } from './i18n.ts';
import { contentFor } from './prerender.ts';
import { PAGES, isLocalized, pageFor } from './seo.ts';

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
  it('leaves English as it is', () => {
    const english = contentFor('/woodpecker')!;
    assert.equal(translateHtml(english, 'en'), english);
  });
});
