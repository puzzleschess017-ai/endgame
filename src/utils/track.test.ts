import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isTrainingPath, sourceOf } from './track.ts';

const CHROME = 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131 Safari/537.36';
const IG_APP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 357.0.0';

describe('sourceOf', () => {
  it('reads utm_source first', () => {
    assert.equal(sourceOf('?utm_source=instagram', '', CHROME, 'chesstacticsguide.com'), 'instagram');
    assert.equal(sourceOf('?utm_source=ig', '', CHROME, 'chesstacticsguide.com'), 'instagram');
    assert.equal(sourceOf('?utm_source=youtube', 'https://www.google.com/', CHROME, 'chesstacticsguide.com'), 'youtube');
    assert.equal(sourceOf('?utm_source=newsletter', '', CHROME, 'chesstacticsguide.com'), 'other');
  });
  it('knows the Instagram and TikTok in-app browsers without a referrer', () => {
    assert.equal(sourceOf('', '', IG_APP, 'chesstacticsguide.com'), 'instagram');
    assert.equal(sourceOf('', '', 'Mozilla/5.0 ... musical_ly_37.0', 'chesstacticsguide.com'), 'tiktok');
  });
  it('falls back to the referrer', () => {
    assert.equal(sourceOf('', 'https://l.instagram.com/?u=x', CHROME, 'chesstacticsguide.com'), 'instagram');
    assert.equal(sourceOf('', 'https://www.google.de/', CHROME, 'chesstacticsguide.com'), 'google');
    assert.equal(sourceOf('', 'https://m.youtube.com/', CHROME, 'chesstacticsguide.com'), 'youtube');
    assert.equal(sourceOf('', 'https://reddit.com/r/chess', CHROME, 'chesstacticsguide.com'), 'other');
    assert.equal(sourceOf('', '', CHROME, 'chesstacticsguide.com'), 'direct');
    assert.equal(sourceOf('', 'https://www.chesstacticsguide.com/', CHROME, 'chesstacticsguide.com'), 'direct');
  });
});

describe('isTrainingPath', () => {
  it('the training modes', () => {
    for (const path of ['/woodpecker', '/streak', '/survival', '/coordinates', '/blindfold', '/blindfold/daily', '/daily', '/daily/2026-12-07', '/streak/']) {
      assert.equal(isTrainingPath(path), true, path);
    }
  });
  it('not the other pages', () => {
    for (const path of ['/', '/statistics', '/pricing', '/endgames', '/streaks', '/levels', '/admin']) {
      assert.equal(isTrainingPath(path), false, path);
    }
  });
});

describe('the owner is not counted', () => {
  it('remembers on this device that counting is off', async () => {
    const store = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    const { isCountingOff, setCountingOff } = await import('./track.ts');
    assert.equal(isCountingOff(), false);
    setCountingOff(true);
    assert.equal(isCountingOff(), true);
    setCountingOff(false);
    assert.equal(isCountingOff(), false);
  });
});
