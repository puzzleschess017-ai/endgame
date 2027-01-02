import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// Render installs with "bun install --frozen-lockfile": a package added or removed with npm alone stops the deploy.
test('bun.lock and package-lock.json name the same packages as package.json', () => {
  const wanted = JSON.parse(readFileSync('package.json', 'utf8'));
  const npm = JSON.parse(readFileSync('package-lock.json', 'utf8')).packages[''];
  // bun.lock is JSON with commas after the last item.
  const bun = JSON.parse(readFileSync('bun.lock', 'utf8').replace(/,(\s*[}\]])/g, '$1')).workspaces[''];
  for (const kind of ['dependencies', 'devDependencies']) {
    assert.deepEqual(npm[kind] ?? {}, wanted[kind] ?? {}, `package-lock.json, ${kind}`);
    assert.deepEqual(bun[kind] ?? {}, wanted[kind] ?? {}, `bun.lock, ${kind}`);
  }
});
