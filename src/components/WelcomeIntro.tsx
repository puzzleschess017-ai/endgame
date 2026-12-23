// What Home shows to a visitor without an account: what the site is, with the daily puzzle beside it, the two main
// trainings, the other ways to train, the prices and the common questions. Log in and Sign up are in the top bar.
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ArrowRight,
  Bot,
  Brain,
  Flame,
  Heart,
  Skull,
  Timer,
  Crosshair,
  Cpu,
  Crown,
  BookOpen,
  Check,
  EyeOff,
} from 'lucide-react';
import { PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from './panelUi';
import GamesSearchCard from './GamesSearchCard';
import PricingPlans from './PricingPlans';
import PageFaq from './PageFaq';
import { loadPieceSprites } from '../utils/forceDark';
import { DEFAULT_APPEARANCE } from '../utils/appearance';
import { PREMIUM_TRIAL_DAYS } from '../utils/premium';

/** A mate in one for White (Qxf7#), the position of the blindfold example. */
const MINI_FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR';
const MINI_MATE = 'Qxf7#';

// The small boards on Home use the default look of the site (Maple board, Merida pieces).
const MINI_LIGHT = '#debd91';
const MINI_DARK = '#b87541';

/**
 * A small board for the example, drawn from a FEN (pieces only; "" for an empty one). Drawn on a canvas like the big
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
      className={`block w-full max-w-[200px] aspect-square rounded-lg border border-white/15 shadow-[0_10px_26px_rgba(4,9,20,0.5)] ${faded ? 'opacity-70' : ''}`}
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

const HERO_POINTS = ['No account needed', '120,000+ puzzles', '12 languages'];

/**
 * The other modes, as links. A phone has no game against the computer (the menu leaves it out there too): it gets the
 * Opening Trainer in that place, so the tiles still fill their rows.
 */
const MORE = [
  { href: '/play', label: 'Play vs Computer', text: 'Pick a level and play', icon: Bot, tint: 'text-[#39ff88]', show: 'max-sm:hidden' },
  { href: '/opening-trainer', label: 'Opening Trainer', text: 'Learn your lines', icon: Brain, tint: 'text-orange-200', show: 'sm:hidden' },
  { href: '/mate-in-2', label: 'Mate in 2 - Extreme', text: 'The puzzles from our reels', icon: Skull, tint: 'text-[#39ff88]' },
  { href: '/streak', label: 'Puzzle Streak', text: 'One mistake ends it', icon: Flame, tint: 'text-orange-400' },
  { href: '/survival', label: 'Puzzle Survival', text: 'Three lives', icon: Heart, tint: 'text-rose-400' },
  { href: '/sprint', label: 'Puzzle Sprint', text: 'Race the clock', icon: Timer, tint: 'text-yellow-300' },
  { href: '/coordinates', label: 'Coordinates', text: 'Know every square', icon: Crosshair, tint: 'text-violet-400' },
  { href: '/analysis', label: 'Board Analysis', text: 'With Stockfish', icon: Cpu, tint: 'text-cyan-300' },
  { href: '/endgames', label: 'Theory', text: 'Openings, endgames, tactics', icon: BookOpen, tint: 'text-sky-300' },
  { href: '/world-champions', label: 'World Champions', text: 'Their best games', icon: Crown, tint: 'text-amber-300', show: 'max-sm:hidden' },
];

export default function WelcomeIntro({ premium, heroAside }: { premium: boolean; /** Beside the introduction: the daily puzzle. */ heroAside: ReactNode }) {
  // On a phone the questions are closed (they made Home a screen and a half longer); they stay in the page for search engines.
  const phone = typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches;
  return (
    <div className="flex flex-col gap-12 sm:gap-20" data-testid="welcome">
      <section className="grid gap-8 lg:gap-14 grid-cols-[minmax(0,1fr)] lg:grid-cols-[1.08fr_1fr] items-center pt-1 sm:pt-6">
        {/* On a phone the board comes straight after the heading: most visitors arrive from a puzzle on Instagram. */}
        <div className="contents lg:flex lg:flex-col lg:gap-5">
          <h1 className="max-lg:order-1 max-lg:-mb-3 text-[2.35rem] sm:text-6xl font-bold text-white tracking-tight leading-[1.04]">
            Spot tactics faster. <span className="block text-[#39ff88]">See the board in your head.</span>
          </h1>
          <div className="max-lg:order-3 flex flex-col gap-5">
          <p className="max-w-[46ch] text-base sm:text-xl font-medium text-white/75 leading-relaxed">
            Repeat the same puzzles until the patterns are automatic. Then learn to find mates without seeing the pieces.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <a href="/woodpecker" data-testid="welcome-start" className={`${PRIMARY_BUTTON_CLASS} sm:w-auto px-7 flex items-center justify-center gap-2 no-underline`}>
              Start training <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <a href="/blindfold" data-testid="welcome-try-blindfold" className={`${SECONDARY_BUTTON_CLASS} sm:w-auto px-6 flex items-center justify-center gap-2 no-underline`}>
              <EyeOff className="w-4 h-4" aria-hidden="true" /> Try blindfold
            </a>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-sm font-semibold text-white/65">
            {HERO_POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2">
                <Check className="w-4 h-4 text-[#39ff88]" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
          </div>
        </div>
        <div className="max-lg:order-2 w-full max-lg:max-w-[520px] max-lg:mx-auto" data-testid="welcome-aside">{heroAside}</div>
      </section>

      <GamesSearchCard />

      <section className="grid gap-4 sm:gap-5 lg:grid-cols-2" aria-label="The two main trainings" data-testid="welcome-trainings">
        <article className="rounded-3xl border border-red-400/25 bg-gradient-to-b from-red-400/[0.10] to-[#16233b] to-60% p-5 sm:p-8 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Woodpecker Method</h2>
            <p className="text-base font-medium text-white/70 leading-relaxed">Solve one set, then solve it again, faster. Every cycle is timed.</p>
          </div>
          <div className="rounded-2xl bg-[#101b2f] border border-white/10 p-4 sm:p-5 flex flex-col gap-3 flex-1 justify-center">
            <span className="text-sm font-semibold text-white/60">Example: the same 50 puzzles, 4 cycles</span>
            {CYCLES.map((cycle, i) => {
              const last = i === CYCLES.length - 1;
              return (
                <div key={cycle.label} className="grid grid-cols-[72px_minmax(0,1fr)_62px] items-center gap-3 text-sm font-bold">
                  <span className="text-white/75">{cycle.label}</span>
                  <span className="h-7 rounded-lg bg-white/[0.05] overflow-hidden" aria-hidden="true">
                    <span className={`block h-full rounded-lg ${last ? 'bg-[#39ff88]' : 'bg-red-400'}`} style={{ width: `${cycle.width}%`, opacity: cycle.opacity }} />
                  </span>
                  <span className={`text-end tabular-nums whitespace-nowrap ${last ? 'text-[#39ff88]' : 'text-white'}`}>{cycle.time}</span>
                </div>
              );
            })}
          </div>
          <a href="/woodpecker" className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}>
            Start a Woodpecker set <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </article>
        <article className="rounded-3xl border border-pink-400/25 bg-gradient-to-b from-pink-400/[0.10] to-[#16233b] to-60% p-5 sm:p-8 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Blindfold training</h2>
            <p className="text-base font-medium text-white/70 leading-relaxed">Memorize the position. The pieces vanish. Find the mate.</p>
          </div>
          <div className="rounded-2xl bg-[#101b2f] border border-white/10 p-4 sm:p-5 grid grid-cols-2 gap-3 sm:gap-5 flex-1 items-center">
            <div className="flex flex-col items-center gap-2.5 text-center">
              <MiniBoard fen={MINI_FEN} />
              <span className="text-sm font-bold text-white/75">You see this</span>
            </div>
            <div className="flex flex-col items-center gap-2.5 text-center">
              <div className="relative w-full max-w-[200px]">
                <MiniBoard fen="" faded />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="rounded-xl bg-[#0b1424]/95 border border-[#39ff88]/50 px-3.5 py-2 text-lg sm:text-xl font-bold text-[#39ff88]">{MINI_MATE}</span>
                </span>
              </div>
              <span className="text-sm font-bold text-white/75">Then only this</span>
            </div>
          </div>
          <a href="/blindfold" className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}>
            Try blindfold training <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </article>
      </section>

      <section className="flex flex-col gap-5 sm:gap-7" aria-label="More ways to train" data-testid="welcome-more">
        <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">More ways to train</h2>
        <ul className="grid gap-2.5 sm:gap-3 grid-cols-2 sm:grid-cols-3">
          {MORE.map(({ href, label, text, icon: Icon, tint, show }) => (
            <li key={href} className={show}>
              <a href={href} className="h-full rounded-2xl bg-[#16233b] border border-white/10 hover:border-[#39ff88]/60 p-3.5 sm:p-5 flex flex-col gap-3 no-underline">
                <Icon className={`w-7 h-7 ${tint}`} aria-hidden="true" />
                <span className="flex flex-col gap-1">
                  <span className="text-[15px] sm:text-lg font-bold text-white leading-tight hyphens-auto [overflow-wrap:anywhere]">{label}</span>
                  <span className="text-sm font-medium text-white/60 leading-snug">{text}</span>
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
            tone="text-sky-300"
            text="Everything is free to start. Premium trains the chances you miss in your own games and opens every option."
          />
          <div data-testid="welcome-premium">
            <PricingPlans
              action={(plan) =>
                plan === 'free' ? (
                  <a href="/login?tab=signup&next=%2F" className={`${SECONDARY_BUTTON_CLASS} !min-h-[48px] flex items-center justify-center no-underline`}>
                    Sign up free
                  </a>
                ) : (
                  <a href="/pricing" className={`${plan === 'yearly' ? PRIMARY_BUTTON_CLASS : `${SECONDARY_BUTTON_CLASS} !min-h-[48px]`} flex items-center justify-center no-underline`}>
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
