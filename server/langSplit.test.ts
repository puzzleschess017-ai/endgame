import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, it } from 'node:test';
import { contentTest, splitDictionary } from './langSplit.ts';

const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');

describe('the two files of a language', () => {
  const dict = JSON.parse(fs.readFileSync(`${root}/src/i18n/lang/ru.json`, 'utf8')) as Record<string, string>;
  const { core, more } = splitDictionary(dict, contentTest(root));
  it('hold every text once', () => {
    assert.deepEqual({ ...core, ...more }, dict);
    assert.equal(Object.keys(core).length + Object.keys(more).length, Object.keys(dict).length);
  });
  it('the words of the menu and the training pages are in the first one, the lessons are not', () => {
    for (const key of ['Puzzles', 'Library', 'Log in', 'Sign up', 'Start', 'Page not found', 'Memorize the position']) assert.ok(core[key], key);
    const size = (d: Record<string, string>) => Object.entries(d).reduce((n, [k, v]) => n + k.length + v.length, 0);
    assert.ok(size(more) > size(dict) * 0.4, 'the lessons are a big part of the texts');
  });
});
