import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { lookup, type Dict } from './lookup.ts';
import { cancelQuestion, subscriptionSentence } from '../utils/subscription.ts';

const LANG_DIR = new URL('./lang/', import.meta.url);
const DICTS: Array<[string, Dict]> = readdirSync(LANG_DIR)
  .filter((file) => file.endsWith('.json'))
  .map((file) => [file.slice(0, -5), JSON.parse(readFileSync(new URL(file, LANG_DIR), 'utf8')) as Dict]);

describe('lookup', () => {
  it('writes a whole date the way the language does', () => {
    const dict: Dict = { 'Your subscription renews on {d}.': 'Dein Abo verlängert sich am {d}.', '{n} December {n}': '{n#1}. Dezember {n#2}' };
    assert.equal(lookup(dict, 'de', 'Your subscription renews on December 27, 2026.'), 'Dein Abo verlängert sich am 27. Dezember 2026.');
    assert.equal(lookup(dict, 'de', 'December 27, 2026'), '27. Dezember 2026');
    assert.equal(lookup(dict, 'de', 'Your subscription renews on March 27, 2026.'), null, 'a month that is not in the dictionary leaves the text in English');
    assert.equal(lookup(dict, 'de', 'It ended on December 27, 2026.'), null);
  });

  it('what a subscription costs and when is said in every language', () => {
    for (const [lang, dict] of DICTS) {
      for (const inTrial of [true, false]) {
        for (const nextBillingDate of ['2027-01-05T12:00:00.000Z', null]) {
          const info = { managed: true, nextBillingDate, inTrial, cancelScheduled: false };
          for (const text of [subscriptionSentence(info), subscriptionSentence({ ...info, cancelScheduled: true }), cancelQuestion(info)]) {
            const said = lookup(dict, lang, text);
            assert.ok(said, `${lang}: ${text}`);
            assert.doesNotMatch(said, /\{|January/, `${lang}: ${said}`);
            if (nextBillingDate) assert.match(said, /2027/, `${lang}: ${said}`);
          }
        }
      }
    }
  });
});
