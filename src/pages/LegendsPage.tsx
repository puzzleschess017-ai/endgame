import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronFirst, HelpCircle, X, ChevronLast, ChevronLeft, ChevronRight, Crown, Pause, Play, Repeat, RotateCcw, Sparkles } from '../components/icons';
import AppShell from '../components/AppShell';
import DiagramBoard from '../components/DiagramBoard';
import { SECONDARY_BUTTON_CLASS, START_BUTTON_CLASS } from '../components/panelUi';
import { appPathname } from '../i18n/paths.ts';
import { setPageTitle } from '../utils/pageTitle';
import {
  CHAMPIONS,
  shortName,
  LEGENDS,
  LEGENDS_BASE,
  LEGENDS_INDEX_DESCRIPTION,
  gamePath,
  gamePgn,
  gamePositions,
  gameTitle,
  legendPath,
  legendsRoute,
  legendsTitle,
  moveLabel,
  type Legend,
  type LegendGame,
} from '../legends';
import { guessOptions, moveSquares } from '../legends/guess';
import { scrollToShow } from '../utils/scrollToShow';
import ShareButton from '../components/ShareButton';
import type { ShareCardSpec } from '../utils/shareCard';

const PROSE = 'text-[16px] font-medium leading-[1.75] text-white/80';
const CARD = 'rounded-2xl border border-white/10 bg-[#171717]';
const ICON_BUTTON =
  'flex h-11 flex-1 items-center justify-center rounded-xl border border-white/15 bg-[#0d0d0d] text-white hover:border-[#39ff88]/60 hover:text-[#39ff88] disabled:opacity-35 disabled:hover:border-white/15 disabled:hover:text-white';

/** How long autoplay waits on a move, and longer on a move with a note (time to read it). */
const AUTOPLAY_MS = 1100;
const AUTOPLAY_NOTE_MS = 3200;

function Breadcrumb({ href, label }: { href: string; label: string }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm font-semibold">
      <a href={href} className="inline-flex items-center gap-1.5 text-white/60 no-underline hover:text-[#39ff88]">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {label}
      </a>
    </nav>
  );
}

/**
 * The position a game is known for: on cards. When that move is one of the "guess the move" questions, the card shows
 * the position before it, so the picture does not give the answer away.
 */
function featuredFen(game: LegendGame): string {
  const isQuestion = game.notes.some((n) => n.key && n.ply === game.featuredPly);
  const moves = isQuestion ? game.featuredPly : game.featuredPly + 1;
  return gamePositions(game.moves.slice(0, moves)).slice(-1)[0].fen;
}

/** The player's portrait, or their initials on a dark tile when there is no photo yet. */
function Portrait({ legend, className, priority = false }: { legend: Legend; className: string; priority?: boolean }) {
  if (legend.photo) {
    return <img src={legend.photo.src} alt={legend.name} className={`${className} rounded-2xl object-cover object-top shadow-[0_0_0_1px_rgba(255,255,255,0.12)]`} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} width={480} height={576} />;
  }
  const initials = legend.name
    .split(' ')
    .map((part) => part[0])
    .join('');
  return (
    <span
      className={`${className} flex flex-col items-center justify-center gap-2 rounded-2xl border border-amber-300/30 bg-[radial-gradient(circle_at_50%_30%,#333333,#0d0d0d)]`}
      aria-hidden="true"
    >
      <Crown className="h-7 w-7 text-amber-300" />
      <span className="text-4xl font-extrabold tracking-tight text-white">{initials}</span>
    </span>
  );
}

function sideOf(legend: Legend, game: LegendGame): 'white' | 'black' {
  return game.black === legend.name ? 'black' : 'white';
}

/** The small round portrait of the timeline: a 96 px WebP next to the full photo (scripts/legend-thumbs). */
const thumbOf = (src: string) => src.replace(/^\/assets\/legends\/(.+)\.\w+$/, '/assets/legends/thumbs/$1.webp');

/** "1927–1935, 1937–1946"; of the champion of today only the first year, "2026–". */
function reignYears(legend: Legend): string {
  return (legend.reign ?? []).map(([from, to]) => (from === to ? `${from}–` : `${from}–${to}`)).join(', ');
}

/** The colour of a champion on the ribbon and in the list. */
const championColour = (i: number) => `hsl(${(i * 47) % 360} 70% 60%)`;

/** One player as a row that opens his page: the portrait, the name and one line under it. */
function PlayerCard({ legend, line, colour }: { legend: Legend; line: string; colour: string }) {
  return (
    <a
      href={legendPath(legend)}
      className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#0d0d0d] p-2.5 no-underline hover:border-[#39ff88]/60 focus-visible:outline-2 focus-visible:outline-[#39ff88]"
      data-testid="player-card"
    >
      {legend.photo && (
        <img
          src={thumbOf(legend.photo.src)}
          width={48}
          height={48}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-12 w-12 shrink-0 rounded-full border-[3px] object-cover object-top"
          style={{ borderColor: colour }}
        />
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold leading-tight text-white group-hover:text-[#39ff88]">{legend.name}</span>
        <span className="mt-0.5 block text-xs font-semibold tabular-nums text-white/60">{line}</span>
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-white/40 group-hover:text-[#39ff88]" aria-hidden="true" />
    </a>
  );
}

const RIBBON_START = 1886;
const RIBBON_TICKS = [1900, 1925, 1950, 1975, 2000, 2025];
/** The eras under the ribbon: [label, from, to]. */
const ERAS: Array<[string, number, number, string]> = [
  ['The first champions', 1886, 1946, 'bg-white/[0.06]'],
  ['The Soviet school', 1948, 1972, 'bg-rose-400/[0.12]'],
  ['The great rivalries', 1972, 2000, 'bg-sky-400/[0.12]'],
  ['A new era', 2000, 9999, 'bg-[#39ff88]/[0.10]'],
];
/** Three rows of portraits above the ribbon, so that champions of close years never cover each other. */
const PIN_ROWS = 3;
const PIN_GAP = 6.4; // per cent of the width between two portraits on one row
const ROW_HEIGHT = 62;
const RIBBON_TOP = PIN_ROWS * ROW_HEIGHT + 16;

/**
 * The reigns of all world champions on one ribbon from 1886 to today, each champion in a colour of his own, with his
 * portrait above his first reign. A click on a portrait or on a stretch of the ribbon opens the champion's page.
 */
function Timeline() {
  const end = new Date().getFullYear() + 4; // room for the last portrait
  const pos = (year: number) => ((Math.min(year, end) - RIBBON_START) / (end - RIBBON_START)) * 100;
  const colour = championColour;
  const reigns = CHAMPIONS.flatMap((legend, i) =>
    (legend.reign ?? []).map(([from, to]) => ({ legend, i, from, to: Math.max(to, from + 1) })),
  ).sort((x, y) => x.from - y.from);
  // Each portrait goes on the lowest row where it does not touch the one before it.
  const lastOnRow: number[] = Array(PIN_ROWS).fill(-Infinity);
  const pins = CHAMPIONS.map((legend, i) => {
    const [from, to] = legend.reign![0];
    const x = pos((from + Math.max(to, from + 1)) / 2);
    let row = lastOnRow.findIndex((last) => x - last >= PIN_GAP);
    if (row < 0) row = lastOnRow.indexOf(Math.min(...lastOnRow));
    lastOnRow[row] = x;
    return { legend, i, x, row };
  });
  return (
    <section className={`${CARD} flex flex-col gap-3 p-4 sm:p-6`} aria-labelledby="legends-timeline-heading" data-testid="legends-timeline">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="legends-timeline-heading" className="text-xl font-bold tracking-tight text-white">
          Every world champion, in order
        </h2>
        <p className="inline-flex items-center gap-1.5 rounded-full border border-[#39ff88]/40 bg-[#39ff88]/10 px-3 py-1 text-xs font-bold text-[#39ff88]">
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          Choose a champion: his life story and best games
        </p>
      </div>
      {/* A narrow screen has no room for the ribbon (it showed three champions and hid the rest): there they stand one under another. */}
      <div className="grid gap-2 sm:grid-cols-2 lg:hidden" data-testid="champion-list">
        {CHAMPIONS.map((legend, i) => (
          <PlayerCard key={legend.slug} legend={legend} line={reignYears(legend)} colour={colour(i)} />
        ))}
      </div>
      <div className="hidden px-1 pb-1 lg:block">
        <div className="relative" style={{ height: RIBBON_TOP + 84, ['--rt' as string]: `${RIBBON_TOP}px` }}>
          {pins.map(({ legend, i, x, row }) => (
            <div
              key={legend.slug}
              className="pointer-events-none absolute top-0 flex w-[76px] -translate-x-1/2 flex-col items-center"
              style={{ left: `${x}%`, paddingTop: row * ROW_HEIGHT, height: RIBBON_TOP }}
            >
              <a
                href={legendPath(legend)}
                className="group pointer-events-auto flex flex-col items-center rounded-lg no-underline focus-visible:outline-2 focus-visible:outline-[#39ff88]"
                title={`${legend.name}: ${(legend.reign ?? []).map(([f, t]) => (f === t ? `${f}` : `${f}–${t}`)).join(', ')}`}
                data-testid="timeline-row"
              >
                {legend.photo ? (
                  <img
                    src={thumbOf(legend.photo.src)}
                    width={44}
                    height={44}
                    decoding="async"
                    alt=""
                    className="h-11 w-11 rounded-full border-[3px] object-cover object-top transition-transform group-hover:scale-110"
                    style={{ borderColor: colour(i) }}
                    loading="lazy"
                  />
                ) : (
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border-[3px] bg-[#171717] text-xs font-bold" style={{ borderColor: colour(i) }}>
                    {legend.name.split(' ').map((w) => w[0]).join('')}
                  </span>
                )}
                <span className="mt-0.5 whitespace-nowrap text-[11px] font-bold text-white group-hover:text-[#39ff88]">{shortName(legend.name)}</span>
                <span className="sr-only">{`${legend.name}. World champion ${(legend.reign ?? []).map(([f, t]) => `${f}–${t}`).join(', ')}`}</span>
              </a>
              <span className="w-0.5 flex-1 opacity-50" style={{ background: colour(i) }} aria-hidden="true" />
            </div>
          ))}
          <div className="absolute inset-x-0 top-[var(--rt)] h-3.5 rounded-full bg-white/[0.06]" aria-hidden="true" />
          {/* The bars look 14 px high; the link around each one is 42 px, so a finger hits it. */}
          <div className="absolute inset-x-0 top-[calc(var(--rt)-14px)] h-[42px]">
            {reigns.map(({ legend, i, from, to }) => (
              <a
                key={`${legend.slug}-${from}`}
                href={legendPath(legend)}
                tabIndex={-1}
                aria-hidden="true"
                className="absolute inset-y-0 flex items-center hover:brightness-125"
                style={{ left: `${pos(from)}%`, width: `${pos(to) - pos(from)}%` }}
                title={`${legend.name}: ${from}–${to}`}
              >
                <span className="block h-3.5 w-full border-r-2 border-[#121212]" style={{ background: colour(i) }} />
              </a>
            ))}
          </div>
          {RIBBON_TICKS.map((year) => (
            <span key={year} className="absolute top-[calc(var(--rt)+20px)] -translate-x-1/2 text-[11px] font-semibold tabular-nums text-white/60" style={{ left: `${pos(year)}%` }} aria-hidden="true">
              {year}
            </span>
          ))}
          {ERAS.map(([label, from, to, bg]) => (
            <span
              key={label}
              className={`absolute top-[calc(var(--rt)+46px)] flex h-8 items-center overflow-hidden whitespace-nowrap rounded-lg px-2.5 text-xs font-bold text-white/80 ${bg}`}
              style={{ left: `${pos(from)}%`, width: `calc(${pos(to) - pos(from)}% - 4px)` }}
            >
              {label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Great players who never held the title (Morphy, Polgár): they are not on the ribbon, so without this row nothing led to their pages. */
const OTHERS = LEGENDS.filter((legend) => !legend.reign?.length);

function IndexView() {
  return (
    <article className="mx-auto flex w-full max-w-[1120px] flex-col gap-7" data-testid="legends-index">
      <header className="flex flex-col gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#39ff88]">Learn</span>
        <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-[40px]">Chess World Champions</h1>
        <p className="text-lg font-medium leading-relaxed text-white/75">{LEGENDS_INDEX_DESCRIPTION}</p>
      </header>
      <Timeline />
      {OTHERS.length > 0 && (
        <section className={`${CARD} flex flex-col gap-3 p-4 sm:p-6`} aria-labelledby="legends-others-heading">
          <h2 id="legends-others-heading" className="text-xl font-bold tracking-tight text-white">
            Legends without the title
          </h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {OTHERS.map((legend) => (
              <PlayerCard key={legend.slug} legend={legend} line={legend.nickname ?? ''} colour="#fbbf24" />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

function PlayerView({ legend }: { legend: Legend }) {
  return (
    <article className="mx-auto flex w-full max-w-[860px] flex-col gap-8" data-testid="legend">
      <Breadcrumb href={LEGENDS_BASE} label="Chess World Champions" />
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <figure className="flex shrink-0 flex-col items-center gap-1.5 self-center sm:self-auto">
          <Portrait legend={legend} className="h-[230px] w-[190px]" priority />
          {legend.photo && <figcaption className="max-w-[190px] text-center text-[11px] font-medium text-white/60">{legend.photo.credit}</figcaption>}
        </figure>
        <div className="flex flex-col gap-3">
          {legend.nickname && <span className="text-xs font-bold uppercase tracking-wider text-[#39ff88]">{legend.nickname}</span>}
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-[40px]">{legend.name}</h1>
          <p className="text-lg font-medium leading-relaxed text-white/75">{legend.summary}</p>
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" data-testid="legend-facts">
        {legend.facts.map((fact) => (
          <div key={fact.label} className={`${CARD} px-4 py-3`}>
            <dt className="text-xs font-bold uppercase tracking-wider text-white/50">{fact.label}</dt>
            <dd className="mt-1 text-[15px] font-bold leading-snug text-white">{fact.value}</dd>
          </div>
        ))}
      </dl>

      <a href="#games" className={`${START_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline sm:self-start sm:px-6`}>
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        {`See his ${legend.games.length} best games`}
      </a>

      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-7">
        {legend.sections.map((section) => (
          <section key={section.heading} className="flex flex-col gap-4" data-testid="legend-section">
            <h2 className="text-2xl font-bold tracking-tight text-white">{section.heading}</h2>
            {section.paragraphs.map((text) => (
              <p key={text} className={PROSE}>
                {text}
              </p>
            ))}
          </section>
        ))}
      </div>

      <section id="games" className="flex scroll-mt-24 flex-col gap-4" aria-label="Best games">
        <h2 className="text-2xl font-bold tracking-tight text-white">{`His ${legend.games.length} most beautiful games`}</h2>
        <p className="text-sm font-medium text-white/60">Every game has a board to step through, with notes at the key moments.</p>
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {legend.games.map((game, i) => (
            <li key={game.slug}>
              <a
                href={gamePath(legend, game)}
                className={`${CARD} group flex h-full items-center gap-4 p-3 no-underline hover:border-[#39ff88]/60`}
                data-testid="game-card"
              >
                <span className="shrink-0" aria-hidden="true">
                  <DiagramBoard fen={featuredFen(game)} orientation={sideOf(legend, game)} label="" className="w-[104px]" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-xs font-bold tabular-nums text-[#39ff88]">{`${i + 1}. ${game.place}`}</span>
                  <span className="text-base font-bold leading-snug text-white">{gameTitle(game)}</span>
                  <span className="text-sm font-medium leading-snug text-white/60">{game.headline}</span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}

function GameView({ legend, game, index }: { legend: Legend; game: LegendGame; index: number }) {
  const positions = useMemo(() => gamePositions(game.moves), [game.moves]);
  const notes = useMemo(() => new Map(game.notes.map((n) => [n.ply, n])), [game.notes]);
  // -1: the start position; otherwise the index of the last move played.
  const [ply, setPly] = useState(-1);
  const [orientation, setOrientation] = useState<'white' | 'black'>(() => sideOf(legend, game));
  const [playing, setPlaying] = useState(false);
  // "Guess the move": at a key moment the board waits before the move and asks which move was played.
  const [guessing, setGuessing] = useState(true);
  const [answers, setAnswers] = useState<Map<number, string>>(() => new Map());
  // The question answered last, while its move is on the board: a right answer lights up once (not on every visit).
  const [justAnswered, setJustAnswered] = useState<number | null>(null);
  const last = game.moves.length - 1;
  const go = useCallback((next: number) => setPly(Math.max(-1, Math.min(last, next))), [last]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setPlaying(false);
        // An open question stops the arrow key: answer it, or press "Show me the move".
        if (quizRef.current) return;
        setPly((p) => Math.min(last, p + 1));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setPlaying(false);
        setPly((p) => Math.max(-1, p - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [last]);

  const keyPlies = useMemo(() => new Set(game.notes.filter((n) => n.key).map((n) => n.ply)), [game.notes]);
  const options = useMemo(() => {
    const out = new Map<number, string[]>();
    for (const p of keyPlies) {
      const choices = guessOptions(positions[p].fen, game.moves[p]);
      if (choices.length === 3) out.set(p, choices);
    }
    return out;
  }, [keyPlies, positions, game.moves]);
  const quiz = guessing && ply >= 0 && options.has(ply) && !answers.has(ply);
  // The next open question at or after the current move. The move list hides it and every move after it, because a
  // later move (a recapture, the next note's move) would give the answer away. A click on a hidden move opens that question.
  const hiddenFrom = guessing
    ? [...options.keys()].filter((p) => p >= ply && !answers.has(p)).sort((a, b) => a - b)[0] ?? Infinity
    : Infinity;
  const quizRef = useRef(quiz);
  quizRef.current = quiz;
  const correct = [...answers].filter(([p, san]) => game.moves[p] === san).length;

  useEffect(() => {
    if (!playing) return;
    if (quiz) {
      setPlaying(false);
      return;
    }
    if (ply >= last) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => setPly((p) => p + 1), notes.has(ply) ? AUTOPLAY_NOTE_MS : AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [playing, ply, last, notes, quiz]);

  // The current move stays in view in the move list (inside the list only: the page does not jump).
  useEffect(() => {
    const list = document.querySelector('[data-testid="move-list"]');
    const current = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (list && current) {
      const top = current.offsetTop - list.clientHeight / 2;
      list.scrollTo({ top, behavior: 'smooth' });
    }
  }, [ply]);

  // A key moment opens its question on the board and in the card. Either can be off the screen (the page is long), and then
  // only the number of the move was seen and no moves to choose from: the page moves just enough to show both.
  const boardRef = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLDivElement>(null);
  const showQuestion = useCallback(() => {
    const board = boardRef.current?.getBoundingClientRect();
    const card = noteRef.current?.getBoundingClientRect();
    if (!board || !card) return;
    const by = scrollToShow(board, card, window.innerHeight, window.innerWidth >= 1280 ? 80 : 0);
    if (by !== 0) window.scrollBy({ top: by, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, []);
  const jump = (next: number) => {
    setPlaying(false);
    go(next);
    requestAnimationFrame(showQuestion);
  };
  useEffect(() => {
    if (quiz) showQuestion();
  }, [quiz, showQuestion]);

  useEffect(() => {
    if (justAnswered !== null && justAnswered !== ply) setJustAnswered(null);
  }, [ply, justAnswered]);

  // While the question is open the board shows the position before the move.
  const position = quiz ? positions[ply] : positions[ply + 1];
  // After an answer: a green arrow for the move that was played and, for a wrong guess, a red one for the guess.
  const guessed = guessing && options.has(ply) ? answers.get(ply) : undefined;
  const arrows: Array<[string, string] | [string, string, 'miss']> = [];
  if (guessed) {
    const played = moveSquares(positions[ply].fen, game.moves[ply]);
    if (played) arrows.push(played);
    if (guessed !== game.moves[ply]) {
      const miss = moveSquares(positions[ply].fen, guessed);
      if (miss) arrows.push([miss[0], miss[1], 'miss']);
    }
  }
  const celebrate = justAnswered === ply && guessed === game.moves[ply];
  // Every question of the game answered: the score can be shared.
  const allAnswered = guessing && options.size > 0 && [...options.keys()].every((p) => answers.has(p));
  const shareCard: ShareCardSpec = {
    kicker: 'Guess the move',
    title: `${gameTitle(game)}, ${game.place}`,
    big: `${correct}/${options.size}`,
    bigLabel: 'key moves found',
    stats: [
      { label: 'Player', value: legend.name },
      { label: 'Result', value: game.result },
    ],
    footer: 'Can you find them all?',
  };
  const note = ply >= 0 ? notes.get(ply) : undefined;
  const keyMoments = game.notes.filter((n) => n.key);
  const previous = legend.games[index - 1];
  const next = legend.games[index + 1];
  const analysisHref = `/analysis?pgn=${encodeURIComponent(gamePgn(game))}`;

  const rows: Array<{ number: number; white?: number; black?: number }> = [];
  for (let i = 0; i <= last; i += 2) rows.push({ number: i / 2 + 1, white: i, black: i + 1 <= last ? i + 1 : undefined });

  const moveButton = (i: number | undefined) => {
    if (i === undefined) return <span />;
    const n = notes.get(i);
    const current = i === ply;
    const hidden = i >= hiddenFrom;
    if (hidden) {
      return (
        <button
          type="button"
          onClick={() => jump(hiddenFrom)}
          aria-current={current ? 'true' : undefined}
          aria-label={i === hiddenFrom ? 'Hidden move: open the question' : 'Hidden move'}
          title="Answer the question first"
          className={`flex items-center gap-1 rounded-md px-2 py-1 text-left text-[15px] tabular-nums ${
            current ? 'bg-[#39ff88] font-bold text-[#0a0a0a]' : i === hiddenFrom ? 'font-extrabold text-amber-300 hover:bg-white/10' : 'font-semibold text-white/25 hover:bg-white/10'
          }`}
          data-testid="hidden-move"
        >
          {i === hiddenFrom ? '?' : '•••'}
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => {
          setPlaying(false);
          go(i);
        }}
        aria-current={current ? 'true' : undefined}
        className={`flex items-center gap-1 rounded-md px-2 py-1 text-left text-[15px] tabular-nums ${
          current ? 'bg-[#39ff88] font-bold text-[#0a0a0a]' : n?.key ? 'font-extrabold text-[#39ff88] hover:bg-white/10' : 'font-semibold text-white/85 hover:bg-white/10'
        }`}
      >
        {game.moves[i]}
        {n && !current && <span className="h-1.5 w-1.5 rounded-full bg-amber-300" aria-label="note" />}
      </button>
    );
  };

  return (
    <article className="mx-auto flex w-full max-w-[1080px] flex-col gap-6" data-testid="legend-game">
      <div className="flex items-center justify-between gap-3">
        <Breadcrumb href={legendPath(legend)} label={legend.name} />
        <span className="text-sm font-semibold text-white/50 tabular-nums">{`Game ${index + 1} of ${legend.games.length}`}</span>
      </div>

      <header className="flex max-w-[760px] flex-col gap-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-[#39ff88]">{`${game.event} · ${game.result}`}</span>
        <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-[38px]">{`${gameTitle(game)}, ${game.place}`}</h1>
        <p className="text-lg font-semibold leading-snug text-white/80">{game.headline}</p>
        <p className="text-sm font-medium text-white/50">{`${game.white} – ${game.black} · ${game.opening}`}</p>
      </header>

      <div className="flex max-w-[760px] flex-col gap-3">
        {game.intro.map((text) => (
          <p key={text} className={PROSE}>
            {text}
          </p>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <div ref={boardRef} key={celebrate ? `glow-${ply}` : 'board'} className={`mx-auto w-full max-w-[520px] rounded-lg ${celebrate ? 'guess-glow' : ''}`}>
            <DiagramBoard
              fen={position.fen}
              orientation={orientation}
              highlight={position.from && position.to ? [position.from, position.to] : []}
              arrows={arrows}
              className="w-full"
            />
          </div>
          <div className="flex gap-2" role="group" aria-label="Moves">
            <button type="button" className={ICON_BUTTON} onClick={() => { setPlaying(false); go(-1); }} disabled={ply < 0} aria-label="Start">
              <ChevronFirst className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" className={ICON_BUTTON} onClick={() => { setPlaying(false); go(ply - 1); }} disabled={ply < 0} aria-label="Previous move" data-testid="prev-move">
              <ChevronLeft className="h-6 w-6" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`${ICON_BUTTON} !flex-[1.4] !border-[#39ff88]/50 !text-[#39ff88]`}
              onClick={() => (ply >= last ? (go(-1), setPlaying(true)) : setPlaying((p) => !p))}
              aria-label={playing ? 'Pause' : 'Play'}
              data-testid="autoplay"
            >
              {playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
            </button>
            <button type="button" className={ICON_BUTTON} onClick={() => { setPlaying(false); go(ply + 1); }} disabled={ply >= last || quiz} aria-label="Next move" data-testid="next-move">
              <ChevronRight className="h-6 w-6" aria-hidden="true" />
            </button>
            <button type="button" className={ICON_BUTTON} onClick={() => { setPlaying(false); go(last); }} disabled={ply >= last} aria-label="End">
              <ChevronLast className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" className={ICON_BUTTON} onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))} aria-label="Flip the board">
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <p className="hidden text-center text-xs font-medium text-white/60 lg:block">Use the ← and → keys to step through the moves.</p>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          {options.size > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
              <label className="flex cursor-pointer items-center gap-2 text-white/80">
                <input type="checkbox" checked={guessing} onChange={(e) => setGuessing(e.target.checked)} className="h-4 w-4 accent-[#39ff88]" data-testid="guess-toggle" />
                Guess the key moves
              </label>
              {guessing && answers.size > 0 && (
                <span className="tabular-nums text-[#39ff88]" data-testid="guess-score">{`${correct} of ${options.size} found`}</span>
              )}
              {allAnswered && (
                <div className="w-full" data-testid="guess-share">
                  <ShareButton
                    text={`I found ${correct} of ${options.size} key moves in ${gameTitle(game)}, ${game.place}. Can you find them? https://www.chesstacticsguide.com${gamePath(legend, game)}`}
                    label="Share your score"
                    card={shareCard}
                  />
                </div>
              )}
            </div>
          )}

          {keyMoments.length > 0 && (
            <div className="flex flex-wrap items-center gap-2" data-testid="key-moments">
              <span className="text-xs font-bold uppercase tracking-wider text-white/60">Key moments</span>
              {keyMoments.map((n) => (
                <button
                  key={n.ply}
                  type="button"
                  onClick={() => jump(n.ply)}
                  className={`rounded-lg border px-2.5 py-1 text-sm font-bold tabular-nums ${n.ply === ply ? 'border-[#39ff88] bg-[#39ff88] text-[#0a0a0a]' : 'border-[#39ff88]/40 text-[#39ff88] hover:border-[#39ff88]'}`}
                >
                  {guessing && options.has(n.ply) && !answers.has(n.ply) ? moveLabel(n.ply, '?') : moveLabel(n.ply, n.san)}
                </button>
              ))}
            </div>
          )}

          {/* The question stands right under the key moments, so a click on one shows its moves there. On a phone it stays next to the board. */}
          <div ref={noteRef} className={`${CARD} order-first min-h-[132px] p-4 lg:order-none ${celebrate ? 'goal-celebrate' : ''}`} aria-live="polite" data-testid="game-note">
            {quiz ? (
              <div data-testid="guess-quiz">
                <p className="flex items-center gap-1.5 text-sm font-bold text-amber-300">
                  <HelpCircle className="h-4 w-4" aria-hidden="true" />
                  Guess the move
                </p>
                <p className="mt-1.5 text-[15px] font-medium leading-relaxed text-white/85">{`What did ${ply % 2 === 0 ? game.white : game.black} play here?`}</p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {options.get(ply)!.map((san) => (
                    <button
                      key={san}
                      type="button"
                      onClick={() => {
                        setAnswers((a) => new Map(a).set(ply, san));
                        setJustAnswered(ply);
                      }}
                      className="rounded-xl border border-white/15 bg-[#0d0d0d] px-2 py-2.5 text-base font-bold tabular-nums text-white hover:border-[#39ff88] hover:text-[#39ff88]"
                      data-testid="guess-option"
                    >
                      {moveLabel(ply, san)}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => setAnswers((a) => new Map(a).set(ply, ''))} className="mt-2 text-xs font-semibold text-white/50 hover:text-white">
                  Show me the move
                </button>
              </div>
            ) : ply < 0 ? (
              <>
                <p className="text-sm font-bold text-[#39ff88]">Start position</p>
                <p className="mt-1.5 text-[15px] font-medium leading-relaxed text-white/75">Press play, or step through the moves. At the key moments the game stops: guess the move that was played.</p>
              </>
            ) : (
              <>
                {/* A note that starts with its own move ("19.Qxf7!! ...") needs no separate label. */}
                {!note?.text.startsWith(moveLabel(ply, game.moves[ply])) && (
                  <p className="mb-1.5 text-sm font-bold tabular-nums text-[#39ff88]">{`${moveLabel(ply, game.moves[ply])}${ply === last ? `  ${game.result}` : ''}`}</p>
                )}
                {guessing && answers.has(ply) && answers.get(ply) !== '' && (
                  <p className={`mb-1.5 flex items-center gap-1.5 text-sm font-bold ${answers.get(ply) === game.moves[ply] ? 'text-[#39ff88]' : 'text-rose-300'}`} data-testid="guess-verdict">
                    {answers.get(ply) === game.moves[ply] ? <Check className="h-4 w-4" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
                    {answers.get(ply) === game.moves[ply] ? 'You found it!' : `Not ${answers.get(ply)}. The move was ${game.moves[ply]}.`}
                  </p>
                )}
                {note ? (
                  <p className="text-[15px] font-medium leading-relaxed text-white/85">{note.text}</p>
                ) : (
                  <p className="text-[15px] font-medium leading-relaxed text-white/60">{ply === last ? 'The end of the game.' : 'Keep going: the next note is a few moves ahead.'}</p>
                )}
              </>
            )}
          </div>

          <div className={`${CARD} relative max-h-[300px] overflow-y-auto p-2 lg:max-h-[360px]`} data-testid="move-list">
            <ol className="grid grid-cols-[2.4rem_1fr_1fr] gap-y-0.5">
              {rows.map((row) => (
                <li key={row.number} className="contents">
                  <span className="py-1 pl-1 text-sm font-semibold tabular-nums text-white/60">{`${row.number}.`}</span>
                  {moveButton(row.white)}
                  {moveButton(row.black)}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <section className="flex flex-col gap-3 border-t border-white/10 pt-6" aria-label="Train it">
        <h2 className="text-lg font-bold text-white">Want to find moves like these?</h2>
        <p className="text-sm font-medium leading-relaxed text-white/70">
          Tal saw combinations because he had seen thousands of patterns. Solving the same puzzles again and again builds that memory.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <a href="/woodpecker" className={`${START_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}>
            <Repeat className="h-4 w-4" aria-hidden="true" />
            Train tactics: Woodpecker Method
          </a>
          <a href={analysisHref} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`} data-testid="game-analysis">
            Open in Board Analysis
          </a>
        </div>
      </section>

      <nav className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="More games">
        {previous ? (
          <a href={gamePath(legend, previous)} className={`${CARD} flex items-center gap-3 p-4 no-underline hover:border-[#39ff88]/60`}>
            <ArrowLeft className="h-5 w-5 shrink-0 text-[#39ff88]" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-xs font-bold uppercase tracking-wider text-white/60">Previous game</span>
              <span className="block truncate text-base font-bold text-white">{`${gameTitle(previous)}, ${previous.place}`}</span>
            </span>
          </a>
        ) : (
          <span className="hidden sm:block" />
        )}
        {next ? (
          <a href={gamePath(legend, next)} className={`${CARD} flex items-center justify-end gap-3 p-4 text-right no-underline hover:border-[#39ff88]/60`} data-testid="next-game">
            <span className="min-w-0">
              <span className="block text-xs font-bold uppercase tracking-wider text-white/60">Next game</span>
              <span className="block truncate text-base font-bold text-white">{`${gameTitle(next)}, ${next.place}`}</span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#39ff88]" aria-hidden="true" />
          </a>
        ) : (
          <a href={legendPath(legend)} className={`${CARD} flex items-center justify-end gap-3 p-4 text-right no-underline hover:border-[#39ff88]/60`} data-testid="next-game">
            <span className="min-w-0">
              <span className="block text-xs font-bold uppercase tracking-wider text-white/60">All games</span>
              <span className="block truncate text-base font-bold text-white">{legend.name}</span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#39ff88]" aria-hidden="true" />
          </a>
        )}
      </nav>
    </article>
  );
}

/** /legends, /legends/<player> and /legends/<player>/<game>. An unknown address under /legends shows the index. */
export default function LegendsPage() {
  const route = legendsRoute(appPathname()) ?? { kind: 'index' as const };
  const title = legendsTitle(route);
  useEffect(() => setPageTitle(title), [title]);
  return (
    <AppShell>
      <div className="mx-auto w-full max-w-[1080px]">
        {route.kind === 'index' && <IndexView />}
        {route.kind === 'player' && <PlayerView legend={route.legend} />}
        {route.kind === 'game' && <GameView key={route.game.slug} legend={route.legend} game={route.game} index={route.index} />}
      </div>
    </AppShell>
  );
}
