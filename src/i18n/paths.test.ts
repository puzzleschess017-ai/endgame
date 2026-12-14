import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localizedHref, localizedPath, splitLangPath } from './paths.ts';
import { lookup } from './lookup.ts';

test('a language address splits into the language and the page, and back', () => {
  assert.deepEqual(splitLangPath('/ru/woodpecker'), { lang: 'ru', path: '/woodpecker' });
  assert.deepEqual(splitLangPath('/sr'), { lang: 'sr', path: '/' });
  assert.deepEqual(splitLangPath('/woodpecker'), { lang: 'en', path: '/woodpecker' });
  // Not a language of the site: an ordinary path.
  assert.deepEqual(splitLangPath('/it/woodpecker'), { lang: 'en', path: '/it/woodpecker' });
  assert.equal(localizedPath('ru', '/woodpecker'), '/ru/woodpecker');
  assert.equal(localizedPath('ru', '/'), '/ru');
  assert.equal(localizedPath('en', '/woodpecker'), '/woodpecker');
});

test('a text that starts with the separator after a link is translated with the separator kept', () => {
  const dict = { 'Mate with a rook.': 'Мат ладьёй.' };
  assert.equal(lookup(dict, 'ru', ': Mate with a rook.'), ': Мат ладьёй.');
  assert.equal(lookup(dict, 'ru', ': Something else.'), null);
});

test('localizedHref gives pages the language but leaves sign-in, the API and files alone', () => {
  assert.equal(localizedHref('sr', '/woodpecker?x=1'), '/sr/woodpecker?x=1');
  assert.equal(localizedHref('sr', '/'), '/sr');
  assert.equal(localizedHref('sr', '/auth/lichess'), '/auth/lichess');
  assert.equal(localizedHref('zh', '/auth/lichess?next=%2Fwoodpecker'), '/auth/lichess?next=%2Fwoodpecker');
  assert.equal(localizedHref('ru', '/api/puzzles/daily'), '/api/puzzles/daily');
  assert.equal(localizedHref('ru', '/ebooks/book.pdf'), '/ebooks/book.pdf');
  assert.equal(localizedHref('ru', '/ru/woodpecker'), '/ru/woodpecker');
  assert.equal(localizedHref('ru', 'https://lichess.org/'), 'https://lichess.org/');
  assert.equal(localizedHref('en', '/woodpecker'), '/woodpecker');
});
