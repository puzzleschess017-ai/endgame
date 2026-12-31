// The text of the pages, written into the HTML the server sends. The app builds its pages in the
// browser, and a search engine that has not run the JavaScript yet (or does not run it) would only see the
// short intro of index.html. So for /endgames, /openings, /tactics and every lesson the server writes the
// headings and paragraphs of the lesson into the page, and every training page and the Pricing
// page get a short description of what they are, with links to the rest of the site. It is built from the same data as the real page
// (src/theory), so the two can not drift apart, and the app replaces it as soon as it starts.

import { ENDGAMES } from '../src/theory/endgames.ts';
import { OPENINGS } from '../src/theory/openings.ts';
import { TACTICS } from '../src/theory/tactics.ts';
import { GUIDES } from '../src/theory/guides.ts';
import type { Lesson, Section, TheoryCollection } from '../src/theory/types.ts';
import { pricingGroups, type Cell } from '../src/utils/pricing.ts';
import { trainerOf } from '../src/utils/theoryLinks.ts';
import { PREMIUM_MONTHLY_LABEL, PREMIUM_TRIAL_DAYS, PREMIUM_YEARLY_LABEL, yearlySavingPercent } from '../src/utils/premium.ts';
import { escapeHtml, PAGES, SITE_NAME } from './seo.ts';
import { ABOUT_PARAGRAPHS } from '../src/utils/aboutText.ts';
import { FAQ } from '../src/utils/faq.ts';
import { BLINDFOLD_GUIDE } from '../src/utils/blindfoldGuide.ts';
import { HUB_TEXTS, TRAINING_TEXTS, type PageText } from '../src/utils/pageText.ts';
import { CHAMPIONS, LEGENDS, LEGENDS_INDEX_DESCRIPTION, gamePath, gameTitle, legendPath, legendsRoute, moveLabel, type Legend, type LegendGame } from '../src/legends/index.ts';
import { ARCHIVE_INDEX_PATH, archiveDayOf, archiveDays, archivePath, formatDay, neighbourDays, solutionLine, describeSide, materialLine, explainSolution, puzzleThemes, type SolvedPuzzle } from '../src/utils/dailyArchive.ts';

const COLLECTIONS: TheoryCollection[] = [ENDGAMES, OPENINGS, TACTICS, GUIDES];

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
  const trainingLinks = (lesson.training?.links ?? collection.training ?? []).map((link) => `<a href="${link.href}">${escapeHtml(link.label)}</a>`);
  parts.push(
    collection.woodpecker
      ? `<p>${escapeHtml(collection.practiceText)} <a href="/woodpecker">Woodpecker method: chess endgame training</a></p>`
      : // The links in a list of their own: a sentence broken up by links would stay English on /de/... (server/i18n.ts).
        `<p>${escapeHtml(lesson.training?.text ?? collection.practiceText)}</p>${trainingLinks.length ? `<ul>${trainingLinks.map((link) => `<li>${link}</li>`).join('')}</ul>` : ''}`,
    `<p><a href="${collection.base}">${escapeHtml(collection.allLabel)}</a></p>`,
  );
  return parts.join('\n');
}

function indexHtml(collection: TheoryCollection): string {
  const parts = [`<h1>${escapeHtml(collection.index.heading)}</h1>`, `<p>${escapeHtml(collection.index.intro)}</p>`];
  // The way back to the trainer, over the lessons.
  const trainer = trainerOf(collection.base);
  if (trainer) parts.push(`<p><a href="${trainer.href}">${escapeHtml(trainer.label)}</a></p>`);
  for (const group of collection.groups) {
    const lessons = collection.lessons.filter((lesson) => lesson.group === group);
    if (lessons.length) parts.push(`<h2>${escapeHtml(group)}</h2>`, linkList(collection, lessons));
  }
  return parts.join('\n');
}

type AppText = PageText;

/** The training pages in the order of the menu: the links on every one of them. */
const SITE_LINKS = ['/daily', '/mate-in-2', '/woodpecker', '/blindfold', '/blindfold/drills', '/blindfold/tactics', '/coordinates', '/blindfold/play', '/blindfold/guide', '/puzzles', '/rated-puzzles', '/streak', '/survival', '/sprint', '/spot-the-blunder', '/chess-eval', '/pawn-memory', '/memory-cards', '/knights-tour', '/eight-queens', '/chess-clock', '/games', '/tools', '/opening-trainer', '/endgame-trainer', '/analysis', '/editor', '/openings', '/endgames', '/tactics', '/pricing'];

function cellText(cell: Cell): string {
  return cell === true ? 'yes' : cell === false ? 'no' : cell;
}

function pricingBullets(): string[] {
  const bullets: string[] = [];
  for (const group of pricingGroups()) {
    for (const row of group.rows) {
      // Open to everybody: nothing to compare.
      if (row.guest === true && row.free === true && row.premium === true) {
        bullets.push(`${group.title}: ${row.label}.`);
        continue;
      }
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

/** What each page is, in plain words. The numbers come from the same rules as the app (access, pricing), so they can not drift. */
function appTexts(daily?: DailyToday): Record<string, AppText> {
  return {
    '/': {
      h1: 'Spot tactics faster. See the board in your head.',
      paragraphs: [
        'Train chess tactics online for free: repeat Woodpecker puzzle sets until the patterns are automatic, and solve blindfold mates without seeing the pieces.',
        'Free chess training in the browser: tactics with the Woodpecker method, puzzles in Puzzle Streak and Puzzle Sprint, a coordinates trainer, blindfold chess drills, and a board where you can check any position with the Stockfish engine.',
        'The Woodpecker method means solving the same set of puzzles again and again, a little faster every cycle, until the patterns come without thinking. You can try a set of 5 puzzles without an account; a free account keeps your results and statistics on every device.',
      ],
      start: { href: '/woodpecker', label: 'Start training with the Woodpecker method' },
    },
    ...HUB_TEXTS,
    ...TRAINING_TEXTS,
    // The text of /daily, with the side to play of today's puzzle.
    '/daily': {
      ...TRAINING_TEXTS['/daily'],
      paragraphs: [
        TRAINING_TEXTS['/daily'].paragraphs[0],
        ...(daily ? [`Today's puzzle: ${daily.side} to play and mate in 2.`] : []),
        ...TRAINING_TEXTS['/daily'].paragraphs.slice(1),
      ],
    },
    '/about': {
      h1: 'About Chess Tactics Guide',
      paragraphs: [
        ABOUT_PARAGRAPHS.start,
        ABOUT_PARAGRAPHS.today,
        'The Woodpecker method was developed by the Swedish chess player Hans Tikkanen and described by him and Axel Smith in their book The Woodpecker Method (2018). Chess Tactics Guide is an independent site and is not affiliated with the authors or the publisher of the book.',
        ABOUT_PARAGRAPHS.puzzles,
        ABOUT_PARAGRAPHS.mates,
        ABOUT_PARAGRAPHS.plans,
      ],
    },
    '/pricing': {
      h1: 'Free and Premium',
      paragraphs: [
        `Training is free. Premium finds the chances you miss in your own games and trains them until you see them, and it opens every endgame of the Endgame Trainer and every Woodpecker and Blindfold option. Premium costs ${PREMIUM_MONTHLY_LABEL} a month, or ${PREMIUM_YEARLY_LABEL} a year (save ${yearlySavingPercent()}%). The first ${PREMIUM_TRIAL_DAYS} days are free. Payment is handled by Dodo Payments, and you can cancel at any time.`,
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
/** One past daily puzzle, for the text of its archive page. */
export interface ArchivePuzzle {
  day: string;
  puzzle: SolvedPuzzle;
  rating: number;
  /** The Lichess puzzle id: lichess.org/training/<id>. */
  id: string;
}

// The same habits solve every mate in 2: one list on every archive page, beside the patterns of that day's puzzle.
const MATE_IN_TWO_STEPS = [
  'Look at every check first, then every capture, then every move that threatens mate. In a mate in 2 the first move is almost always one of these.',
  'Count the squares the enemy king can go to. The mate usually comes from taking the last one away or covering it with a check.',
  'For each candidate move, find every reply the opponent has, not just the obvious one. A first move works only if every reply loses to mate.',
  'A sacrifice is often the key: giving up a queen or a rook is fine when the mate comes on the next move.',
];

/** The tactics this puzzle shows, each linked to its lesson. */
function themesHtml(puzzle: SolvedPuzzle): string[] {
  const themes = puzzleThemes(puzzle);
  if (themes.length === 0) return [];
  return [
    `<h2>Tactics in this puzzle</h2>`,
    `<ul>${themes.map((theme) => `<li><a href="${theme.path}">${escapeHtml(theme.name)}</a>: ${escapeHtml(theme.why)}</li>`).join('')}</ul>`,
  ];
}

/** Up to five other archive days, newest first, so every archive page links to its neighbours beyond the day before and after. */
function recentDays(day: string, now: Date): string[] {
  return archiveDays(now).filter((other) => other !== day).slice(0, 5);
}

function archiveHtml(entry: ArchivePuzzle, now: Date): string {
  const { day, puzzle } = entry;
  const { previous, next } = neighbourDays(day, now);
  const nav = [
    previous ? `<a href="${archivePath(previous)}">Previous puzzle (${escapeHtml(formatDay(previous))})</a>` : '',
    next ? `<a href="${archivePath(next)}">Next puzzle (${escapeHtml(formatDay(next))})</a>` : '',
    `<a href="/daily">Today's puzzle</a>`,
    `<a href="${ARCHIVE_INDEX_PATH}">All daily puzzles</a>`,
  ].filter(Boolean);
  return [
    `<h1>Daily Chess Puzzle, ${escapeHtml(formatDay(day))}</h1>`,
    `<p>${puzzle.side} to play and mate in 2. Your opponent has just played ${escapeHtml(puzzle.opponentMove)}. This is a popular puzzle from the open Lichess puzzle database, rated ${entry.rating}.</p>`,
    `<h2>The position</h2>`,
    `<p>White: ${escapeHtml(describeSide(puzzle.fen, 'w'))}.</p>`,
    `<p>Black: ${escapeHtml(describeSide(puzzle.fen, 'b'))}.</p>`,
    `<p>${escapeHtml(materialLine(puzzle.fen, puzzle.side))} Look for checks first: in a mate in 2 the first move is usually a check or a capture that leaves the king with no time to escape.</p>`,
    `<p>Position (FEN): ${escapeHtml(puzzle.fen)}</p>`,
    `<h2>Solution</h2>`,
    `<p>${escapeHtml(solutionLine(puzzle))}</p>`,
    `<ul>${explainSolution(puzzle).map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>`,
    ...themesHtml(puzzle),
    `<h2>How to solve a mate in 2</h2>`,
    `<ul>${MATE_IN_TWO_STEPS.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ul>`,
    `<p>Want more? Train the same patterns in a <a href="/streak">puzzle streak</a>, or learn to see them faster with <a href="/guides/how-to-calculate">how to calculate in chess</a> and <a href="/guides/improve-chess-tactics">how to improve at chess tactics</a>. Play this puzzle on Lichess: <a href="https://lichess.org/training/${escapeHtml(entry.id)}">lichess.org/training/${escapeHtml(entry.id)}</a>.</p>`,
    `<h2>More daily puzzles</h2>`,
    `<ul>${recentDays(day, now).map((other) => `<li><a href="${archivePath(other)}">Daily chess puzzle, ${escapeHtml(formatDay(other))}</a></li>`).join('')}</ul>`,
    `<p>${nav.join(' · ')}</p>`,
  ].join('\n');
}

function archiveIndexHtml(now: Date): string {
  const items = archiveDays(now).map((day) => `<li><a href="${archivePath(day)}">Daily chess puzzle, ${escapeHtml(formatDay(day))}</a></li>`);
  return [
    '<h1>Daily Chess Puzzle Archive</h1>',
    "<p>Every past daily chess puzzle, one page per day. Each is a popular mate in 2 from the open Lichess puzzle database: find the mate first, then check the solution. Today's puzzle is on the daily puzzle page and joins the archive tomorrow.</p>",
    `<p><a href="/daily">Solve today's puzzle</a></p>`,
    `<ul>${items.join('')}</ul>`,
  ].join('\n');
}

export function contentFor(pathname: string, daily?: DailyToday, archive?: ArchivePuzzle, now: Date = new Date()): string | undefined {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === ARCHIVE_INDEX_PATH) return wrap(archiveIndexHtml(now));
  if (archive && archiveDayOf(path) === archive.day) return wrap(archiveHtml(archive, now));
  const text = appTexts(daily)[path];
  if (text) return wrap(appHtml(path, text));
  if (path === '/blindfold/guide') return wrap(guideHtml());
  const legends = legendsRoute(path);
  if (legends) return wrap(legendsHtml(legends));
  for (const collection of COLLECTIONS) {
    if (path === collection.base) return wrap(indexHtml(collection));
    const lesson = collection.forPath(path);
    if (lesson) return wrap(lessonHtml(collection, lesson));
  }
  return undefined;
}

/** The chess legends (src/legends): the same text as the pages, and every game's moves with its notes. */
function legendsHtml(route: NonNullable<ReturnType<typeof legendsRoute>>): string {
  const gameLink = (legend: Legend, game: LegendGame) =>
    `<li><a href="${gamePath(legend, game)}">${escapeHtml(`${gameTitle(game)}, ${game.place}`)}</a>: ${escapeHtml(game.headline)}</li>`;
  if (route.kind === 'index') {
    const list = (legends: Legend[]) =>
      `<ul>${legends.map((legend) => `<li><a href="${legendPath(legend)}">${escapeHtml(legend.name)}</a>: ${escapeHtml(legend.summary)}</li>`).join('')}</ul>`;
    return [
      '<h1>Chess World Champions</h1>',
      `<p>${escapeHtml(LEGENDS_INDEX_DESCRIPTION)}</p>`,
      list(CHAMPIONS),
      '<h2>Legends without the title</h2>',
      list(LEGENDS.filter((legend) => !CHAMPIONS.includes(legend))),
    ].join('\n');
  }
  const { legend } = route;
  if (route.kind === 'player') {
    const parts = [
      '<nav aria-label="Breadcrumb"><a href="/world-champions">Chess World Champions</a></nav>',
      `<h1>${escapeHtml(legend.name)}</h1>`,
      `<p>${escapeHtml(legend.summary)}</p>`,
      `<ul>${legend.facts.map((fact) => `<li><span>${escapeHtml(fact.label)}</span>: <span>${escapeHtml(fact.value)}</span></li>`).join('')}</ul>`,
    ];
    for (const section of legend.sections) {
      parts.push(`<h2>${escapeHtml(section.heading)}</h2>`, ...section.paragraphs.map((text) => `<p>${escapeHtml(text)}</p>`));
    }
    parts.push(`<h2>${escapeHtml(`His ${legend.games.length} most beautiful games`)}</h2>`, `<ol>${legend.games.map((game) => gameLink(legend, game)).join('')}</ol>`);
    return parts.join('\n');
  }
  const { game, index } = route;
  const moves = game.moves.map((san, ply) => (ply % 2 === 0 ? `${ply / 2 + 1}.${san}` : san)).join(' ');
  const parts = [
    `<nav aria-label="Breadcrumb"><a href="/world-champions">Chess World Champions</a> › <a href="${legendPath(legend)}">${escapeHtml(legend.name)}</a></nav>`,
    `<h1>${escapeHtml(`${gameTitle(game)}, ${game.place}`)}</h1>`,
    `<p>${escapeHtml(`${game.white} – ${game.black}, ${game.event}, ${game.result}. ${game.opening}.`)}</p>`,
    `<p>${escapeHtml(game.headline)}</p>`,
    ...game.intro.map((text) => `<p>${escapeHtml(text)}</p>`),
    '<h2>The key moments</h2>',
    `<ul>${game.notes.map((note) => `<li>${escapeHtml(note.text.startsWith(moveLabel(note.ply, note.san)) ? note.text : `${moveLabel(note.ply, note.san)}: ${note.text}`)}</li>`).join('')}</ul>`,
    '<h2>The moves</h2>',
    `<p>${escapeHtml(`${moves} ${game.result}`)}</p>`,
    `<p>More games of ${escapeHtml(legend.name)}:</p>`,
    `<ul>${legend.games.filter((_, i) => i !== index).map((other) => gameLink(legend, other)).join('')}</ul>`,
    '<p><a href="/woodpecker">Train tactics with the Woodpecker Method</a></p>',
  ];
  return parts.join('\n');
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

/** The menu and the links at the bottom, on every page: a search engine finds each part of the site from any lesson. */
const SITE_NAV: Array<[string, string]> = [
  ['/', 'Home'],
  ['/mate-in-2', 'Mate in 2'],
  ['/woodpecker', 'Woodpecker'],
  ['/blindfold', 'Blindfold'],
  ['/puzzles', 'Puzzles'],
  ['/endgame-trainer', 'Endgames'],
  ['/opening-trainer', 'Openings'],
  ['/games', 'Your Games'],
  ['/tools', 'Tools'],
  ['/openings', 'Opening Theory'],
  ['/endgames', 'Endgame Theory'],
  ['/tactics', 'Chess Tactics'],
  ['/world-champions', 'World Champions'],
  ['/guides', 'Training Guides'],
  ['/pricing', 'Pricing'],
  ['/about', 'About'],
  ['/contact', 'Contact'],
  ['/privacy', 'Privacy'],
  ['/terms', 'Terms'],
  ['/refunds', 'Refunds'],
];

function wrap(html: string): string {
  const nav = `<nav aria-label="Main menu"><ul>${SITE_NAV.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join('')}</ul></nav>`;
  return `${TEXT_STYLE}<main data-prerendered style="${WRAPPER_STYLE}">\n${html}\n${nav}\n</main>`;
}
