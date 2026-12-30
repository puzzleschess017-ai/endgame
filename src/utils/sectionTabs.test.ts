import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sameSection, tabsOf } from './sectionTabs.ts';

test('the trainer and the theory of the same thing stand under the same two tabs, a lesson and the motifs under none', () => {
  assert.deepEqual(tabsOf('/endgames').map((tab) => tab.href), ['/endgame-trainer', '/endgames']);
  assert.deepEqual(tabsOf('/opening-trainer'), tabsOf('/openings'));
  for (const path of ['/endgames/lucena-position', '/tactics', '/tools']) assert.deepEqual(tabsOf(path), []);
  assert.ok(sameSection('/endgame-trainer', '/endgames') && sameSection('/openings', '/opening-trainer'));
  assert.ok(!sameSection('/endgames', '/openings') && !sameSection('/endgames', '/endgames') && !sameSection('/tools', '/tactics'));
});
