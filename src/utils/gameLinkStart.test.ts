import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { leaveGameLink, takeGameLink } from './gameLinkStart.ts';

beforeEach(() => {
  const map = new Map<string, string>();
  Object.assign(globalThis, { sessionStorage: { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) } });
});

test('the link typed on Home is read once, and only when it is one of a game', () => {
  leaveGameLink('https://lichess.org/q7ZvsdUF');
  assert.equal(takeGameLink(), 'https://lichess.org/q7ZvsdUF');
  assert.equal(takeGameLink(), '');
  leaveGameLink('https://example.com/');
  assert.equal(takeGameLink(), '');
});
