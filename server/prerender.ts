// The text of the pages, written into the HTML the server sends. The app builds its pages in the
// browser, and a search engine that has not run the JavaScript yet (or does not run it) would only see the
// short intro of index.html. So for /endgames, /openings, /tactics and every lesson the server writes the
// headings and paragraphs of the lesson into the page, and every training page, the eBooks and the Pricing
// page get a short description of what they are, with links to the rest of the site. It is built from the same data as the real page
// (src/theory), so the two can not drift apart, and the app replaces it as soon as it starts.

import { ENDGAMES } from '../src/theory/endgames.ts';
import { OPENINGS } from '../src/theory/openings.ts';
import { TACTICS } from '../src/theory/tactics.ts';
import type { Lesson, Section, TheoryCollection } from '../src/theory/types.ts';
import { EBOOKS } from '../src/utils/ebooks.ts';
import { pricingGroups, type Cell } from '../src/utils/pricing.ts';
import { PREMIUM_MONTHLY_LABEL, PREMIUM_YEARLY_LABEL, yearlySavingPercent } from '../src/utils/premium.ts';
import { escapeHtml, PAGES, SITE_NAME } from './seo.ts';
import { DAILY_RULES } from './daily.ts';
import { FAQ } from '../src/utils/faq.ts';
import { BLINDFOLD_GUIDE } from '../src/utils/blindfoldGuide.ts';

const COLLECTIONS: TheoryCollection[] = [ENDGAMES, OPENINGS, TACTICS];

const WRAPPER_STYLE = 'max-width:720px;margin:0 auto;padding:24px;line-height:1.6';
// The page's stylesheet resets headings and lists, so give the text a plain look for the moment before the
// app starts (and for a reader without JavaScript). The style element goes away together with the text.
const TEXT_STYLE =
  '<style>[data-prerendered] h1{font-size:1.75rem;font-weight:700;margin:0 0 .75em}[data-prerendered] h2{font-size:1.25rem;font-weight:700;margin:1.5em 0 .5em}' +
  '[data-prerendered] p,[data-prerendered] ul,[data-prerendered] nav{margin:0 0 1em}[data-prerendered] ul{list-style:disc;padding-left:1.25rem}[data-prerendered] a{text-decoration:underline}</style>';

function sectionHtml(section: Section): string {
  const parts = [`<h2>${escapeHtml(section.heading)}</h2>`];
  for (const text of section.paragraphs ?? []) parts.push(`<p>${escapeHtml(text)}</p>`);
  if (section.bullets?.length) parts.push(`<ul>${section.bullets.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`);
  if (section.diagram) parts.push(`<figure><figcaption>${escapeHtml(section.diagram.caption)}</figcaption></figure>`);
  return parts.join('\n');
}

function linkList(collection: TheoryCollection, lessons: Lesson[]): string {
  const items = lessons.map(
    (lesson) => `<li><a href="${collection.pathFor(lesson.slug)}">${escapeHtml(lesson.title)}</a>: ${escapeHtml(lesson.summary)}</li>`,
  );
  return `<ul>${items.join('')}</ul>`;
}

function lessonHtml(collection: TheoryCollection, lesson: Lesson): string {
  const related = lesson.related.map((slug) => collection.bySlug(slug)).filter((item): item is Lesson => item !== undefined);
  const parts = [
    `<nav aria-label="Breadcrumb"><a href="${collection.base}">${escapeHtml(collection.name)}</a></nav>`,
    `<h1>${escapeHtml(lesson.title)}</h1>`,
    ...lesson.intro.map((text) => `<p>${escapeHtml(text)}</p>`),
    ...lesson.sections.map(sectionHtml),
  ];
  const faq = FAQ[collection.pathFor(lesson.slug)];
  if (faq) {
    parts.push(`<h2>${escapeHtml(faq.heading)}</h2>`);
    for (const item of faq.items) parts.push(`<h3>${escapeHtml(item.q)}</h3>`, `<p>${escapeHtml(item.a)}</p>`);
  }
  if (related.length) parts.push('<h2>Keep reading</h2>', linkList(collection, related));
  const trainingLinks = (collection.training ?? []).map((link) => `<a href="${link.href}">${escapeHtml(link.label)}</a>`);
  parts.push(
    collection.woodpecker
      ? `<p>${escapeHtml(collection.practiceText)} <a href="/woodpecker">Woodpecker method: chess endgame training</a></p>`
      : `<p>${escapeHtml(collection.practiceText)}${trainingLinks.length ? ` Train it with ${trainingLinks.join(' or ')}.` : ''}</p>`,
    `<p><a href="${collection.base}">${escapeHtml(collection.allLabel)}</a></p>`,
  );
  return parts.join('\n');
}

function indexHtml(collection: TheoryCollection): string {
  const parts = [`<h1>${escapeHtml(collection.index.heading)}</h1>`, `<p>${escapeHtml(collection.index.intro)}</p>`];
  for (const group of collection.groups) {
    const lessons = collection.lessons.filter((lesson) => lesson.group === group);
    if (lessons.length) parts.push(`<h2>${escapeHtml(group)}</h2>`, linkList(collection, lessons));
  }
  return parts.join('\n');
}

interface AppText {
  h1: string;
  paragraphs: string[];
  bullets?: string[];
  /** More headed sections under the first text (how it works, common questions). */
  sections?: Array<{ heading: string; paragraphs?: string[]; bullets?: string[] }>;
  /** The link under the text: where to start. */
  start?: { href: string; label: string };
}

/** The training pages in the order of the menu: the links on every one of them. */
const SITE_LINKS = ['/play', '/daily', '/woodpecker', '/streak', '/survival', '/coordinates', '/blindfold', '/blindfold/play', '/blindfold/daily', '/blindfold/guide', '/analysis', '/editor', '/endgames', '/openings', '/tactics', '/ebooks', '/pricing'];

function cellText(cell: Cell): string {
  return cell === true ? 'yes' : cell === false ? 'no' : cell;
}

function pricingBullets(): string[] {
  const bullets: string[] = [];
  for (const group of pricingGroups()) {
    for (const row of group.rows) {
      bullets.push(`${group.title}, ${row.label.charAt(0).toLowerCase()}${row.label.slice(1)}: guest ${cellText(row.guest)}; free account ${cellText(row.free)}; Premium ${cellText(row.premium)}.`);
    }
  }
  return bullets;
}

/** Today's daily puzzle, for the text of /daily. */
export interface DailyToday {
  /** "2026-12-03" (UTC) */
  day: string;
  side: 'White' | 'Black';
}

function dailyDate(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** What each page is, in plain words. The numbers come from the same rules as the app (access, pricing), so they can not drift. */
function appTexts(daily?: DailyToday): Record<string, AppText> {
  return {
    '/': {
      h1: SITE_NAME,
      paragraphs: [
        'Free chess training in the browser: endgames with the Woodpecker method, puzzles in Puzzle Streak and Puzzle Survival, a coordinates trainer, blindfold chess drills, and a board where you can check any position with the Stockfish engine.',
        'The Woodpecker method means solving the same set of puzzles again and again, a little faster every cycle, until the patterns come without thinking. You can try a set of 10 puzzles without an account; a free account keeps your results and statistics on every device.',
      ],
      start: { href: '/woodpecker', label: 'Start training with the Woodpecker method' },
    },
    '/woodpecker': {
      h1: 'Woodpecker Method Online: Free Chess Puzzles',
      paragraphs: [
        'Train the Woodpecker method online, for free: choose a set of puzzles from the Lichess database, solve it, then solve the same set again, faster each cycle. Repeating the same positions is how the patterns stick.',
        'You choose how many puzzles are in a set (10 to 500), how many cycles you go through (2 to 9), the difficulty (Easy, Medium, Hard, Expert or Mixed) and the puzzle type (classic or endgame). You can try a set of 10 puzzles without an account; free accounts get the smaller sets and Premium opens every option.',
      ],
      sections: [
        {
          heading: 'What is the Woodpecker method?',
          paragraphs: [
            'The Woodpecker method trains chess by repetition. It was developed by the Swedish chess player Hans Tikkanen and described by him and Axel Smith in their book The Woodpecker Method (2018). Instead of always solving new puzzles, you solve one fixed set several times, so the patterns become automatic and you spot them at a glance in your own games.',
          ],
        },
        {
          heading: 'How a Woodpecker set works here',
          bullets: [
            'Pick the number of puzzles, the number of cycles, the difficulty and the puzzle type.',
            'Cycle 1: solve every puzzle carefully. Your time and accuracy are recorded.',
            'Next cycles: the same puzzles again, trying to be faster without more mistakes.',
            'After each cycle, review the puzzles you missed or solved slowest.',
            'Your cycles are saved, so you can see how much faster you got.',
          ],
        },
      ],
      start: { href: '/woodpecker', label: 'Start a Woodpecker set' },
    },
    '/daily': {
      h1: 'Daily Chess Puzzle',
      paragraphs: [
        'A new chess puzzle every day, the same one for everybody: your opponent has just moved, find the mate in 2. It is free and needs no account.',
        ...(daily ? [`Today's puzzle (${dailyDate(daily.day)}): ${daily.side} to play and mate in 2.`] : []),
        `Every puzzle comes from the open Lichess puzzle database and is a popular mate in 2 rated between ${DAILY_RULES.minRating} and ${DAILY_RULES.maxRating}. A new one comes every day at midnight UTC. When you have solved it, you can share your result.`,
      ],
      start: { href: '/daily', label: "Solve today's puzzle" },
    },
    '/streak': {
      h1: 'Puzzle Streak',
      paragraphs: ['Solve chess puzzles that get harder one by one. One wrong move ends your streak, so the aim is to get as far as you can and beat your best streak.'],
      sections: [
        {
          heading: 'How Puzzle Streak works',
          bullets: [
            'The first puzzle is easy, rated about 500.',
            'Every puzzle you solve makes the next one about 40 rating points harder.',
            'You may skip one puzzle per run.',
            'One wrong move ends the streak, and your best streak is saved.',
          ],
        },
        {
          heading: 'Why train with a puzzle streak?',
          paragraphs: [
            'With no clock you can take your time and calculate every move, as in a real game. Because the puzzles keep getting harder, every streak ends where your tactical vision ends, and beating your best streak shows that you are improving.',
          ],
        },
      ],
      start: { href: '/streak', label: 'Start a streak' },
    },
    '/survival': {
      h1: 'Puzzle Survival',
      paragraphs: ['Solve chess puzzles that get harder one by one. You have 3 lives and no clock: every wrong move costs a life, and the run ends when the last life is gone.'],
      sections: [
        {
          heading: 'How Puzzle Survival works',
          bullets: [
            'The first puzzle is easy, rated about 500.',
            'Every puzzle you solve makes the next one about 25 rating points harder.',
            'A wrong move costs one of your 3 lives; the run ends when all 3 are gone.',
            'Your best run is saved, so you can try to beat it.',
          ],
        },
        {
          heading: 'Survival or Streak?',
          paragraphs: [
            'Puzzle Survival forgives two mistakes, so it suits longer runs and players who are still building their tactics. Puzzle Streak ends at the first mistake and climbs faster, so every move counts.',
          ],
        },
      ],
      start: { href: '/survival', label: 'Start a survival run' },
    },
    '/coordinates': {
      h1: 'Chess Coordinates Trainer',
      paragraphs: ['Practice the names of the squares against the clock: a square is named, and you click it on the board as fast as you can. Knowing the coordinates by heart makes notation, puzzles and blindfold chess easier.'],
      start: { href: '/coordinates', label: 'Start the coordinates trainer' },
    },
    '/blindfold': {
      h1: 'Blindfold Chess Training: Visualization Drills',
      paragraphs: [
        'Memorize the position, then the pieces disappear and you find the checkmate without seeing them. You choose how many pieces are on the board, how long you have to memorize and how many moves the mate takes.',
        'There are also drills, such as naming the colour of a square. You can try a round of 5 mate-in-1 puzzles without an account; a free account gets the first levels, and Premium opens every level and every drill.',
      ],
      sections: [
        {
          heading: 'How blindfold training works',
          bullets: [
            'The position is shown for 5, 10 or 20 seconds.',
            'The pieces vanish and only the empty board is left.',
            'You type the checkmating move in chess notation, for example Qh7#.',
            'Mates in 2 or 3 moves: you type your moves one at a time and see the replies.',
          ],
        },
        {
          heading: 'Why train blindfold?',
          paragraphs: [
            'Seeing the board in your head is the skill behind calculating long lines: when you calculate, the pieces on the real board stay where they are and you have to imagine where they go. Blindfold puzzles train exactly that, a little at a time.',
          ],
        },
      ],
      start: { href: '/blindfold', label: 'Start blindfold training' },
    },
    '/blindfold/play': {
      h1: 'Play Blindfold Chess vs Computer',
      paragraphs: [
        'Play a whole game of chess against the computer without seeing the pieces. The board stays empty: you follow the moves in the move list and type yours in chess notation, for example e4, Nf3 or O-O. If you lose track, you can peek at the board for a moment.',
        'Choose one of 8 levels, from a beginner who makes mistakes (about 400 rating) up to master strength. A low level is the best start, so you can concentrate on the board in your head. Free, no account needed.',
      ],
      start: { href: '/blindfold/play', label: 'Play blindfold chess' },
    },
    '/blindfold/daily': {
      h1: 'Daily Blindfold Chess Puzzle',
      paragraphs: [
        'A new blindfold puzzle every day, the same one for everybody: look at the position for 10 seconds, then the pieces vanish and you type the checkmate in one move. Every puzzle has 8 pieces or fewer, so it fits in your head. A new one comes every day at midnight UTC.',
        'It is free and needs no account. When you have played it, you can share your result.',
      ],
      start: { href: '/blindfold/daily', label: "Solve today's blindfold puzzle" },
    },
    '/play': {
      h1: 'Play Chess vs Computer',
      paragraphs: [
        'Play a full game of chess against the computer (the Stockfish engine) in your browser, for free and without an account. Choose one of 8 levels, from a beginner who makes mistakes (about 400 rating) up to master strength, and play White, Black or a random colour.',
        'You can take back a move, resign, and open the finished game in Board Analysis to see where it was won or lost.',
      ],
      start: { href: '/play', label: 'Play against the computer' },
    },
    '/analysis': {
      h1: 'Board Analysis',
      paragraphs: ['Set up or load any chess position, play moves on the board and check them with the Stockfish engine. The engine is free for everybody, no account needed.'],
      start: { href: '/analysis', label: 'Open the analysis board' },
    },
    '/editor': {
      h1: 'Board Editor',
      paragraphs: ['A free chess board editor: set up any position with the pieces you want, copy the FEN, or open the position in Board Analysis to check it with the engine.'],
      start: { href: '/editor', label: 'Open the board editor' },
    },
    '/about': {
      h1: 'About Chess Tactics Guide',
      paragraphs: [
        'Chess Tactics Guide is a free place to train chess. It started with one idea, the Woodpecker method: solve the same set of puzzles again and again, a little faster every cycle, until the patterns become automatic.',
        'The Woodpecker method was developed by the Swedish chess player Hans Tikkanen and described by him and Axel Smith in their book The Woodpecker Method (2018). Chess Tactics Guide is an independent site and is not affiliated with the authors or the publisher of the book.',
        'The puzzles come from the open Lichess puzzle database, which is released under the CC0 licence.',
      ],
    },
    '/ebooks': {
      h1: 'eBooks',
      paragraphs: ['Chess books with diagrams, plans, traps and exercises. They are free to download with Premium.'],
      bullets: EBOOKS.map((book) => `${book.title}: ${book.subtitle} (PDF, ${book.pages} pages, English).`),
    },
    '/pricing': {
      h1: 'Free and Premium',
      paragraphs: [
        `Training is free. Premium opens every Woodpecker and Blindfold option and every drill, and the e-books are free to download with it. Premium costs ${PREMIUM_MONTHLY_LABEL} a month, or ${PREMIUM_YEARLY_LABEL} a year (save ${yearlySavingPercent()}%). Payment is handled by Dodo Payments, and you can cancel at any time.`,
        'What each kind of visitor gets:',
      ],
      bullets: pricingBullets(),
    },
  };
}

function siteLinks(current: string): string {
  const items = SITE_LINKS.filter((path) => path !== current)
    .map((path) => PAGES.find((page) => page.path === path))
    .filter((page): page is NonNullable<typeof page> => page !== undefined)
    .map((page) => `<li><a href="${page.path}">${escapeHtml(page.title.replace(` | ${SITE_NAME}`, ''))}</a></li>`);
  return `<h2>More on ${SITE_NAME}</h2>\n<ul>${items.join('')}</ul>`;
}

function appHtml(path: string, text: AppText): string {
  const parts = [`<h1>${escapeHtml(text.h1)}</h1>`, ...text.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)];
  if (text.bullets?.length) parts.push(`<ul>${text.bullets.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`);
  for (const section of text.sections ?? []) {
    parts.push(`<h2>${escapeHtml(section.heading)}</h2>`);
    for (const paragraph of section.paragraphs ?? []) parts.push(`<p>${escapeHtml(paragraph)}</p>`);
    if (section.bullets?.length) parts.push(`<ul>${section.bullets.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`);
  }
  if (text.start) parts.push(`<p><a href="${text.start.href}">${escapeHtml(text.start.label)}</a></p>`);
  const faq = FAQ[path];
  if (faq) {
    parts.push(`<h2>${escapeHtml(faq.heading)}</h2>`);
    for (const item of faq.items) parts.push(`<h3>${escapeHtml(item.q)}</h3>`, `<p>${escapeHtml(item.a)}</p>`);
  }
  parts.push(siteLinks(path));
  return parts.join('\n');
}

/** The text of the page at this path (a training page, an index page or a lesson), or undefined for every other page. */
export function contentFor(pathname: string, daily?: DailyToday): string | undefined {
  const path = pathname.replace(/\/+$/, '') || '/';
  const text = appTexts(daily)[path];
  if (text) return wrap(appHtml(path, text));
  if (path === '/blindfold/guide') return wrap(guideHtml());
  for (const collection of COLLECTIONS) {
    if (path === collection.base) return wrap(indexHtml(collection));
    const lesson = collection.forPath(path);
    if (lesson) return wrap(lessonHtml(collection, lesson));
  }
  return undefined;
}

/** The blindfold guide (utils/blindfoldGuide.ts): the same headings, text and links as the page. */
function guideHtml(): string {
  const parts = [`<h1>${escapeHtml(BLINDFOLD_GUIDE.title)}</h1>`, ...BLINDFOLD_GUIDE.intro.map((text) => `<p>${escapeHtml(text)}</p>`)];
  for (const section of BLINDFOLD_GUIDE.sections) {
    parts.push(`<h2>${escapeHtml(section.heading)}</h2>`);
    for (const text of section.paragraphs ?? []) parts.push(`<p>${escapeHtml(text)}</p>`);
    if (section.bullets?.length) parts.push(`<ul>${section.bullets.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`);
    if (section.link) parts.push(`<p><a href="${section.link.href}">${escapeHtml(section.link.label)}</a></p>`);
  }
  parts.push(siteLinks('/blindfold/guide'));
  return parts.join('\n');
}

function wrap(html: string): string {
  return `${TEXT_STYLE}<main data-prerendered style="${WRAPPER_STYLE}">\n${html}\n</main>`;
}
