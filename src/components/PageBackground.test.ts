import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
const shell = readFileSync(new URL('./AppShell.tsx', import.meta.url), 'utf8');

test('the page gradient is a fixed layer, not a fixed background (that repaints the whole screen on scroll and hover)', () => {
  assert.doesNotMatch(css, /background-attachment:\s*fixed/);
  assert.match(css, /\.app-bg::before \{[^}]*position: fixed;[^}]*z-index: -1;[^}]*pointer-events: none;/);
  // Only <body> paints it: a second copy in the app shell would hide the layer behind its own background.
  assert.doesNotMatch(shell, /app-bg/);
});
