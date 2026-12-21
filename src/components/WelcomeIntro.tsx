// What Home shows instead of empty statistics: to a visitor who has not trained yet (a first visit, or after signing
// out, when this browser holds no results) it says what the site is, with the daily puzzle (or two phone screenshots)
// beside it, and shows the prices. Login is at the top right of the page, not here: this card has one main button.
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChartColumn,
  Check,
  Cpu,
  EyeOff,
  RotateCcw,
  Repeat,
  Save,
  Smartphone,
  TrendingUp,
} from 'lucide-react';
import { PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from './panelUi';
import PricingPlans from './PricingPlans';
import PageFaq from './PageFaq';
import { EBOOKS } from '../utils/ebooks';
import { loadPieceSprites } from '../utils/forceDark';
import { DEFAULT_APPEARANCE } from '../utils/appearance';

const CARD = 'bg-[#16233b] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)]';

// Each screenshot also has a 520 px wide copy (name-520.webp): the phones are at most 250 px wide on the page.
const SHOTS = {
  survival: { src: '/welcome/phone-survival.webp', alt: 'Puzzle Survival on a phone: a puzzle on the board and three lives under it' },
  woodpecker: { src: '/welcome/phone-woodpecker.webp', alt: 'The Woodpecker Method on a phone: a puzzle on the board, with the cycle, the accuracy and the timers under it' },
};

interface WhyItem {
  title: string;
  text: string;
  icon: typeof Repeat;
}

interface Guide {
  id: string;
  title: string;
  icon: typeof Repeat;
  tint: string;
  text: string;
  points: string[];
  links: Array<{ href: string; label: string }>;
  /** Something extra under the text: an example, the steps, the covers. */
  extra: ReactNode;
}

const BLINDFOLD_STEPS = [
  { title: 'Memorize', text: 'The position stays for 5 to 20 seconds.' },
  { title: 'The pieces vanish', text: 'Only the empty board is left.' },
  { title: 'Type the move', text: 'Find the checkmate and type it.' },
];

/** A mate in one for White (Qxf7#), the position of the first step. */
const MINI_FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR';
const MINI_MATE = 'Qxf7#';

// The small boards on Home use the default look of the site (Maple board, Merida pieces).
const MINI_LIGHT = '#debd91';
const MINI_DARK = '#b87541';

/**
 * A small board for the steps, drawn from a FEN (pieces only; "" for an empty one). Drawn on a canvas like the big
 * board: Samsung Internet's dark mode darkens CSS squares and turns <img> black pieces white, but leaves a canvas alone.
 */
function MiniBoard({ fen, faded = false }: { fen: string; faded?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [px, setPx] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const measure = () => setPx(canvas.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !px) return;
    const squares: Array<string | null> = [];
    for (const ch of fen) {
      if (ch === '/') continue;
      if (/\d/.test(ch)) for (let i = 0; i < Number(ch); i++) squares.push(null);
      else squares.push(`${ch === ch.toUpperCase() ? 'w' : 'b'}${ch.toUpperCase()}`);
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const size = Math.round(px * dpr);
    const sq = size / 8;
    let cancelled = false;

    const draw = (sprites: Map<string, HTMLCanvasElement>) => {
      const ctx = canvas.getContext('2d');
      if (!ctx || cancelled) return;
      canvas.width = size;
      canvas.height = size;
      for (let i = 0; i < 64; i++) {
        const x = (i % 8) * sq;
        const y = Math.floor(i / 8) * sq;
        ctx.fillStyle = (Math.floor(i / 8) + (i % 8)) % 2 === 0 ? MINI_LIGHT : MINI_DARK;
        ctx.fillRect(x, y, sq + 0.5, sq + 0.5);
        const sprite = squares[i] ? sprites.get(squares[i]!) : undefined;
        if (sprite) ctx.drawImage(sprite, x, y, sq, sq);
      }
    };

    const codes = [...new Set(squares.filter((c): c is string => c !== null))];
    draw(new Map());
    if (codes.length > 0) {
      loadPieceSprites(DEFAULT_APPEARANCE.pieceSet, codes, Math.max(24, Math.ceil(sq))).then(draw).catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [fen, px]);

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full max-w-[168px] aspect-square rounded-lg border border-white/15 shadow-[0_10px_26px_rgba(4,9,20,0.5)] ${faded ? 'opacity-70' : ''}`}
      aria-hidden="true"
    />
  );
}

const GUIDES: Guide[] = [
  {
    id: 'blindfold',
    title: 'Blindfold training',
    icon: EyeOff,
    tint: 'bg-pink-400/15 text-pink-300',
    text: 'Memorize the position, then the pieces vanish and you find the checkmate from memory. Seeing the board in your head is the skill behind calculating long lines, and it can be trained.',
    points: ['Mate in 1, 2 or 3', 'Drills: colours, checks, attacks, knight moves and more', 'Rebuild a position from memory'],
    links: [{ href: '/blindfold', label: 'Try blindfold' }],
    extra: (
      <ol className="grid gap-3 sm:gap-4 md:grid-cols-3" data-testid="blindfold-steps">
        {BLINDFOLD_STEPS.map((step, i) => (
          <li key={step.title} className="rounded-2xl bg-[#101b2f] border border-white/10 px-5 pt-5 pb-5 flex flex-col items-center gap-4 text-center">
            <div className="w-full flex justify-center">
              {i === 0 && <MiniBoard fen={MINI_FEN} />}
              {i === 1 && (
                <div className="relative w-full max-w-[168px]">
                  <MiniBoard fen="" faded />
                  <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                    <span className="w-12 h-12 rounded-full bg-[#101b2f]/85 border border-white/15 flex items-center justify-center">
                      <EyeOff className="w-6 h-6 text-pink-300" />
                    </span>
                  </span>
                </div>
              )}
              {i === 2 && (
                <div className="w-full max-w-[168px] aspect-square flex flex-col items-center justify-center gap-3" aria-hidden="true">
                  <span className="w-full rounded-xl bg-[#0b1424] border border-white/15 px-4 py-3 text-2xl font-bold text-white tabular-nums tracking-wide">{MINI_MATE}</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#39ff88]/15 px-3 py-1 text-xs font-bold text-[#39ff88]">
                    <Check className="w-3.5 h-3.5" /> Checkmate
                  </span>
                </div>
              )}
            </div>
            <div>
              <span className="mx-auto mb-2 w-7 h-7 rounded-full bg-pink-400/15 text-pink-300 text-sm font-bold flex items-center justify-center">{i + 1}</span>
              <span className="block text-base font-bold text-white">{step.title}</span>
              <span className="block mt-0.5 text-sm font-medium text-white/65 leading-snug">{step.text}</span>
            </div>
          </li>
        ))}
      </ol>
    ),
  },
  {
    id: 'books',
    title: 'Chess eBooks with Premium',
    icon: BookOpen,
    tint: 'bg-fuchsia-300/15 text-fuchsia-300',
    text: 'Seven chess books as PDF files, with diagrams, plans, traps and exercises. Every book is included with Premium, with nothing more to buy.',
    points: ['Openings, endgames, tactics and checkmate patterns', 'Exercises with solutions', 'Yours to keep'],
    links: [
      { href: '/ebooks', label: 'See the books' },
      { href: '/pricing', label: 'See Premium' },
    ],
    extra: (
      <ul className="grid grid-cols-4 sm:grid-cols-7 gap-3" data-testid="book-covers">
        {EBOOKS.map((book) => (
          <li key={book.slug}>
            <a href="/ebooks" title={book.title} className="block">
              <img
                src={`/covers/${book.slug}-sm.webp`}
                srcSet={`/covers/${book.slug}-sm.webp 240w, /covers/${book.slug}.webp 480w`}
                sizes="(min-width: 640px) 120px, 25vw"
                alt={book.title}
                width={480}
                height={720}
                loading="lazy"
                className="w-full h-auto rounded-lg border border-white/10 shadow-[0_8px_20px_rgba(4,9,20,0.5)] transition-transform duration-150 hover:-translate-y-1"
              />
            </a>
          </li>
        ))}
      </ul>
    ),
  },
];

/** Why a free account helps: three reasons, each with an icon, for a guest. */
const ACCOUNT_WHY: WhyItem[] = [
  { icon: Save, title: 'Your training is saved', text: 'Woodpecker cycles, streaks and runs are kept, so you go on where you stopped.' },
  { icon: ChartColumn, title: 'Statistics and charts', text: 'Time, accuracy and puzzles solved, day by day.' },
  { icon: Smartphone, title: 'Every device', text: 'Start on your laptop, keep going on your phone.' },
];

/** A section's heading, centred: a small coloured word over it, and a line of text under it if there is one. */
function SectionHead({ eyebrow, title, text, tone }: { eyebrow: string; title: string; text?: string; tone: string }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <span className={`text-xs font-bold uppercase tracking-[0.14em] ${tone}`}>{eyebrow}</span>
      <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">{title}</h2>
      {text && <p className="max-w-[62ch] text-base sm:text-lg font-medium text-white/65 leading-relaxed">{text}</p>}
    </div>
  );
}

/** Three cards under the introduction, as links: the three things the site is built on. */
const STATS = [
  { icon: Repeat, value: 'Woodpecker Method', label: 'Cycle tactics for pattern retention', href: '/woodpecker', tint: 'bg-[#39ff88]/12 text-[#39ff88]' },
  { icon: EyeOff, value: 'Blindfold Training', label: 'Mental board visualization exercises', href: '/blindfold', tint: 'bg-[#39ff88]/12 text-[#39ff88]' },
  { icon: Cpu, value: 'Stockfish Analysis', label: 'Instant engine feedback on every move', href: '/analysis', tint: 'bg-[#39ff88]/12 text-[#39ff88]' },
];

const FEATURES = [
  {
    icon: Repeat,
    title: 'Repetition cycles',
    text: 'Solve the same set of puzzles several times. Patterns move from slow calculation to instant recognition.',
    tint: 'bg-amber-300/15 text-amber-300',
  },
  {
    icon: TrendingUp,
    title: 'Time and accuracy per cycle',
    text: 'Every cycle is timed, so you see yourself get faster on the same positions without more mistakes.',
    tint: 'bg-[#39ff88]/15 text-[#39ff88]',
  },
  {
    icon: EyeOff,
    title: 'Blindfold training',
    text: 'Memorize the position, the pieces vanish, find the mate. Drills for colours, checks and knight moves too.',
    tint: 'bg-pink-400/15 text-pink-300',
  },
  {
    icon: RotateCcw,
    title: 'Mistake review',
    text: 'After each cycle, go over the puzzles you missed and fix the patterns you got wrong.',
    tint: 'bg-sky-300/15 text-sky-300',
  },
];

const SCREENS = [
  { shot: SHOTS.woodpecker, caption: 'Time and accuracy for every cycle' },
  { shot: SHOTS.survival, caption: 'Puzzle Survival: three lives, how far can you go?' },
];

/** How to start a Woodpecker set, under the method: the choices of the settings, in order. */
const START_STEPS = [
  'Pick a set of puzzles. 50 to 100 is a good first set.',
  'Choose how many cycles and how hard the puzzles are, from Easy to Expert.',
  'Solve the set, then solve it again, faster. After each cycle, review the puzzles you missed.',
];

const METHOD_STEPS = [
  {
    title: 'Why repetition matters',
    text: 'New puzzles test you; the same puzzles teach you. Seeing the same patterns again trains you to spot them without calculating.',
  },
  {
    title: 'Tracked for you',
    text: 'You choose how many puzzles and cycles. The site keeps the set, times every cycle and shows how much faster you got.',
  },
];

/** A phone around a screenshot of the site. */
function Phone({ shot, className = '', lazy = false }: { shot: { src: string; alt: string }; className?: string; lazy?: boolean }) {
  return (
    <div className={`rounded-[1.9rem] border-[6px] border-[#0b1424] ring-1 ring-white/20 bg-[#0b1424] overflow-hidden shadow-[0_20px_50px_rgba(4,9,20,0.55)] ${className}`}>
      <img
        src={shot.src}
        srcSet={`${shot.src.replace(/\.webp$/, '-520.webp')} 520w, ${shot.src} 780w`}
        sizes="250px"
        alt={shot.alt}
        width={780}
        height={1800}
        loading={lazy ? 'lazy' : undefined}
        className="w-full h-auto block rounded-[1.4rem]"
      />
    </div>
  );
}

export default function WelcomeIntro({
  signedIn,
  premium,
  afterHero,
  heroAside,
}: {
  signedIn: boolean;
  premium: boolean;
  /** Shown right under the introduction. */
  afterHero?: ReactNode;
  /** Shown beside the introduction in place of the phone screenshots (the home page puts the daily puzzle there). */
  heroAside?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-10" data-testid="welcome">
      {/* The introduction straight on the page, no card: the text on the left (centred on a phone) and the daily
          puzzle on the right (under the text on a phone). */}
      <section className="grid gap-8 lg:gap-12 grid-cols-[minmax(0,1fr)] lg:grid-cols-[1.15fr_1fr] items-center pt-1 sm:pt-4" data-testid="welcome-hero">
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left gap-4 sm:gap-5">
          <span className="rounded-full bg-[#39ff88]/10 border border-[#39ff88]/30 px-3 py-1 text-xs font-bold text-[#39ff88]">
            Built on the Woodpecker Method
          </span>
          <h1 className="text-[30px] leading-[1.15] sm:text-5xl lg:text-[42px] xl:text-[46px] sm:leading-[1.1] font-bold text-white tracking-tight lg:whitespace-nowrap">
            <span className="block">Spot tactics faster.</span>
            <span className="block">See the board in your head.</span>
          </h1>
          <p className="hidden sm:block max-w-[52ch] text-base sm:text-lg font-medium text-white/70 leading-relaxed">
            Repeat Woodpecker puzzle cycles until patterns are automatic, and train blindfold mates without seeing the pieces.
          </p>
          {/* One main button; Try Blindfold beside it from a tablet on (on a phone the main button alone, full width). */}
          <div className="w-full sm:w-auto flex flex-col sm:flex-row gap-3 pt-1">
            <a href="/woodpecker" data-testid="welcome-start" className={`${PRIMARY_BUTTON_CLASS} sm:w-auto px-5 flex items-center justify-center gap-2 no-underline`}>
              Start training <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href="/blindfold"
              data-testid="welcome-blindfold-try"
              className={`${SECONDARY_BUTTON_CLASS} !min-h-[48px] !text-base !font-bold hidden sm:flex sm:w-auto px-5 items-center justify-center no-underline transition-all duration-150 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0`}
            >
              Try Blindfold
            </a>
          </div>
          <p className="flex flex-wrap items-center justify-center lg:justify-start gap-x-2.5 gap-y-1 text-sm font-medium text-white/55" data-testid="welcome-proof">
            <span className="hidden sm:inline">3M+ monthly views on Instagram</span>
            <span className="sm:hidden">3M+ views</span>
            <span aria-hidden="true">•</span>
            <span className="hidden sm:inline">Free to start</span>
            <span className="sm:hidden">Free</span>
            <span aria-hidden="true">•</span>
            <span>No ads</span>
          </p>
        </div>
        {heroAside ? (
          // Something to do right away (the daily puzzle). On a phone it comes under the headline and the button.
          <div className="flex justify-center lg:justify-end" data-testid="welcome-aside">
            {heroAside}
          </div>
        ) : (
          // Two whole phones, side by side, the left one a little lower. Hidden on a phone, where they would be too small.
          <div className="hidden sm:flex justify-center items-start gap-4 sm:gap-5">
            <Phone shot={SHOTS.survival} className="w-[44%] max-w-[250px] mt-12" />
            <Phone shot={SHOTS.woodpecker} className="w-[44%] max-w-[250px]" />
          </div>
        )}
      </section>

      {afterHero}

      {/* Three numbers under the introduction, like badges: what the site is built on. */}
      <ul className="grid gap-3 sm:grid-cols-3" aria-label="At a glance" data-testid="welcome-stats">
        {STATS.map((stat) => {
          const Icon = stat.icon;
          return (
            <li key={stat.value}>
              <a
                href={stat.href}
                className={`${CARD} h-full px-5 py-4 flex flex-col gap-3 no-underline transition-colors duration-150 hover:border-[#39ff88]/40 focus-visible:outline-2 focus-visible:outline-[#39ff88]`}
              >
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${stat.tint}`}>
                  <Icon className="w-5 h-5" aria-hidden={true} />
                </span>
                <span className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-base font-bold text-white tracking-tight">{stat.value}</span>
                  <span className="text-sm font-medium text-white/60">{stat.label}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>

      <section className="flex flex-col gap-8 pt-6" aria-label="Features" data-testid="welcome-features">
        <SectionHead eyebrow="Core features" title="Everything you need to improve" tone="text-[#39ff88]" />
        <ul className="grid gap-4 sm:grid-cols-2">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <li key={feature.title} className={`${CARD} p-6 flex flex-col gap-3`}>
                <span className={`w-11 h-11 rounded-xl flex items-center justify-center ${feature.tint}`}>
                  <Icon className="w-5 h-5" aria-hidden={true} />
                </span>
                <h3 className="text-lg font-bold text-white tracking-tight">{feature.title}</h3>
                <p className="text-[15px] font-medium text-white/65 leading-relaxed">{feature.text}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-8 pt-6" aria-label="The site on a phone" data-testid="welcome-screens">
        <SectionHead eyebrow="Platform overview" title="Built for focused training" tone="text-sky-300" />
        <ul className="grid grid-cols-2 gap-6 sm:gap-10 max-w-[620px] mx-auto w-full">
          {SCREENS.map((screen) => (
            <li key={screen.shot.src} className="flex flex-col items-center gap-4 text-center">
              <Phone shot={screen.shot} className="w-full max-w-[250px]" lazy />
              <span className="text-sm sm:text-base font-semibold text-white/75">{screen.caption}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="woodpecker" className={`${CARD} px-6 py-10 sm:px-12 sm:py-14 flex flex-col gap-8`} aria-label="The Woodpecker Method" data-testid="welcome-method">
        <SectionHead
          eyebrow="The method"
          title="Built on the Woodpecker Method"
          tone="text-amber-300"
          text="Made popular by GM Axel Smith and GM Hans Tikkanen. Instead of solving endless new puzzles, you solve the same set over several cycles, and each cycle you recognize the patterns faster."
        />
        <ol className="grid gap-8 md:grid-cols-2 max-w-[860px] mx-auto">
          {METHOD_STEPS.map((step, i) => (
            <li key={step.title} className="flex items-start gap-4">
              <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-sm font-bold ${i === 0 ? 'bg-sky-300/15 text-sky-300' : 'bg-amber-300/15 text-amber-300'}`}>{i + 1}</span>
              <span className="flex flex-col gap-1.5">
                <span className="text-lg font-bold text-white">{step.title}</span>
                <span className="text-[15px] font-medium text-white/65 leading-relaxed">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>
        <div className="max-w-[860px] w-full mx-auto rounded-2xl bg-[#101b2f] border border-white/10 p-5 sm:p-7 flex flex-col gap-4" data-testid="welcome-method-start">
          <h3 className="text-lg font-bold text-white">How to start</h3>
          <p className="text-[15px] font-medium text-white/65 leading-relaxed">
            For players who know the basic tactics but miss them in their own games, or take too long to find them.
          </p>
          <ol className="flex flex-col gap-3">
            {START_STEPS.map((step, i) => (
              <li key={step} className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-amber-300/15 text-amber-300 text-sm font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                <span className="text-[15px] font-medium text-white/80 leading-relaxed pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
          <a href="/woodpecker" className={`${PRIMARY_BUTTON_CLASS} sm:w-auto sm:self-start px-5 flex items-center justify-center gap-2 no-underline`}>
            Start a Woodpecker set <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
        <a href="/about" className="self-center inline-flex items-center gap-1.5 text-sm font-bold text-sky-300 no-underline hover:underline underline-offset-2">
          Learn more about the Woodpecker Method <ArrowRight className="w-4 h-4" aria-hidden={true} />
        </a>
      </section>

      <section id="blindfold" className={`${CARD} px-6 py-10 sm:px-12 sm:py-14 flex flex-col gap-8`} aria-label="Blindfold training" data-testid="welcome-blindfold">
        <SectionHead
          eyebrow="Blindfold training"
          title="See the board in your head"
          tone="text-pink-300"
          text="Memorize the position, then the pieces vanish and you find the checkmate from memory. It is the skill behind calculating long lines, and it can be trained."
        />
        {GUIDES.find((guide) => guide.id === 'blindfold')!.extra}
        <a href="/blindfold" className="self-center inline-flex items-center gap-1.5 py-2.5 text-sm font-bold text-pink-300 no-underline hover:underline underline-offset-2">
          Try blindfold training <ArrowRight className="w-4 h-4" aria-hidden={true} />
        </a>
      </section>

      <section className="flex flex-col gap-8 pt-6" aria-label="Chess eBooks" data-testid="welcome-books">
        <SectionHead
          eyebrow="With Premium"
          title="Seven chess eBooks included"
          tone="text-fuchsia-300"
          text="Openings, endgames, tactics and checkmate patterns as PDF files, with exercises and solutions. Yours to keep."
        />
        {GUIDES.find((guide) => guide.id === 'books')!.extra}
        <a href="/ebooks" className="self-center inline-flex items-center gap-1.5 py-2.5 text-sm font-bold text-fuchsia-300 no-underline hover:underline underline-offset-2">
          See the books <ArrowRight className="w-4 h-4" aria-hidden={true} />
        </a>
      </section>

      {/* The closing call: start for free, and what the account keeps. A guest only. */}
      {!signedIn && (
        <section
          aria-label="Create a free account"
          data-testid="why-account"
          className="rounded-2xl border border-[#39ff88]/25 bg-gradient-to-b from-[#39ff88]/[0.08] to-[#16233b] px-6 py-10 sm:px-12 sm:py-14 flex flex-col items-center gap-8 text-center"
        >
          <SectionHead eyebrow="Free account" title="Start your first cycle today" tone="text-[#39ff88]" />
          <ul className="grid gap-6 sm:grid-cols-3 max-w-[860px] w-full">
            {ACCOUNT_WHY.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="flex flex-col items-center gap-2">
                  <span className="w-11 h-11 rounded-xl flex items-center justify-center bg-[#39ff88]/15 text-[#39ff88]">
                    <Icon className="w-5 h-5" aria-hidden={true} />
                  </span>
                  <span className="text-base font-bold text-white">{item.title}</span>
                  <span className="text-sm font-medium text-white/65 leading-snug max-w-[30ch]">{item.text}</span>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-col items-center gap-2">
            <a href="/login?tab=signup&next=%2F" data-testid="why-account-signup" className={`${PRIMARY_BUTTON_CLASS} sm:w-auto px-7 flex items-center justify-center gap-2 no-underline`}>
              Create a free account <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <span className="text-sm font-medium text-white/55">Free, no card needed.</span>
          </div>
        </section>
      )}

      {!premium && (
        <section className="flex flex-col gap-8 pt-6" aria-label="Pricing">
          <SectionHead
            eyebrow="Pricing"
            title="Free to train, Premium to go further"
            tone="text-sky-300"
            text="Everything is free to start. Premium opens every Woodpecker and Blindfold option and the e-books."
          />
          <div data-testid="welcome-premium">
            <PricingPlans
              action={(plan) =>
                plan === 'free' ? (
                  <a href="/login?tab=signup&next=%2F" className={`${SECONDARY_BUTTON_CLASS} !min-h-[48px] flex items-center justify-center no-underline`}>
                    Create a free account
                  </a>
                ) : (
                  <a href="/pricing" className={`${plan === 'yearly' ? PRIMARY_BUTTON_CLASS : `${SECONDARY_BUTTON_CLASS} !min-h-[48px]`} flex items-center justify-center no-underline`}>
                    {`Choose ${plan} plan`}
                  </a>
                )
              }
            />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a href="/pricing" className={`${SECONDARY_BUTTON_CLASS} sm:w-auto px-5 flex items-center justify-center no-underline`}>
              Compare the plans and subscribe
            </a>
            <span className="text-sm font-medium text-white/60">Payment is handled by Dodo Payments. Cancel at any time.</span>
          </div>
        </section>
      )}

      {/* Common questions (utils/faq.ts): the same list goes to search engines as FAQPage data. */}
      <PageFaq path="/" />
    </div>
  );
}
