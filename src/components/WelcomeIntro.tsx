// What Home shows to a visitor without an account: what the site is, with the daily puzzle beside it, the
// visitor's own games, the two main trainings, the other ways to train, the prices and the common questions. Log in and Sign up are in the top bar.
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowRight, Check, EyeOff, Heart, X } from 'lucide-react';
import { PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from './panelUi';
import GamesSearch from './GamesSearch';
import { MenuIcon } from './menuItems';
import PricingPlans from './PricingPlans';
import PageFaq from './PageFaq';
import { loadPieceSprites } from '../utils/forceDark';
import { DEFAULT_APPEARANCE } from '../utils/appearance';
import { wantToBuy } from '../utils/planChoice';
import { PREMIUM_TRIAL_DAYS } from '../utils/premium';

/** A mate in one for White (Qxf7#), the position of the blindfold example. */
const MINI_FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR';
const MINI_MATE = 'Qxf7#';

// The small boards on Home use the default look of the site (Maple board, Merida pieces).
const MINI_LIGHT = '#debd91';
const MINI_DARK = '#b87541';

/**
 * A small board for the example, drawn from a FEN (pieces only; "" for an empty one), or a strip of one: `ranks` of its
 * ranks, the FEN having only those, from an even rank down. Drawn on a canvas like the big
 * board: Samsung Internet's dark mode darkens CSS squares and turns <img> black pieces white, but leaves a canvas alone.
 */
function MiniBoard({ fen, faded = false, ranks = 8, className = 'max-w-[200px] rounded-lg border border-white/15 shadow-[0_10px_26px_rgba(0,0,0,0.5)]' }: { fen: string; faded?: boolean; ranks?: number; className?: string }) {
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
      canvas.height = Math.round(sq * ranks);
      for (let i = 0; i < ranks * 8; i++) {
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
  }, [fen, px, ranks]);

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full ${className} ${faded ? 'opacity-70' : ''}`}
      style={{ aspectRatio: `8 / ${ranks}` }}
      aria-hidden="true"
    />
  );
}

/** A section's heading, centred: a small coloured word over it, and a line of text under it if there is one. */
function SectionHead({ eyebrow, title, text, tone }: { eyebrow: string; title: string; text?: string; tone: string }) {
  return (
    <div className="flex flex-col items-center gap-2 sm:gap-3 text-center">
      <span className={`text-xs font-bold uppercase tracking-[0.14em] ${tone}`}>{eyebrow}</span>
      <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">{title}</h2>
      {text && <p className="max-w-[62ch] text-base sm:text-lg font-medium text-white/65 leading-relaxed">{text}</p>}
    </div>
  );
}

/** An example of what repeating a set does: the same puzzles, less time in every cycle. */
const CYCLES = [
  { label: 'Cycle 1', width: 100, time: '42 min', opacity: 0.55 },
  { label: 'Cycle 2', width: 64, time: '27 min', opacity: 0.7 },
  { label: 'Cycle 3', width: 38, time: '16 min', opacity: 0.85 },
  { label: 'Cycle 4', width: 22, time: '9 min', opacity: 1 },
];

const HERO_POINTS = ['Free to start', '120,000+ puzzles', '12 languages'];

/**
 * Four ranks of a board over the whole width of a card, with an arrow or a lit square. Squares are counted from the top
 * left corner of the strip: [column, row]. The positions are real ones from the pages behind the cards.
 */
function Strip({ fen, arrow, lit, faded }: { fen: string; arrow?: [number, number, number, number]; lit?: [number, number]; faded?: boolean }) {
  return (
    <>
      <MiniBoard fen={fen} ranks={4} faded={faded} className="" />
      {(arrow || lit) && (
        <svg viewBox="0 0 8 4" className="absolute inset-0 h-full w-full" aria-hidden="true">
          {lit && <rect x={lit[0]} y={lit[1]} width="1" height="1" fill="#39ff88" />}
          {arrow && (() => {
            const [x1, y1, x2, y2] = arrow.map((n) => n + 0.5);
            const long = Math.hypot(x2 - x1, y2 - y1);
            const [dx, dy] = [(x2 - x1) / long, (y2 - y1) / long];
            // The line ends where the head begins.
            const [bx, by] = [x2 - dx * 0.42, y2 - dy * 0.42];
            return (
              <g fill="#15a34a" stroke="#15a34a" opacity="0.9">
                <line x1={x1} y1={y1} x2={bx} y2={by} strokeWidth="0.2" strokeLinecap="round" />
                <path stroke="none" d={`M${x2} ${y2}L${bx - dy * 0.3} ${by + dx * 0.3}L${bx + dy * 0.3} ${by - dx * 0.3}Z`} />
              </g>
            );
          })()}
        </svg>
      )}
    </>
  );
}

const SCENE_CLASS = 'absolute inset-0 flex items-center justify-center';
const BUBBLE_CLASS = 'rounded-lg sm:rounded-xl bg-[#0a0a0a]/95 px-2 py-1 sm:px-3 sm:py-1.5 text-sm sm:text-lg font-bold leading-none';

/** The picture of a card: a glimpse of the game itself. Every one is as high as four ranks of a board. */
function Scene({ id }: { id: string }): ReactNode {
  switch (id) {
    case 'mate-in-2':
      return <Strip fen="2K1k1b1/4pppN/4R1Q1/8" />;
    case 'endgame-trainer':
      return <Strip fen="1r4k1/R7/6K1/6P1" />;
    case 'opening-trainer':
      // After 1.e4 e5 2.Nf3 Nc6: the bishop goes to c4.
      return <Strip fen="4P3/5N2/PPPP1PPP/RNBQKB1R" arrow={[5, 3, 2, 0]} />;
    case 'analysis':
      // The same opening from the other side, after 3.Bc4: Stockfish likes 3...Bc5 best, and White stands 0.2 better.
      return (
        <>
          <Strip fen="r1bqkbnr/pppp1ppp/2n5/4p3" arrow={[5, 0, 2, 3]} />
          <span className={`${BUBBLE_CLASS} absolute right-2 bottom-2 tabular-nums text-white`} dir="ltr">+0.2</span>
        </>
      );
    case 'coordinates':
      return (
        <>
          <Strip fen="8/8/8/8" lit={[4, 2]} />
          <span className={SCENE_CLASS}>
            <span className={`${BUBBLE_CLASS} -translate-y-1/2 !text-xl sm:!text-3xl text-[#39ff88]`} dir="ltr">e4</span>
          </span>
        </>
      );
    case 'blindfold-play':
      return (
        <>
          <Strip fen="" faded />
          <span className={`${SCENE_CLASS} gap-1.5 sm:gap-2.5`} dir="ltr">
            <span className={`${BUBBLE_CLASS} text-white`}>1. e4</span>
            <span className={`${BUBBLE_CLASS} text-[#39ff88]`}>c5</span>
          </span>
        </>
      );
    case 'streak':
      return (
        <span className={`${SCENE_CLASS} flex-col gap-2 sm:gap-3.5`}>
          <span className="text-4xl sm:text-6xl font-extrabold leading-none tabular-nums text-[#39ff88]">5</span>
          <span className="flex gap-1 sm:gap-1.5" dir="ltr">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} className={`flex h-4 w-4 sm:h-6 sm:w-6 items-center justify-center rounded sm:rounded-md ${i < 5 ? 'bg-[#39ff88] text-[#0d0d0d]' : 'bg-[#e5484d] text-white'}`}>
                {i < 5 ? <Check className="h-3 w-3 sm:h-4 sm:w-4" strokeWidth={3.5} /> : <X className="h-3 w-3 sm:h-4 sm:w-4" strokeWidth={3.5} />}
              </span>
            ))}
          </span>
        </span>
      );
    case 'survival':
      return (
        <span className={`${SCENE_CLASS} gap-1.5 sm:gap-3`} dir="ltr">
          {[0, 1, 2].map((i) => (
            <Heart key={i} className={`h-9 w-9 sm:h-14 sm:w-14 ${i < 2 ? 'fill-[#f43f5e] text-[#f43f5e]' : 'fill-white/10 text-white/25'}`} strokeWidth={1.5} />
          ))}
        </span>
      );
    default:
      // Sprint: the clock and what is left of the time.
      return (
        <span className={`${SCENE_CLASS} flex-col gap-2.5 sm:gap-4 px-5 sm:px-10`} dir="ltr">
          <span className="text-4xl sm:text-6xl font-extrabold leading-none tabular-nums text-white">1:42</span>
          <span className="h-1.5 sm:h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            <span className="block h-full w-[57%] rounded-full bg-[#fbbf24]" />
          </span>
        </span>
      );
  }
}

/** The other modes, as links; `id` is the entry of the menu whose icon the card has. A phone shows two in a row, so there one is left out. */
const MORE = [
  { id: 'mate-in-2', href: '/mate-in-2', label: 'Mate in 2 - Extreme', text: 'The puzzles from our reels' },
  { id: 'endgame-trainer', href: '/endgame-trainer', label: 'Endgame Trainer', text: 'Win or hold them against the computer' },
  { id: 'opening-trainer', href: '/opening-trainer', label: 'Opening Trainer', text: 'Play your lines from memory' },
  { id: 'streak', href: '/streak', label: 'Puzzle Streak', text: 'One mistake ends it' },
  { id: 'survival', href: '/survival', label: 'Puzzle Survival', text: 'Three lives, no clock' },
  { id: 'sprint', href: '/sprint', label: 'Puzzle Sprint', text: 'Race the clock' },
  { id: 'coordinates', href: '/coordinates', label: 'Coordinate Training', text: 'Know every square' },
  { id: 'blindfold-play', href: '/blindfold/play', label: 'Blindfold vs Computer', text: 'The pieces are hidden' },
  { id: 'analysis', href: '/analysis', label: 'Board Analysis', text: 'With Stockfish', show: 'max-sm:hidden' },
];

export default function WelcomeIntro({ premium, heroAside }: { premium: boolean; /** Beside the introduction: the daily puzzle. */ heroAside: ReactNode }) {
  // On a phone the questions are closed (they made Home a screen and a half longer); they stay in the page for search engines.
  const phone = typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches;
  return (
    <div className="flex flex-col gap-12 sm:gap-20" data-testid="welcome">
      <section className="grid gap-8 lg:gap-14 grid-cols-[minmax(0,1fr)] lg:grid-cols-[1.08fr_1fr] items-start pt-1">
        {/* Below lg the two buttons stand over the board, so the way in is seen without scrolling; on a phone the text goes under it. */}
        <div className="contents lg:flex lg:flex-col lg:gap-5 lg:self-center">
          <h1 className="max-lg:order-1 max-lg:-mb-3 hero-title text-[2.35rem] sm:text-6xl font-bold text-white tracking-tight leading-[1.04]">
            Spot tactics faster. <span className="block text-[#39ff88]">See the board in your head.</span>
          </h1>
          <p className="max-lg:order-2 max-lg:-mb-3 max-sm:order-5 max-sm:mb-0 max-w-[56ch] text-base sm:text-lg font-medium text-white/75 leading-relaxed">
            Repeat the same puzzles until the patterns are automatic. Then learn to find mates without seeing the pieces.
          </p>
          <div className="max-lg:order-3 max-lg:-mb-2 grid grid-cols-2 sm:flex gap-2 sm:gap-3">
            <a href="/woodpecker?start=1" data-testid="welcome-start" className={`${PRIMARY_BUTTON_CLASS} sm:w-auto max-sm:!px-2 px-7 flex items-center justify-center gap-2 text-center leading-tight no-underline`}>
              Start training <ArrowRight className="max-sm:hidden w-4 h-4" aria-hidden="true" />
            </a>
            <a href="/blindfold/tactics?start=1" data-testid="welcome-try-blindfold" className={`${SECONDARY_BUTTON_CLASS} sm:w-auto max-sm:!px-2 px-6 flex items-center justify-center gap-2 text-center leading-tight no-underline`}>
              <EyeOff className="max-sm:hidden w-4 h-4" aria-hidden="true" /> Try blindfold
            </a>
          </div>
          <ul className="max-lg:order-6 max-lg:-mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-white/65">
            {HERO_POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#39ff88]" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </div>
        <div className="max-lg:order-4 w-full max-lg:max-w-[520px] max-lg:mx-auto" data-testid="welcome-aside">{heroAside}</div>
      </section>

      <GamesSearch wide guest />

      <section className="grid gap-4 sm:gap-5 lg:grid-cols-2" aria-label="The two main trainings" data-testid="welcome-trainings">
        <article className="rounded-3xl border border-white/25 bg-gradient-to-b from-white/[0.10] to-[#171717] to-60% p-5 sm:p-8 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Woodpecker Method</h2>
            <p className="text-base font-medium text-white/70 leading-relaxed">Solve one set, then solve it again, faster. Every cycle is timed.</p>
          </div>
          <div className="rounded-2xl bg-[#0d0d0d] border border-white/10 p-4 sm:p-5 flex flex-col gap-3 flex-1 justify-center">
            <span className="text-sm font-semibold text-white/60">Example: the same 50 puzzles, 4 cycles</span>
            {CYCLES.map((cycle, i) => {
              const last = i === CYCLES.length - 1;
              return (
                <div key={cycle.label} className="grid grid-cols-[72px_minmax(0,1fr)_62px] items-center gap-3 text-sm font-bold">
                  <span className="text-white/75">{cycle.label}</span>
                  <span className="h-7 rounded-lg bg-white/[0.05] overflow-hidden" aria-hidden="true">
                    <span className={`block h-full rounded-lg ${last ? 'bg-[#39ff88]' : 'bg-white'}`} style={{ width: `${cycle.width}%`, opacity: cycle.opacity }} />
                  </span>
                  <span className={`text-end tabular-nums whitespace-nowrap ${last ? 'text-[#39ff88]' : 'text-white'}`}>{cycle.time}</span>
                </div>
              );
            })}
          </div>
          <a href="/woodpecker?start=1" className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}>
            Start a Woodpecker set <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </article>
        <article className="rounded-3xl border border-white/25 bg-gradient-to-b from-white/[0.10] to-[#171717] to-60% p-5 sm:p-8 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Blindfold training</h2>
            <p className="text-base font-medium text-white/70 leading-relaxed">Memorize the position. The pieces vanish. Find the mate.</p>
          </div>
          <div className="rounded-2xl bg-[#0d0d0d] border border-white/10 p-4 sm:p-5 grid grid-cols-2 gap-3 sm:gap-5 flex-1 items-center">
            <div className="flex flex-col items-center gap-2.5 text-center">
              <MiniBoard fen={MINI_FEN} />
              <span className="text-sm font-bold text-white/75">You see this</span>
            </div>
            <div className="flex flex-col items-center gap-2.5 text-center">
              <div className="relative w-full max-w-[200px]">
                <MiniBoard fen="" faded />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="rounded-xl bg-[#0a0a0a]/95 border border-[#39ff88]/50 px-3.5 py-2 text-lg sm:text-xl font-bold text-[#39ff88]">{MINI_MATE}</span>
                </span>
              </div>
              <span className="text-sm font-bold text-white/75">Then only this</span>
            </div>
          </div>
          <a href="/blindfold/tactics?start=1" className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}>
            Try blindfold training <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </article>
      </section>

      <section className="flex flex-col gap-5 sm:gap-7" aria-label="More ways to train" data-testid="welcome-more">
        <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">More ways to train</h2>
        <ul className="grid gap-2.5 sm:gap-3 grid-cols-2 sm:grid-cols-3">
          {MORE.map(({ id, href, label, text, show }) => (
            <li key={href} className={show}>
              <a href={href} className="group h-full rounded-2xl bg-[#171717] border border-white/10 hover:border-[#39ff88]/60 flex flex-col no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]">
                <span className="relative block aspect-[2/1] overflow-hidden rounded-t-[15px] bg-[#0d0d0d]" aria-hidden="true" data-testid={`scene-${id}`}>
                  <Scene id={id} />
                </span>
                <span className="flex items-center gap-4 p-3 sm:p-5">
                  {/* On a phone two cards share the row, and the name needs all of it. */}
                  <span className="max-sm:hidden shrink-0">
                    <MenuIcon id={id} />
                  </span>
                  <span className="flex flex-col gap-1 min-w-0">
                  <span className="text-[15px] max-[379px]:text-sm sm:text-lg font-bold text-white leading-tight hyphens-auto [overflow-wrap:anywhere]">{label}</span>
                  <span className="text-sm font-medium text-white/60 leading-snug">{text}</span>
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      {!premium && (
        <section className="flex flex-col gap-5 sm:gap-8 pt-2 sm:pt-6" aria-label="Pricing">
          <SectionHead
            eyebrow="Pricing"
            title="Free to train, Premium to go further"
            tone="text-white"
            text="Training is free. Premium trains the chances you miss in your own games and opens every option."
          />
          <div data-testid="welcome-premium">
            <PricingPlans
              trialDays={PREMIUM_TRIAL_DAYS}
              action={(plan) =>
                plan === 'free' ? (
                  <a href="/login?tab=signup&next=%2F" rel="nofollow" className={`${SECONDARY_BUTTON_CLASS} !min-h-[48px] flex items-center justify-center no-underline`}>
                    Sign up free
                  </a>
                ) : (
                  // Straight to the sign-up, which says the terms again, and from there to the payment page.
                  <a
                    href="/login?tab=signup&next=%2Fpricing" rel="nofollow"
                    onClick={() => wantToBuy({ plan, trialDays: PREMIUM_TRIAL_DAYS })}
                    data-testid="welcome-buy"
                    className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center no-underline`}
                  >
                    {`Try ${PREMIUM_TRIAL_DAYS} days free`}
                  </a>
                )
              }
            />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a href="/pricing" className={`${SECONDARY_BUTTON_CLASS} sm:w-auto px-5 flex items-center justify-center no-underline`}>
              Compare the plans
            </a>
            <span className="text-sm font-medium text-white/60">Payment is handled by Dodo Payments. Cancel at any time.</span>
          </div>
        </section>
      )}

      {/* Common questions (utils/faq.ts): the same list goes to search engines as FAQPage data. */}
      <PageFaq path="/" collapsible={phone} />
    </div>
  );
}
