import assert from 'node:assert/strict';
import { test } from 'node:test';

test('the title follows the page, also back on the one the browser loaded', async () => {
  const location = { pathname: '/' };
  const document = { title: 'Home of the server', querySelector: () => ({}) };
  Object.assign(globalThis, { window: { location }, document });
  try {
    const { setPageTitle } = await import('./pageTitle.ts');
    setPageTitle('Home of the app');
    assert.equal(document.title, 'Home of the server', 'the server knows better on the page it wrote');
    location.pathname = '/login';
    setPageTitle('Sign in');
    assert.equal(document.title, 'Sign in');
    // Signed in, and back on Home without loading the site again.
    location.pathname = '/';
    setPageTitle('Home of the app');
    assert.equal(document.title, 'Home of the server');
  } finally {
    Reflect.deleteProperty(globalThis, 'window');
    Reflect.deleteProperty(globalThis, 'document');
  }
});
