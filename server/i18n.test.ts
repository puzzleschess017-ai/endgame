import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { translateHtml } from './i18n.ts';
import { contentFor } from './prerender.ts';

describe('server translation', () => {
  it('translates the text of a page and gives its links the language address', () => {
    const html = translateHtml(contentFor('/woodpecker')!, 'sr');
    assert.ok(html.includes('Woodpecker metod'), 'translated text');
    assert.ok(html.includes('href="/sr/daily"'), 'a page link gets the language');
    assert.doesNotMatch(html, /href="\/(?:daily|streak)"/);
  });
  it('leaves English as it is', () => {
    const english = contentFor('/woodpecker')!;
    assert.equal(translateHtml(english, 'en'), english);
  });
});
