import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LESSONS, lessonPath } from '../src/theory/endgames.ts';
import { OPENING_LESSONS, openingPath } from '../src/theory/openings.ts';
import { TACTICS_LESSONS, tacticPath } from '../src/theory/tactics.ts';
import { contentFor } from './prerender.ts';
import { PREMIUM_MONTHLY_LABEL, PREMIUM_YEARLY_LABEL } from '../src/utils/premium.ts';
import fs from 'node:fs';
import { PAGES, escapeHtml, pageFor, renderPage } from './seo.ts';

const TEMPLATE = '<html><head><title>x</title></head><body><div id="root"></div></body></html>';

describe('theory pages written into the HTML', () => {
  it('a lesson page has its heading, every section heading and the text', () => {
    for (const lesson of LESSONS) {
      const html = contentFor(lessonPath(lesson.slug));
      assert.ok(html, lesson.slug);
      assert.ok(html.includes('<h1>'), lesson.slug);
      for (const section of lesson.sections) assert.ok(html.includes(`<h2>${section.heading.replace(/&/g, '&amp;')}</h2>`), `${lesson.slug}: ${section.heading}`);
      assert.ok(html.length > 1500, `${lesson.slug} is only ${html.length} characters`);
    }
  });
  it('every lesson of both collections links to the lessons it names as related', () => {
    for (const lesson of LESSONS) {
      const html = contentFor(lessonPath(lesson.slug))!;
      for (const slug of lesson.related) assert.ok(html.includes(`href="${lessonPath(slug)}"`), `${lesson.slug} -> ${slug}`);
    }
    for (const lesson of OPENING_LESSONS) {
      const html = contentFor(openingPath(lesson.slug))!;
      assert.ok(html.includes(`<h1>${lesson.title.replace(/&/g, '&amp;')}</h1>`), lesson.slug);
      for (const slug of lesson.related) assert.ok(html.includes(`href="${openingPath(slug)}"`), `${lesson.slug} -> ${slug}`);
    }
  });
  it('the index pages list every lesson as a link', () => {
    const endgames = contentFor('/endgames')!;
    for (const lesson of LESSONS) assert.ok(endgames.includes(`href="${lessonPath(lesson.slug)}"`), lesson.slug);
    const openings = contentFor('/openings/')!;
    for (const lesson of OPENING_LESSONS) assert.ok(openings.includes(`href="${openingPath(lesson.slug)}"`), lesson.slug);
    const tactics = contentFor('/tactics')!;
    for (const lesson of TACTICS_LESSONS) assert.ok(tactics.includes(`href="${tacticPath(lesson.slug)}"`), lesson.slug);
  });
  it('a tactics lesson has its text and links to the puzzle modes it trains', () => {
    for (const lesson of TACTICS_LESSONS) {
      const html = contentFor(tacticPath(lesson.slug))!;
      assert.ok(html.includes(`<h1>${escapeHtml(lesson.title)}</h1>`), lesson.slug);
      for (const section of lesson.sections) assert.ok(html.includes(`<h2>${escapeHtml(section.heading)}</h2>`), `${lesson.slug}: ${section.heading}`);
      for (const slug of lesson.related) assert.ok(html.includes(`href="${tacticPath(slug)}"`), `${lesson.slug} -> ${slug}`);
      assert.ok(html.includes('href="/streak"') && html.includes('href="/sprint"'), lesson.slug);
    }
  });
  it('personal pages and unknown lessons have no text of their own', () => {
    assert.equal(contentFor('/statistics'), undefined);
    assert.equal(contentFor('/login'), undefined);
    assert.equal(contentFor('/endgames/no-such-lesson'), undefined);
  });
  it('text is escaped, so a lesson can never write markup', () => {
    const html = contentFor('/endgames/stalemate-tricks')!;
    assert.ok(!/<script/i.test(html));
  });
  it('renderPage puts the text into the root element and keeps a "$" as it is', () => {
    const page = pageFor('/endgames/lucena-position');
    const out = renderPage(TEMPLATE, page, 'https://example.org', '<main>costs $4.99 and $&</main>');
    assert.ok(out.includes('<div id="root"><main>costs $4.99 and $&</main></div>'));
    assert.equal((out.match(/<div id="root">/g) ?? []).length, 1);
  });
  it('a page without text leaves the root element empty', () => {
    const out = renderPage(TEMPLATE, pageFor('/privacy'), 'https://example.org');
    assert.ok(out.includes('<div id="root"></div>'));
  });
});

describe('training pages written into the HTML', () => {
  const PATHS = ['/', '/woodpecker', '/streak', '/sprint', '/coordinates', '/blindfold', '/analysis', '/editor', '/pricing'];
  it('every training page has its own heading and text, not the text of the home page', () => {
    const seen = new Set<string>();
    for (const path of PATHS) {
      const html = contentFor(path);
      assert.ok(html, path);
      assert.equal((html.match(/<h1>/g) ?? []).length, 1, path);
      assert.ok(html.length > 600, `${path} is only ${html.length} characters`);
      const h1 = /<h1>(.*?)<\/h1>/.exec(html)![1];
      assert.ok(!seen.has(h1), `${path} repeats the heading ${h1}`);
      seen.add(h1);
    }
  });
  it('each page links to the other pages of the site, and no page links to the old Race or Play vs Computer', () => {
    for (const path of PATHS) {
      const html = contentFor(path)!;
      assert.ok(html.includes('href="/streak"') || path === '/streak', path);
      assert.ok(!html.includes('href="/play"'), path);
      assert.ok(!html.includes('/race'), path);
      assert.ok(!html.includes('Puzzle Race'), path);
    }
  });
  it('the home page has a link to start', () => {
    assert.ok(contentFor('/')!.includes('href="/woodpecker">Start training'));
  });
  it('the Pricing page has the prices and the table', () => {
    const pricing = contentFor('/pricing')!;
    assert.ok(pricing.includes(PREMIUM_MONTHLY_LABEL) && pricing.includes(PREMIUM_YEARLY_LABEL));
    assert.ok(pricing.includes('Premium Up to 9') || pricing.includes('Premium 9'), 'the table has the Premium limits');
  });
  it('every page that has text is a page of the sitemap', () => {
    for (const path of PATHS) assert.ok(pageFor(path)?.indexable, path);
  });
});

describe('no flash of the prerendered text', () => {
  // The text is for crawlers and visitors without JavaScript. A visitor with JavaScript would see it for a moment
  // before the app replaces it, so index.html hides it from the first paint, before the body is parsed.
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  it('index.html marks the page as running JavaScript and hides the prerendered text in the head', () => {
    const head = html.slice(0, html.indexOf('</head>'));
    assert.ok(head.includes("classList.add('js')"));
    assert.ok(head.includes('.js [data-prerendered]{display:none}'));
  });
  it('the prerendered text carries the attribute the rule hides, and the noscript list stays visible', () => {
    assert.ok(contentFor('/endgames')!.includes('<main data-prerendered'));
    const noscript = html.slice(html.indexOf('<noscript>'), html.indexOf('</noscript>'));
    assert.ok(!noscript.includes('data-prerendered'));
  });
});

describe('more text for the main pages', () => {
  it('names today\'s daily puzzle when the server knows it', () => {
    const html = contentFor('/daily', { day: '2026-12-03', side: 'Black' })!;
    // No date in the sentence, so it reads the same in every language (the dictionaries have it for White and Black).
    assert.match(html, /Today(&#39;|')s puzzle: Black to play and mate in 2\./);
    assert.ok(!contentFor('/daily')!.includes('Today'));
  });
  it('explains the Woodpecker method and Blindfold training under their own headings', () => {
    assert.match(contentFor('/woodpecker')!, /<h2>What is the Woodpecker method\?<\/h2>/);
    assert.match(contentFor('/blindfold/tactics')!, /<h2>How blindfold training works<\/h2>/);
    assert.match(contentFor('/about')!, /<h1>About Chess Tactics Guide<\/h1>/);
  });
  it('explains how Puzzle Streak works', () => {
    assert.match(contentFor('/streak')!, /<h2>How Puzzle Streak works<\/h2>/);
  });
});

describe('training pages share their text with the app', () => {
  it('writes the same heading the app shows (src/utils/pageText.ts) for every training page', async () => {
    const { TRAINING_TEXTS } = await import('../src/utils/pageText.ts');
    for (const [path, text] of Object.entries(TRAINING_TEXTS)) {
      const html = contentFor(path, { day: '2026-12-08', side: 'White' })!;
      assert.ok(html.includes(`<h1>${escapeHtml(text.h1)}</h1>`), path);
      for (const paragraph of text.paragraphs) assert.ok(html.includes(escapeHtml(paragraph)), `${path}: ${paragraph.slice(0, 30)}`);
    }
  });
});

describe('daily archive pages', () => {
  const entry = {
    day: '2026-12-06',
    id: 'abc12',
    rating: 1466,
    puzzle: { fen: '2Q3rk/3Q2p1/pp6/4p1NK/P2P1q2/8/6PP/8 b - - 0 44', side: 'Black' as const, opponentMove: 'Kxh5', solution: ['g6+', 'Kh6', 'Qh4#'] },
  };
  const now = new Date('2026-12-21T12:00:00Z');

  it('has how-to-solve steps, links to lessons and to other days, and the Lichess puzzle', () => {
    const html = contentFor('/daily/2026-12-06', undefined, entry, now);
    assert.ok(html);
    assert.ok(html.includes('<h2>How to solve a mate in 2</h2>'));
    assert.ok(html.includes('href="/guides/how-to-calculate"'));
    assert.ok(html.includes('href="https://lichess.org/training/abc12"'));
    assert.ok(html.includes('<h2>More daily puzzles</h2>'));
    assert.ok(html.includes('href="/daily/2026-12-20"'));
    assert.ok(!html.includes('href="/daily/2026-12-06"'), 'does not link to itself in the list');
  });

  it('names the tactic of a smothered mate with a queen sacrifice', () => {
    const html = contentFor('/daily/2026-12-06', undefined, { ...entry, puzzle: { fen: 'r5rk/6pp/7N/8/8/1Q6/6PP/6K1 w - - 0 1', side: 'White', opponentMove: 'Ra8', solution: ['Qg8+', 'Rxg8', 'Nf7#'] } }, now);
    assert.ok(html);
    assert.ok(html.includes('<h2>Tactics in this puzzle</h2>'));
    assert.ok(html.includes('href="/tactics/smothered-mate"'));
    assert.ok(html.includes('href="/tactics/attraction"'));
  });
});

it('every page of the site is linked from the text of another page', () => {
  const pages = PAGES.filter((page) => page.indexable).map((page) => page.path);
  const linked = new Set<string>();
  for (const path of pages) for (const match of (contentFor(path) ?? '').matchAll(/href="(\/[^"#?]*)/g)) if (match[1] !== path) linked.add(match[1]);
  assert.deepEqual(pages.filter((path) => !linked.has(path)), []);
});
