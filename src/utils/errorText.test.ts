import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { errorText } from './errorText.ts';

test('our own messages are shown, those of the browser are not', () => {
  assert.equal(errorText(new Error('Sign in first.'), 'fallback'), 'Sign in first.');
  for (const err of [new TypeError('Failed to fetch'), new SyntaxError("Unexpected token '<'"), new DOMException('signal timed out', 'TimeoutError'), new Error(''), 'text', null, undefined]) {
    assert.equal(errorText(err, 'fallback'), 'fallback');
  }
});

test('no page shows the message of an unknown error as it is', () => {
  const src = fileURLToPath(new URL('..', import.meta.url));
  const files = (fs.readdirSync(src, { recursive: true }) as string[]).filter((file) => /\.tsx$/.test(file));
  assert.ok(files.length > 50);
  for (const file of files) assert.doesNotMatch(fs.readFileSync(path.join(src, file), 'utf8'), /instanceof Error \? \w+\.message/, file);
});
