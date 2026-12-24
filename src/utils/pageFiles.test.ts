import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pageEntry, parsePageFiles, sparing } from './pageFiles.ts';

const LIST = 'assets/a-1.js assets/b-2.js assets/c-3.js|/streak 0 1|/tactics 1|!/world-champions 1 2';

describe('the files of the other pages', () => {
  it('are read from what the server wrote', () => {
    assert.deepEqual(parsePageFiles(LIST), [
      { path: '/streak', ahead: true, files: ['assets/a-1.js', 'assets/b-2.js'] },
      { path: '/tactics', ahead: true, files: ['assets/b-2.js'] },
      { path: '/world-champions', ahead: false, files: ['assets/b-2.js', 'assets/c-3.js'] },
    ]);
    for (const nothing of [undefined, null, '', 'assets/a-1.js']) assert.deepEqual(parsePageFiles(nothing), []);
  });
  it('only plain script files of the site', () => {
    assert.deepEqual(parsePageFiles('assets/a.js x"y.js https://evil.example/a.js?b|/streak 0 1 2 9|streak 0')[0].files, ['assets/a.js']);
  });
  it('are found for a lesson, and in another language', () => {
    const entries = parsePageFiles(LIST);
    assert.equal(pageEntry(entries, '/tactics/fork')?.path, '/tactics');
    assert.equal(pageEntry(entries, '/ru/streak/')?.path, '/streak');
    assert.equal(pageEntry(entries, '/'), undefined);
    assert.equal(pageEntry(entries, '/api/premium'), undefined);
  });
  it('are not fetched ahead on a slow or a saved connection', () => {
    assert.equal(sparing(undefined), false);
    assert.equal(sparing({ effectiveType: '4g', downlink: 7.2 }), false);
    assert.equal(sparing({ effectiveType: '4g', downlink: 1.1 }), true);
    assert.equal(sparing({ effectiveType: '3g', downlink: 2 }), true);
    assert.equal(sparing({ saveData: true }), true);
  });
});
