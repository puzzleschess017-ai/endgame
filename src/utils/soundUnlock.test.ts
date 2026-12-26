// A phone that allows sound only once a tap has ended (Safari on iPhone).
import assert from 'node:assert/strict';
import { test } from 'node:test';

let gesture = false;
let allowed = false;
const played: number[] = [];
class FakeContext {
  state = 'suspended';
  currentTime = 0;
  destination = {};
  async resume() {
    if (gesture) allowed = true;
    if (!allowed) throw new Error('NotAllowedError');
    this.state = 'running';
  }
  async suspend() {
    this.state = 'suspended';
  }
  private param = () => ({ setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  createGain() {
    return { gain: this.param(), connect() {} };
  }
  createOscillator() {
    return { type: '', frequency: this.param(), connect() {}, stop() {}, start: () => void played.push(1) };
  }
}
const handlers: Record<string, () => void> = {};
Object.assign(globalThis, {
  window: { AudioContext: FakeContext },
  document: { addEventListener: (name: string, run: () => void) => void (handlers[name] = run) },
});
const { playMoveSound, setSoundSettings } = await import('./sound.ts');
setSoundSettings({ style: 'electronic' });
const settle = (ms = 5) => new Promise((done) => setTimeout(done, ms));
const endTap = async () => {
  gesture = true;
  handlers.touchend();
  gesture = false;
  await settle();
};

test('an old sound from before the first tap is dropped, a fresh one from the start of the tap is heard', async () => {
  playMoveSound('move'); // the first move of the puzzle, from a timer
  await settle(750);
  assert.equal(played.length, 0);
  playMoveSound('move'); // the move of the player, as the finger comes down
  await settle();
  assert.equal(played.length, 0);
  await endTap();
  assert.equal(played.length, 1);
});

test('after that the sounds from timers are heard, also when the sound had gone to sleep', async () => {
  playMoveSound('move');
  assert.equal(played.length, 2);
  await settle(2600);
  playMoveSound('move');
  await settle();
  assert.equal(played.length, 3);
});
