import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLOCK_PRESETS, flagged, formatClock, newClock, pause, press, resume, speedName, timeLeft } from './chessClock.ts';

test('the first tap starts the other side, then every tap stops one side and adds its seconds', () => {
  let c = newClock({ minutes: 3, increment: 2 });
  c = press(c, 1, 1000);
  assert.equal(c.turn, 0);
  assert.deepEqual(c.moves, [0, 0]);
  assert.equal(timeLeft(c, 0, 11_000), 170_000);
  assert.equal(timeLeft(c, 1, 11_000), 180_000);
  assert.equal(press(c, 1, 11_000), c, 'the side that waits can not press');
  c = press(c, 0, 11_000);
  assert.equal(timeLeft(c, 0, 99_000), 172_000);
  assert.deepEqual(c.moves, [1, 0]);
  assert.equal(c.turn, 1);
});

test('no time runs in a pause', () => {
  let c = pause(press(newClock({ minutes: 1, increment: 0 }), 0, 0), 5000);
  assert.equal(timeLeft(c, 1, 900_000), 55_000);
  assert.equal(press(c, 1, 900_000), c);
  c = resume(c, 1_000_000);
  assert.equal(timeLeft(c, 1, 1_010_000), 45_000);
  assert.equal(resume(newClock({ minutes: 1, increment: 0 }), 5).since, null, 'nothing to go on with before the first tap');
});

test('at zero the flag falls and nothing can be pressed', () => {
  const c = press(newClock({ minutes: 1, increment: 5 }), 0, 0);
  assert.equal(flagged(c, 59_999), null);
  assert.equal(flagged(c, 60_000), 1);
  assert.equal(press(c, 1, 60_001), c);
  assert.equal(timeLeft(c, 1, 99_999), 0);
});

test('the time as it is written', () => {
  assert.deepEqual([300_000, 299_001, 5_400_000, 60_000, 10_000, 9_940, 20, 0].map(formatClock), ['5:00', '5:00', '1:30:00', '1:00', '0:10', '10.0', '0.1', '0:00']);
});

test('the names of the presets', () => {
  assert.deepEqual(CLOCK_PRESETS.map(speedName), ['Bullet', 'Bullet', 'Blitz', 'Blitz', 'Blitz', 'Blitz', 'Rapid', 'Rapid', 'Rapid', 'Classical', 'Classical', 'Classical']);
});
