import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import fs from 'node:fs';
import { LESSONS, lessonPath } from '../src/theory/endgames.ts';
import { OPENING_LESSONS, openingPath } from '../src/theory/openings.ts';
import { TACTICS_LESSONS, tacticPath } from '../src/theory/tactics.ts';
import { GUIDES_LESSONS, guidePath } from '../src/theory/guides.ts';
import { ACCESS } from '../src/utils/access.ts';
import { FAQ } from '../src/utils/faq.ts';
import { translator } from './i18n.ts';
import {
  PAGES,
  cleanSiteUrl,
  escapeHtml,
  isLocalized,
  normalizePath,
  pageFor,
  renderPage,
  robotsTxt,
  searchTitle,
  shareImagePath,
  sitemapXml,
} from './seo.ts';

const TEMPLATE = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const SITE = 'https://example.org';

describe('page table', () => {
  it('has a unique path, a title and a description of sensible length for every page', () => {
    assert.equal(new Set(PAGES.map((p) => p.path)).size, PAGES.length);
    for (const p of PAGES) {
      assert.ok(p.title.length > 10 && p.title.length <= 70, `${p.path} title: ${p.title.length}`);
      assert.ok(p.description.length >= 50 && p.description.length <= 170, `${p.path} description: ${p.description.length}`);
    }
  });
  it('knows every page of the app', () => {
    for (const path of ['/', '/woodpecker', '/streak', '/sprint', '/coordinates', '/blindfold', '/statistics', '/editor', '/analysis', '/pricing', '/login']) {
      assert.ok(pageFor(path), path);
    }
  });
  it('ignores a trailing slash and refuses unknown paths', () => {
    assert.equal(normalizePath('/streak///'), '/streak');
    assert.equal(normalizePath('/'), '/');
    assert.equal(pageFor('/streak/')?.path, '/streak');
    assert.equal(pageFor('/nope'), undefined);
  });
});

describe('cleanSiteUrl', () => {
  it('accepts an origin and drops the final slash', () => {
    assert.equal(cleanSiteUrl('https://a.example/'), 'https://a.example');
  });
  it('falls back to the real site for anything else', () => {
    assert.equal(cleanSiteUrl(undefined), 'https://chesstacticsguide.com');
    assert.equal(cleanSiteUrl('javascript:alert(1)'), 'https://chesstacticsguide.com');
    assert.equal(cleanSiteUrl('https://a.example/path'), 'https://chesstacticsguide.com');
  });
});

describe('the puzzles from your own games', () => {
  it('are a page for everybody: in the search results, in every language', () => {
    assert.equal(pageFor('/games')?.indexable, true);
    assert.ok(isLocalized(pageFor('/games')!));
    assert.ok(sitemapXml(SITE).includes(`${SITE}/games<`));
    assert.ok(sitemapXml(SITE).includes(`${SITE}/sr/games`));
  });
});

describe('share pictures', () => {
  it('each training mode has its own picture, and the file is there', () => {
    for (const path of ['/woodpecker', '/streak', '/blindfold', '/daily', '/coordinates', '/mate-in-2']) {
      const image = shareImagePath(path);
      assert.match(image, /^\/assets\/og\/[a-z]+\.jpg$/, path);
      assert.ok(fs.existsSync(new URL(`../public${image}`, import.meta.url)), image);
    }
    assert.equal(shareImagePath('/'), '/assets/social-card.png');
    assert.equal(shareImagePath('/tactics/fork'), '/assets/social-card.png');
  });
  it('the page head points at it', () => {
    const html = renderPage(TEMPLATE, pageFor('/streak')!, SITE);
    assert.ok(html.includes('<meta property="og:image" content="https://example.org/assets/og/streak.jpg" />'));
    assert.ok(html.includes('<meta name="twitter:image" content="https://example.org/assets/og/streak.jpg" />'));
  });
});

describe('renderPage', () => {
  it('keeps one <h1>: the noscript fallback goes when the page has its own text', () => {
    const html = renderPage(TEMPLATE, pageFor('/streak')!, SITE, '<main><h1>Puzzle Streak</h1></main>');
    assert.equal(html.match(/<h1>/g)?.length ?? 0, 1);
    if (TEMPLATE.includes('<noscript>')) assert.ok(renderPage(TEMPLATE, pageFor('/streak')!, SITE).includes('<noscript>'));
  });
  it('gives no two pages the same title', () => {
    const seen = new Map<string, string>();
    for (const p of PAGES) {
      assert.equal(seen.get(p.title), undefined, `${p.path} has the title of ${seen.get(p.title)}: ${p.title}`);
      seen.set(p.title, p.path);
    }
  });

  it('puts the title, description and canonical address of the page in the head', () => {
    const page = pageFor('/streak')!;
    const html = renderPage(TEMPLATE, page, SITE);
    // 62 characters with the site name, so the search title leaves it out.
    assert.match(html, /<title>Chess Puzzle Streak: How Far Can You Go\?<\/title>/);
    assert.ok(html.includes(`<meta name="description" content="${page.description}" />`));
    assert.ok(html.includes('<link rel="canonical" href="https://example.org/streak" />'));
    assert.ok(html.includes('<meta property="og:url" content="https://example.org/streak" />'));
    assert.ok(html.includes('<meta name="robots" content="index, follow" />'));
  });
  it('keeps the site name in a title of up to 60 characters and leaves it out of a longer one', () => {
    assert.equal(searchTitle('Puzzle Streak | Chess Tactics Guide'), 'Puzzle Streak | Chess Tactics Guide');
    assert.equal(searchTitle('The Lucena Position: How to Win a Rook Endgame | Chess Tactics Guide'), 'The Lucena Position: How to Win a Rook Endgame');
    for (const page of PAGES) assert.ok(searchTitle(page.title).length <= 60 || !page.title.endsWith(' | Chess Tactics Guide'), page.path);
  });
  it('has exactly one of each tag (the generic ones of index.html are replaced)', () => {
    const html = renderPage(TEMPLATE, pageFor('/')!, SITE);
    assert.equal(html.match(/<title>/g)?.length, 1);
    assert.equal(html.match(/name="description"/g)?.length, 1);
    assert.equal(html.match(/property="og:title"/g)?.length, 1);
    assert.equal(html.match(/name="twitter:card"/g)?.length, 1);
    assert.equal(html.match(/rel="canonical"/g)?.length, 1);
    assert.ok(html.includes('<div id="root"></div>'));
    // Google Tag Manager is not in the page: the app loads it only after the visitor accepts cookies.
    assert.ok(!html.includes('googletagmanager'));
  });
  it('keeps the Google Search Console verification tag on every page', () => {
    for (const page of [...PAGES, undefined]) {
      assert.ok(renderPage(TEMPLATE, page, SITE).includes('name="google-site-verification"'));
    }
  });
  it('the home canonical is the bare site address with a slash', () => {
    assert.ok(renderPage(TEMPLATE, pageFor('/')!, SITE).includes('<link rel="canonical" href="https://example.org/" />'));
  });
  it('gives the common questions of a training page as FAQPage data, the same as on the page', () => {
    for (const path of Object.keys(FAQ)) {
      const page = PAGES.find((p) => p.path === path)!;
      const parsed = JSON.parse(renderPage(TEMPLATE, page, SITE).match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
      const faq = parsed['@graph'].find((item: { '@type': string }) => item['@type'] === 'FAQPage');
      assert.ok(faq, path);
      assert.deepEqual(
        faq.mainEntity.map((q: { name: string; acceptedAnswer: { text: string } }) => [q.name, q.acceptedAnswer.text]),
        FAQ[path].items.map((item) => [item.q, item.a]),
      );
    }
  });
  it('writes the structured data of a translated page in its language, with its own addresses', () => {
    const translate = translator('de');
    const dataOf = (path: string) => {
      const html = renderPage(TEMPLATE, pageFor(path)!, SITE, undefined, undefined, { lang: 'de', translate });
      const parsed = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
      return (parsed['@graph'] ?? [parsed]) as Array<Record<string, any>>;
    };
    // The questions stand on the page in German: here too, every one of them.
    for (const path of Object.keys(FAQ).filter((p) => isLocalized(pageFor(p)!))) {
      const faq = dataOf(path).find((item) => item['@type'] === 'FAQPage')!;
      FAQ[path].items.forEach((item, i) => {
        assert.equal(faq.mainEntity[i].name, translate(item.q), `${path}: ${item.q}`);
        assert.equal(faq.mainEntity[i].acceptedAnswer.text, translate(item.a), `${path}: ${item.a}`);
      });
    }
    const [lesson, crumbs] = dataOf('/tactics/fork');
    assert.equal(lesson.inLanguage, 'de');
    assert.equal(lesson.url, `${SITE}/de/tactics/fork`);
    assert.equal(lesson.description, translate(pageFor('/tactics/fork')!.description));
    assert.deepEqual(
      crumbs.itemListElement.map((item: { item: string }) => item.item),
      [`${SITE}/de`, `${SITE}/de/tactics`, `${SITE}/de/tactics/fork`],
    );
    // The site is one in every language.
    assert.equal(dataOf('/')[0].url, `${SITE}/`);
  });
  it('writes valid structured data', () => {
    for (const page of PAGES.filter((p) => p.indexable)) {
      const html = renderPage(TEMPLATE, page, SITE);
      const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
      assert.ok(match, page.path);
      const parsed = JSON.parse(match[1]);
      // Lessons and their index pages carry breadcrumbs too: the page's own entry is the first one of the @graph.
      const data = parsed['@graph'] ? parsed['@graph'][0] : parsed;
      if (parsed['@graph']) {
        assert.equal(parsed['@context'], 'https://schema.org');
        const crumbs = parsed['@graph'].find((item: { '@type': string }) => item['@type'] === 'BreadcrumbList');
        // Lessons and their index pages have breadcrumbs; a training page can have a @graph for its FAQ alone.
        if (/^\/(endgames|openings|tactics)(\/|$)/.test(page.path)) assert.ok(crumbs, page.path);
        if (crumbs) assert.equal(crumbs.itemListElement.at(-1).item, SITE + page.path, page.path);
      }
      const expected =
        page.kind === 'website'
          ? ['WebSite']
          : page.kind === 'info'
            ? ['AboutPage', 'ContactPage', 'WebPage']
            : page.kind === 'article'
              ? ['Article']
              : ['WebApplication'];
      assert.ok(expected.includes(data['@type']), page.path);
      assert.ok(String(data.url).startsWith(SITE));
    }
  });
  it('gives a lesson breadcrumbs (Home > Tactics > lesson), an image and the day it changed', () => {
    const html = renderPage(TEMPLATE, pageFor('/tactics/fork')!, SITE);
    const parsed = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
    const [article, crumbs] = parsed['@graph'];
    assert.equal(article['@type'], 'Article');
    assert.equal(article.image, `${SITE}/assets/social-card.png`);
    assert.match(article.dateModified, /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(
      crumbs.itemListElement.map((item: { position: number; item: string }) => [item.position, item.item]),
      [[1, `${SITE}/`], [2, `${SITE}/tactics`], [3, `${SITE}/tactics/fork`]],
    );
  });
  it('Home names the organization behind the site, with its logo and its Instagram and YouTube', () => {
    const html = renderPage(TEMPLATE, pageFor('/')!, SITE);
    const parsed = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
    const [site, org] = parsed['@graph'];
    assert.equal(site['@type'], 'WebSite');
    assert.equal(site.publisher['@id'], `${SITE}/#organization`);
    assert.equal(org['@type'], 'Organization');
    assert.equal(org['@id'], `${SITE}/#organization`);
    assert.equal(org.logo, `${SITE}/icon-512.png`);
    assert.deepEqual(org.sameAs, ['https://www.instagram.com/chesstacticsguide', 'https://www.youtube.com/@ChessTacticsGuide']);
  });
  it('Home describes the app with its free plan and both Premium prices, and its common questions', () => {
    const html = renderPage(TEMPLATE, pageFor('/')!, SITE);
    const parsed = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
    const app = parsed['@graph'].find((item: { '@type': string }) => item['@type'] === 'WebApplication');
    assert.deepEqual(app.offers.map((offer: { price: string }) => offer.price), ['0', '3.99', '24.99']);
    const faq = parsed['@graph'].find((item: { '@type': string }) => item['@type'] === 'FAQPage');
    assert.equal(faq.mainEntity.length, FAQ['/'].items.length);
  });
  it('calls a training page free, except the one that is part of Premium', () => {
    const app = (path: string) => {
      const parsed = JSON.parse(renderPage(TEMPLATE, pageFor(path)!, SITE).match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
      return (parsed['@graph'] ?? [parsed]).find((item: { '@type': string }) => item['@type'] === 'WebApplication');
    };
    assert.deepEqual([app('/woodpecker').isAccessibleForFree, app('/woodpecker').offers.price], [true, '0']);
    const endgames = app('/endgame-trainer');
    assert.equal(endgames.isAccessibleForFree, false);
    assert.deepEqual(endgames.offers.map((offer: { price: string }) => offer.price), ['3.99', '24.99']);
    // The rules of the app say the same.
    assert.deepEqual([ACCESS.guest.endgames, ACCESS.free.endgames], [false, false]);
  });
  it('the sitemap gives the daily puzzle the day of today', () => {
    assert.match(sitemapXml(SITE, new Date('2026-12-03T10:00:00Z')), /\/daily<\/loc>\n    <lastmod>2026-12-03<\/lastmod>/);
  });
  it('asks search engines to skip a personal page and gives it no structured data or sitemap entry', () => {
    for (const path of ['/statistics', '/login']) {
      const html = renderPage(TEMPLATE, pageFor(path)!, SITE);
      assert.ok(html.includes('<meta name="robots" content="noindex, follow" />'));
      assert.ok(!html.includes('ld+json'));
      assert.ok(!sitemapXml(SITE).includes(path));
    }
  });
  it('marks an unknown path noindex and gives it no canonical address', () => {
    const html = renderPage(TEMPLATE, undefined, SITE);
    assert.match(html, /<title>Page not found/);
    assert.ok(html.includes('noindex'));
    assert.ok(!html.includes('rel="canonical"'));
  });
  it('escapes quotes and angle brackets', () => {
    assert.equal(escapeHtml('a "b" <c> & d'), 'a &quot;b&quot; &lt;c&gt; &amp; d');
  });
});

describe('robots.txt and sitemap.xml', () => {
  it('robots.txt allows the site and the daily puzzle API, keeps crawlers out of the rest of the API and points to the sitemap', () => {
    const text = robotsTxt(SITE);
    assert.match(text, /^User-agent: \*\nAllow: \/\nAllow: \/api\/puzzles\/daily\nDisallow: \/api\/\n/);
    assert.ok(text.includes('Sitemap: https://example.org/sitemap.xml'));
  });
  it('the sitemap lists every indexable page once, with full addresses', () => {
    const now = new Date('2026-12-08T10:00:00Z');
    const xml = sitemapXml(SITE, now);
    const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    // The fixed pages and one page per past daily puzzle (1 to 7 December) in English, and the translated pages in each
    // of the 9 other languages.
    assert.equal(locs.length, PAGES.filter((p) => p.indexable).length + 7 + 11 * PAGES.filter(isLocalized).length);
    assert.ok(locs.includes('https://example.org/ru/woodpecker'));
    assert.ok(locs.includes('https://example.org/sr'));
    assert.ok(locs.includes('https://example.org/fa/woodpecker'));
    assert.ok(!locs.includes('https://example.org/ru/pricing'), 'English-only pages have no other language');
    assert.ok(locs.includes('https://example.org/guides/how-to-calculate'));
    assert.ok(locs.includes('https://example.org/ru/guides/how-to-calculate'), 'the guides are translated');
    assert.equal(new Set(locs).size, locs.length);
    assert.ok(locs.includes('https://example.org/'));
    assert.ok(locs.includes('https://example.org/analysis'));
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  });
});

describe('theory lessons', () => {
  const collections = [
    { name: 'endgame', base: '/endgames', lessons: LESSONS, pathFor: lessonPath },
    { name: 'opening', base: '/openings', lessons: OPENING_LESSONS, pathFor: openingPath },
    { name: 'tactics', base: '/tactics', lessons: TACTICS_LESSONS, pathFor: tacticPath },
    { name: 'guides', base: '/guides', lessons: GUIDES_LESSONS, pathFor: guidePath },
  ];
  for (const { name, base, lessons, pathFor } of collections) {
    it(`the title of a ${name} page is the title of the lesson and the site name`, () => {
      for (const lesson of lessons) assert.equal(pageFor(pathFor(lesson.slug))!.title, `${lesson.title} | Chess Tactics Guide`);
    });
    it(`every ${name} lesson has a page entry with its address, and every ${name} page has a lesson`, () => {
      for (const lesson of lessons) {
        const page = pageFor(pathFor(lesson.slug));
        assert.ok(page, lesson.slug);
        assert.equal(page.kind, 'article');
        assert.ok(page.indexable);
      }
      const articles = PAGES.filter((p) => p.kind === 'article' && p.path.startsWith(`${base}/`));
      assert.equal(articles.length, lessons.length);
      assert.ok(pageFor(base));
    });
    it(`${name} descriptions are long enough to be useful in a search result`, () => {
      for (const page of PAGES.filter((p) => p.path === base || p.path.startsWith(`${base}/`))) {
        assert.ok(page.description.length >= 100, `${page.path} description is ${page.description.length} characters`);
      }
    });
  }
});

describe('the sitemap dates', () => {
  it('only the theory pages have a date, and it is a real day that is not in the future', () => {
    const today = new Date().toISOString().slice(0, 10);
    for (const page of PAGES) {
      if (!page.lastmod) {
        assert.ok(!['/endgames', '/openings', '/tactics', '/guides'].some((base) => page.path.startsWith(base)), `${page.path} has no lastmod`);
        continue;
      }
      assert.match(page.lastmod, /^\d{4}-\d{2}-\d{2}$/, page.path);
      assert.ok(!Number.isNaN(Date.parse(page.lastmod)), page.path);
      assert.ok(page.lastmod <= today, `${page.path} is dated in the future`);
    }
  });
  it('the sitemap writes <lastmod> for a theory page and leaves it out for the others', () => {
    const xml = sitemapXml(SITE);
    assert.match(xml, /<loc>https:\/\/example\.org\/endgames\/lucena-position<\/loc>\n\s+<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
    assert.match(xml, /<loc>https:\/\/example\.org\/streak<\/loc>\n\s+<priority>/);
  });
});

describe('daily puzzle archive', () => {
  const NOW = new Date('2026-12-08T10:00:00Z');
  it('has a page for every past day, none for today or later, and lists them in the sitemap', () => {
    const page = pageFor('/daily/2026-12-07', NOW)!;
    assert.equal(page.indexable, true);
    assert.match(page.title, /7 December 2026/);
    assert.equal(pageFor('/daily/2026-12-08', NOW), undefined);
    assert.equal(pageFor('/daily/2030-01-01', NOW), undefined);
    assert.ok(pageFor('/daily/archive', NOW));
    const xml = sitemapXml(SITE, NOW);
    assert.ok(xml.includes(`${SITE}/daily/2026-12-07</loc>`));
    assert.ok(xml.includes(`${SITE}/daily/archive</loc>`));
    assert.ok(!xml.includes(`${SITE}/daily/2026-12-08</loc>`));
  });
});

describe('pages in other languages', () => {
  const english = pageFor('/woodpecker')!;
  const ru = { lang: 'ru' as const, translate: (t: string) => (t === english.title.replace(' | Chess Tactics Guide', '') ? 'Метод Woodpecker онлайн' : null) };
  it('a page in a language has its own address, language, canonical and links to every other language', () => {
    const html = renderPage(TEMPLATE, english, SITE, undefined, undefined, ru);
    assert.match(html, /<html lang="ru"/);
    assert.ok(html.includes('<link rel="canonical" href="https://example.org/ru/woodpecker" />'));
    assert.ok(html.includes('<title>Метод Woodpecker онлайн | Chess Tactics Guide</title>'));
    for (const code of ['en', 'ru', 'hi', 'es', 'de', 'ja', 'zh', 'fr', 'pt', 'sr']) assert.match(html, new RegExp(`hreflang="${code}"`));
    assert.ok(html.includes('<link rel="alternate" hreflang="x-default" href="https://example.org/woodpecker" />'));
    assert.ok(html.includes('<meta name="robots" content="index, follow" />'));
  });
  it('an English-only page in another language is not indexed and points to the English page', () => {
    const html = renderPage(TEMPLATE, pageFor('/pricing')!, SITE, undefined, undefined, ru);
    assert.ok(html.includes('<meta name="robots" content="noindex, follow" />'));
    assert.ok(html.includes('<link rel="canonical" href="https://example.org/pricing" />'));
    assert.doesNotMatch(html, /hreflang/);
  });
});

describe('public folder', () => {
  it('has no folder named like a page (the static server would redirect /legends to /legends/ and loop)', async () => {
    const { readdirSync } = await import('node:fs');
    const folders = readdirSync(new URL('../public', import.meta.url), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => '/' + d.name);
    for (const folder of folders) assert.ok(!PAGES.some((p) => p.path === folder || p.path.startsWith(folder + '/')), folder);
  });
});
