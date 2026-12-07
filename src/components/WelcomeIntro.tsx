// What Home shows instead of empty statistics: to a visitor who has not trained yet (a first visit, or after signing
// out, when this browser holds no results) it says what the site is, with the daily puzzle (or two phone screenshots)
// beside it, and shows the prices. Login is at the top right of the page, not here: this card has one main button.
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  ChartColumn,
  Check,
  EyeOff,
  ListOrdered,
  Repeat,
  Save,
  ShieldCheck,
  Smartphone,
  Swords,
  TrendingUp,
  UserPlus,
  Zap,
} from 'lucide-react';
import { PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from './panelUi';
import PricingPlans from './PricingPlans';
import { EBOOKS } from '../utils/ebooks';
import { loadPieceSprites } from '../utils/forceDark';

const CARD = 'bg-[#16233b] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)]';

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
  /** Why it works, three reasons with an icon each; shown in place of the plain list of points. */
  why?: WhyItem[];
  links: Array<{ href: string; label: string }>;
  /** Something extra under the text: an example, the steps, the covers. */
  extra: ReactNode;
}

/** The same 50 puzzles, three cycles: the time falls. Only an example, to show the idea. */
const CYCLE_EXAMPLE = [
  { cycle: 1, time: '18:40', seconds: 1120 },
  { cycle: 2, time: '11:20', seconds: 680 },
  { cycle: 3, time: '7:05', seconds: 425 },
].map((row, _i, all) => ({
  ...row,
  width: `${Math.round((row.seconds / all[0].seconds) * 100)}%`,
  faster: row.cycle === 1 ? null : `${Math.round((1 - row.seconds / all[0].seconds) * 100)}% faster`,
}));

const BLINDFOLD_STEPS = [
  { title: 'Memorize', text: 'The position stays for 5 to 20 seconds.' },
  { title: 'The pieces vanish', text: 'Only the empty board is left.' },
  { title: 'Type the move', text: 'Find the checkmate and type it.' },
];

/** A mate in one for White (Qxf7#), the position of the first step. */
const MINI_FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR';
const MINI_MATE = 'Qxf7#';

const MINI_LIGHT = '#eeeed2';
const MINI_DARK = '#779656';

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
      loadPieceSprites('cburnett', codes, Math.max(24, Math.ceil(sq))).then(draw).catch(() => {});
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
    id: 'woodpecker',
    title: 'The Woodpecker Method',
    icon: Repeat,
    tint: 'bg-amber-300/15 text-amber-300',
    text: 'Solve one fixed set of puzzles, then the same set again, faster each time. Seeing the same positions over and over turns patterns into habit, so you spot them at a glance in your own games.',
    points: ['You choose the number of puzzles and cycles', 'Time and accuracy for every cycle', 'A review of the puzzles you missed'],
    why: [
      { icon: Zap, title: 'Patterns become automatic', text: 'Seeing the same positions again turns long calculation into quick recognition.' },
      { icon: TrendingUp, title: 'You see the progress', text: 'Every cycle is timed, so you watch yourself get faster on the same puzzles.' },
      { icon: Swords, title: 'Puzzles from real games', text: 'From the Lichess database, from easy to expert, endgames or every phase.' },
    ],
    links: [
      { href: '/woodpecker', label: 'Start a Woodpecker set' },
      { href: '/about', label: 'Read more' },
    ],
    extra: (
      <div data-testid="cycle-example">
        <p className="text-xs font-bold uppercase tracking-wider text-white/50">Example: the same 50 puzzles, three cycles</p>
        <ol className="mt-3 grid gap-3 sm:grid-cols-3">
          {CYCLE_EXAMPLE.map((row) => (
            <li key={row.cycle} className="rounded-xl bg-[#101b2f] border border-white/10 px-4 py-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-white/70">Cycle {row.cycle}</span>
                {row.faster ? (
                  <span className="rounded-full bg-[#39ff88]/15 px-2.5 py-0.5 text-xs font-bold text-[#39ff88]">{row.faster}</span>
                ) : (
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold text-white/60">First time</span>
                )}
              </div>
              <p className="text-4xl font-bold text-white tracking-tight tabular-nums">{row.time}</p>
              <span className="h-2.5 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
                <span className="block h-full rounded-full bg-gradient-to-r from-amber-300 to-[#39ff88]" style={{ width: row.width }} />
              </span>
            </li>
          ))}
        </ol>
      </div>
    ),
  },
  {
    id: 'blindfold',
    title: 'Blindfold training',
    icon: EyeOff,
    tint: 'bg-pink-400/15 text-pink-300',
    text: 'Memorize the position, then the pieces vanish and you find the checkmate from memory. Seeing the board in your head is the skill behind calculating long lines, and it can be trained.',
    points: ['Mate in 1, 2 or 3', 'Drills: colours, checks, attacks, knight moves and more', 'Rebuild a position from memory'],
    why: [
      { icon: Brain, title: 'Calculate deeper lines', text: 'Holding the position in your head is what long calculation needs.' },
      { icon: ShieldCheck, title: 'Fewer blunders', text: 'You notice hanging pieces and checks before you move, not after.' },
      { icon: ListOrdered, title: 'One step at a time', text: 'From colours and knight moves to mate in 1, 2 or 3 from memory.' },
    ],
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
                src={`/covers/${book.slug}.webp`}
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

/** One reason with its icon in the given colour (a guide's tint, or green for the account). */
function WhyCard({ item, tint }: { item: WhyItem; tint: string }) {
  const Icon = item.icon;
  return (
    <li className="flex items-start gap-3.5 rounded-xl bg-[#101b2f]/70 border border-white/10 px-4 py-3.5 transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0">
      <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${tint}`}>
        <Icon className="w-[18px] h-[18px]" aria-hidden={true} />
      </span>
      <span className="flex flex-col gap-0.5 min-w-0">
        <span className="text-[15px] font-bold text-white">{item.title}</span>
        <span className="text-sm font-medium text-white/70 leading-snug">{item.text}</span>
      </span>
    </li>
  );
}

/** A phone around a screenshot of the site. */
function Phone({ shot, className = '' }: { shot: { src: string; alt: string }; className?: string }) {
  return (
    <div className={`rounded-[1.9rem] border-[6px] border-[#0b1424] ring-1 ring-white/20 bg-[#0b1424] overflow-hidden shadow-[0_20px_50px_rgba(4,9,20,0.55)] ${className}`}>
      <img src={shot.src} alt={shot.alt} width={780} height={1800} className="w-full h-auto block rounded-[1.4rem]" />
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
      <section className={`${CARD} p-6 sm:p-9 grid gap-8 grid-cols-[minmax(0,1fr)] lg:grid-cols-[1.2fr_1fr] items-center`}>
        <div className="flex flex-col gap-4">
          <span className="self-start rounded-full bg-[#39ff88]/10 border border-[#39ff88]/30 px-3 py-1 text-xs font-bold text-[#39ff88]">
            Built on the Woodpecker Method
          </span>
          <h2 className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-[1.1]">Spot tactics faster. See the board in your head.</h2>
          <p className="max-w-[56ch] text-base sm:text-lg font-medium text-white/80 leading-relaxed">
            Free chess training built on two proven methods. With Woodpecker you solve the same puzzles until the patterns are
            automatic. With blindfold drills you learn to calculate without looking at the board.
          </p>
          {/* One main button, Start training; Create account beside it (under it on a phone). Login is at the top right. */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-1">
            <a href="/woodpecker" data-testid="welcome-start" className={`${PRIMARY_BUTTON_CLASS} sm:w-auto px-5 flex items-center justify-center gap-2 no-underline`}>
              Start training <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            {!signedIn && (
              <a
                href="/login?tab=signup&next=%2F"
                data-testid="welcome-signup"
                className={`${SECONDARY_BUTTON_CLASS} sm:w-auto px-4 flex items-center justify-center no-underline transition-all duration-150 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0`}
              >
                Create account
              </a>
            )}
          </div>
          {!signedIn && (
            <p className="text-sm font-medium text-white/60">
              Try Woodpecker and Blindfold without an account. A free account keeps your results on every device.
            </p>
          )}
        </div>
        {heroAside ? (
          // Something to do right away (the daily puzzle), on every screen size: under the text on a phone.
          <div className="flex justify-center" data-testid="welcome-aside">
            {heroAside}
          </div>
        ) : (
          // Two whole phones, side by side, the left one a little lower: the board and the panel under it show in full.
          // Hidden on a phone, where the screenshots would be too small to read.
          <div className="hidden sm:flex justify-center items-start gap-4 sm:gap-5">
            <Phone shot={SHOTS.survival} className="w-[44%] max-w-[250px] mt-12" />
            <Phone shot={SHOTS.woodpecker} className="w-[44%] max-w-[250px]" />
          </div>
        )}
      </section>

      {afterHero}

      <section className="flex flex-col gap-4" aria-label="How the training works" data-testid="welcome-guides">
        <h3 className="text-2xl font-bold text-white tracking-tight">How the training works</h3>
        <div className="flex flex-col gap-5">
          {GUIDES.map((guide) => {
            const Icon = guide.icon;
            return (
              <article key={guide.id} id={guide.id} className={`${CARD} p-5 sm:p-7 flex flex-col gap-5`}>
                <h4 className="flex items-center gap-3 text-xl sm:text-2xl font-bold text-white tracking-tight">
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${guide.tint}`}>
                    <Icon className="w-5 h-5" aria-hidden={true} />
                  </span>
                  {guide.title}
                </h4>
                {/* The text and the list side by side, both under the title. */}
                <div className="grid gap-4 md:grid-cols-[1.3fr_1fr] items-start">
                  <div className="flex flex-col gap-3">
                    <p className="text-[15px] font-medium text-white/80 leading-relaxed">{guide.text}</p>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1">
                      {guide.links.map((link) => (
                        <a key={link.href} href={link.href} className="inline-flex items-center gap-1.5 text-sm font-bold text-[#39ff88] no-underline hover:underline underline-offset-2">
                          {link.label} <ArrowRight className="w-4 h-4" aria-hidden={true} />
                        </a>
                      ))}
                    </div>
                  </div>
                  {guide.why ? (
                    <ul className="flex flex-col gap-2" data-testid={`why-${guide.id}`}>
                      {guide.why.map((item) => (
                        <WhyCard key={item.title} item={item} tint={guide.tint} />
                      ))}
                    </ul>
                  ) : (
                  <ul className="flex flex-col gap-2 md:pt-1">
                    {guide.points.map((point) => (
                      <li key={point} className="flex items-start gap-2 text-sm font-medium text-white/75 leading-snug">
                        <Check className="w-4 h-4 text-[#39ff88] shrink-0 mt-px" aria-hidden={true} /> {point}
                      </li>
                    ))}
                  </ul>
                  )}
                </div>
                <div className="border-t border-white/10 pt-5">{guide.extra}</div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Under Woodpecker and Blindfold: what a free account adds, for a guest. */}
      {!signedIn && (
        <section
          aria-label="Why create a free account"
          data-testid="why-account"
          className="rounded-2xl border border-[#39ff88]/30 bg-gradient-to-br from-[#39ff88]/[0.10] via-[#16233b] to-[#16233b] shadow-[0_16px_44px_rgba(4,9,20,0.45)] p-5 sm:p-7 flex flex-col gap-5"
        >
          <h3 className="flex items-center gap-3 text-xl sm:text-2xl font-bold text-white tracking-tight">
            <span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-[#39ff88]/15 text-[#39ff88]">
              <UserPlus className="w-5 h-5" aria-hidden={true} />
            </span>
            Why create a free account?
          </h3>
          <ul className="grid gap-2 md:grid-cols-3 md:gap-4">
            {ACCOUNT_WHY.map((item) => (
              <WhyCard key={item.title} item={item} tint="bg-[#39ff88]/15 text-[#39ff88]" />
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3">
            <a href="/login?tab=signup&next=%2F" data-testid="why-account-signup" className={`${PRIMARY_BUTTON_CLASS} sm:w-auto px-5 flex items-center justify-center no-underline`}>
              Create a free account
            </a>
            <span className="text-sm font-medium text-white/60">Free, no card needed.</span>
          </div>
        </section>
      )}

      {!premium && (
        <section className="flex flex-col gap-4" aria-label="Pricing">
          <div>
            <h3 className="text-2xl font-bold text-white tracking-tight">Free to train, Premium to go further</h3>
            <p className="mt-1 text-[15px] font-medium text-white/70 leading-relaxed max-w-[70ch]">
              Everything is free to start. Premium opens every Woodpecker and Blindfold option and the e-books.
            </p>
          </div>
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
          <div className="flex flex-wrap items-center gap-3">
            <a href="/pricing" className={`${SECONDARY_BUTTON_CLASS} sm:w-auto px-5 flex items-center justify-center no-underline`}>
              Compare the plans and subscribe
            </a>
            <span className="text-sm font-medium text-white/60">Payment is handled by Dodo Payments. Cancel at any time.</span>
          </div>
        </section>
      )}
    </div>
  );
}
