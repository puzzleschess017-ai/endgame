import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { onStep, stepBack, stepTo, swapStep } from './pageSteps.ts';

/** A browser with nothing but an address and its history. */
function fakeWindow(address: string) {
  const entries: Array<{ address: string; state: unknown }> = [{ address, state: null }];
  let at = 0;
  const listeners = new Set<() => void>();
  return {
    location: {
      get pathname() {
        return entries[at].address.split('?')[0];
      },
    },
    history: {
      get state() {
        return entries[at].state;
      },
      pushState(state: unknown, _: string, to: string) {
        entries.splice(at + 1, Infinity, { address: to, state });
        at += 1;
      },
      replaceState(state: unknown, _: string, to: string) {
        entries[at] = { address: to, state };
      },
      go(by: number) {
        at += by;
        listeners.forEach((run) => run());
      },
    },
    addEventListener: (_: string, run: () => void) => listeners.add(run),
    removeEventListener: (_: string, run: () => void) => listeners.delete(run),
    addresses: () => entries.map((e) => e.address),
    here: () => entries[at].address,
  };
}

let page: ReturnType<typeof fakeWindow>;
const before = (globalThis as { window?: unknown }).window;
const open = (address: string) => {
  page = fakeWindow(address);
  (globalThis as { window?: unknown }).window = page;
};
beforeEach(() => open('/opening-trainer'));
afterEach(() => {
  (globalThis as { window?: unknown }).window = before;
});

test('a button goes back over the steps, one or two at a time, as the Back button does', () => {
  let shown = 0;
  const stop = onStep(() => (shown += 1));
  stepTo('opening=a', '');
  stepTo('opening=a&line=1', 'opening=a');
  assert.deepEqual(page.addresses(), ['/opening-trainer', '/opening-trainer?opening=a', '/opening-trainer?opening=a&line=1']);
  // The next line takes the place of this one.
  swapStep('opening=a&line=2');
  assert.equal(page.addresses().length, 3);
  assert.equal(stepBack('opening=a'), true);
  assert.equal(page.here(), '/opening-trainer?opening=a');
  page.history.go(1);
  assert.equal(stepBack(''), true);
  assert.equal(page.here(), '/opening-trainer');
  assert.equal(shown, 3);
  stop();
  page.history.go(1);
  assert.equal(shown, 3);
});

test('without the step before it the address changes and nothing is left behind', () => {
  // Straight from a lesson.
  open('/opening-trainer?opening=a');
  assert.equal(stepBack(''), false);
  assert.deepEqual(page.addresses(), ['/opening-trainer']);
  // From the lines due today to one of another opening, then to the lines of that one, then to all the openings.
  open('/opening-trainer');
  stepTo('opening=a&line=1', '');
  swapStep('opening=b&line=1');
  assert.equal(stepBack('opening=b'), false);
  assert.deepEqual(page.addresses(), ['/opening-trainer', '/opening-trainer?opening=b']);
  assert.equal(stepBack(''), true);
  assert.equal(page.here(), '/opening-trainer');
});
