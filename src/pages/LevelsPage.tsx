import { useEffect, useMemo, useState } from 'react';
import { Check, Lock, Zap } from 'lucide-react';
import AppShell from '../components/AppShell';
import LevelCard from '../components/LevelCard';
import { useAppearance } from '../hooks/useAppearance';
import { MATE2_HINT_XP, MATE2_XP } from '../matein2/progress';
import { EVAL_XP } from '../utils/chessEval';
import { BLUNDER_XP } from '../utils/spotBlunder';
import { ENDGAME_HINT_XP, ENDGAME_XP } from '../utils/endgameTrainer';
import { OPENING_LEARN_XP, OPENING_REVIEW_XP } from '../utils/openingProgress';
import { useSyncVersion } from '../sync';
import { MEMORY_BOARDS } from '../utils/pawnMemory';
import { TOUR_BOARDS } from '../utils/knightsTour';
import { QUEENS_XP } from '../utils/queens';
import { CARD_LEVELS, cardsXp } from '../utils/memoryCards';
import { readSavedUsername } from '../utils/profile';
import { setPageTitle } from '../utils/pageTitle';
import { DAILY_BONUS_XP, DRILL_XP, LEVEL_TITLES, levelFor, loadXp, PROGRESS_EVENT, xpAtLevel } from '../utils/xp';

const CARD_BASE = 'bg-[#171717] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(0,0,0,0.45)]';

/** The piece that stands for each rank. */
const RANK_PIECE: Record<string, string> = {
  Pawn: 'wP',
  Knight: 'wN',
  Bishop: 'wB',
  Rook: 'wR',
  Queen: 'wQ',
  King: 'wK',
  Grandmaster: 'wK',
};

/** The last level shown in the list of every level. */
const LAST_LISTED = 60;

/** /levels: your level, how XP is earned, and every level from Pawn to Grandmaster. */
export default function LevelsPage() {
  const syncVersion = useSyncVersion();
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(PROGRESS_EVENT, bump);
    return () => window.removeEventListener(PROGRESS_EVENT, bump);
  }, []);
  const xp = useMemo(() => loadXp(), [syncVersion, version]);
  const info = levelFor(xp.total);
  const [username] = useState(() => readSavedUsername());
  const [appearance] = useAppearance();

  useEffect(() => {
    setPageTitle('Levels | Chess Tactics Guide');
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', 'Earn XP by solving chess puzzles and level up from Pawn to Grandmaster.');
  }, []);

  const ranks = LEVEL_TITLES.map((rank, i) => {
    const next = LEVEL_TITLES[i + 1];
    return { ...rank, to: next ? next.from - 1 : null, xp: xpAtLevel(rank.from) };
  });

  const earn = [
    { what: 'A solved puzzle', how: 'Rated Puzzles, Puzzle Streak, Puzzle Survival, Puzzle Sprint, Woodpecker, Review, your own games and the daily puzzle', xp: '5–30 XP', note: 'The harder the puzzle, the more XP: a tenth of its rating.' },
    { what: 'A mate in 2', how: 'Mate in 2 puzzles', xp: `${MATE2_XP} XP`, note: `Solved without opening the solution. With the hint: ${MATE2_HINT_XP} XP.` },
    { what: 'The daily puzzle', how: 'Once a day, on top of the puzzle', xp: `+${DAILY_BONUS_XP} XP`, note: 'Solve it every day for the bonus.' },
    { what: 'An endgame', how: 'Endgame Trainer', xp: `${ENDGAME_XP} XP`, note: `Once for every endgame. With the hint: ${ENDGAME_HINT_XP} XP.` },
    { what: 'An opening line', how: 'Opening Trainer', xp: `${OPENING_LEARN_XP} XP`, note: `When you learn it. For every review on its day without a mistake: ${OPENING_REVIEW_XP} XP.` },
    { what: 'A blunder found', how: 'Spot the Blunder', xp: `${BLUNDER_XP} XP`, note: 'For each right answer.' },
    { what: 'A right evaluation', how: 'Chess Eval', xp: `${EVAL_XP} XP`, note: 'For each right answer.' },
    { what: 'A blindfold answer', how: 'Blindfold training', xp: `${DRILL_XP.blindfold} XP`, note: 'For each right answer.' },
    { what: 'A drill answer', how: 'Training drills', xp: `${DRILL_XP.drills} XP`, note: 'For each right answer.' },
    { what: 'A memory level', how: 'Pawn Memory', xp: `${MEMORY_BOARDS[0].xp}–${MEMORY_BOARDS[MEMORY_BOARDS.length - 1].xp} XP`, note: 'For each level you clear: more on a larger board.' },
    { what: 'A level of cards', how: 'Memory Cards', xp: `${cardsXp(1)}–${cardsXp(CARD_LEVELS)} XP`, note: 'One for every pair in it.' },
    { what: 'A whole tour', how: "Knight's Tour", xp: `${TOUR_BOARDS[0].xp}–${TOUR_BOARDS[TOUR_BOARDS.length - 1].xp} XP`, note: 'When every square is visited: more on a larger board.' },
    { what: 'A solution', how: '8 Queens', xp: `${QUEENS_XP} XP`, note: 'For each one you had not found before.' },
    { what: 'A square found', how: 'Coordinate Training', xp: `${DRILL_XP.coordinates} XP`, note: 'For each right square.' },
  ];

  return (
    <AppShell username={username}>
      <div className="w-full max-w-[860px] mx-auto flex flex-col gap-6" data-testid="levels">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Levels</h1>
          <p className="mt-1.5 text-sm sm:text-base font-medium text-white/70">
            Every puzzle you solve gives XP, and XP is never taken away. Collect it to climb from Pawn to Grandmaster.
          </p>
        </div>

        <LevelCard xp={xp} />

        <section className={`${CARD_BASE} p-6 flex flex-col gap-4`} aria-label="How to earn XP" data-testid="earn-xp">
          <h2 className="text-lg font-bold text-white tracking-tight">How to earn XP</h2>
          <ul className="flex flex-col divide-y divide-white/10">
            {earn.map((row) => (
              <li key={row.what} className="flex items-center justify-between gap-4 py-3">
                <span className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-sm font-bold text-white">{row.what}</span>
                  <span className="text-sm font-medium text-white/60">{row.how}</span>
                  <span className="text-xs font-medium text-white/60">{row.note}</span>
                </span>
                <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-amber-300/10 px-3 py-1 text-sm font-bold text-amber-300 tabular-nums">
                  <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                  {row.xp}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-sm font-medium text-white/60">
            In Woodpecker a puzzle gives XP when it is solved without a mistake and without the arrow. A wrong move never costs XP.
          </p>
        </section>

        <section className="flex flex-col gap-4" aria-label="All ranks" data-testid="ranks">
          <h2 className="text-lg font-bold text-white tracking-tight">From Pawn to Grandmaster</h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ranks.map((rank) => {
              const reached = info.level >= rank.from;
              const current = reached && (rank.to === null || info.level <= rank.to);
              return (
                <li
                  key={rank.title}
                  data-testid={`rank-${rank.title}`}
                  className={`${CARD_BASE} p-4 flex items-center gap-4 ${current ? 'border-amber-300/60 shadow-[0_0_0_1px_rgba(251,191,36,0.35),0_16px_44px_rgba(0,0,0,0.45)]' : ''}`}
                >
                  <span
                    className="relative inline-flex items-center justify-center w-16 h-16 rounded-2xl shrink-0"
                    style={{
                      background: reached ? 'radial-gradient(circle at 30% 25%, #fbbf2455, #fbbf241a 70%)' : 'rgba(255,255,255,0.04)',
                      boxShadow: reached ? 'inset 0 0 0 2px #fbbf24' : 'inset 0 0 0 2px rgba(255,255,255,0.1)',
                    }}
                  >
                    <img
                      src={`/pieces/${appearance.pieceSet}/${RANK_PIECE[rank.title]}.svg`}
                      alt=""
                      className={`w-11 h-11 ${reached ? '' : 'opacity-30 grayscale'}`}
                    />
                    {rank.title === 'Grandmaster' && <span className="absolute -top-2 -right-2 text-lg" aria-hidden="true">👑</span>}
                  </span>
                  <span className="flex flex-col gap-0.5 min-w-0 flex-1">
                    <span className={`text-lg font-bold ${reached ? 'text-white' : 'text-white/60'}`}>{rank.title}</span>
                    <span className="text-sm font-medium text-white/60 tabular-nums">
                      {rank.to === null ? `Level ${rank.from} and up` : `Levels ${rank.from}–${rank.to}`}
                    </span>
                    <span className="text-xs font-medium text-white/60 tabular-nums">{rank.xp === 0 ? 'From the start' : `From ${rank.xp} XP`}</span>
                  </span>
                  <span className="shrink-0">
                    {current ? (
                      <span className="rounded-full bg-amber-300 px-2.5 py-1 text-xs font-bold text-[#0a0a0a]">You are here</span>
                    ) : reached ? (
                      <Check className="w-5 h-5 text-[#39ff88]" aria-label="Reached" />
                    ) : (
                      <Lock className="w-4 h-4 text-white/35" aria-label="Not reached yet" />
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={`${CARD_BASE} p-6 flex flex-col gap-4`} aria-label="Every level" data-testid="every-level">
          <h2 className="text-lg font-bold text-white tracking-tight">Every level</h2>
          <p className="text-sm font-medium text-white/60">The XP you need in all to reach each level.</p>
          <ol className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
            {Array.from({ length: LAST_LISTED }, (_, i) => i + 1).map((level) => {
              const done = info.level > level;
              const here = info.level === level;
              return (
                <li
                  key={level}
                  className={`rounded-xl px-2.5 py-2 flex flex-col items-center gap-0.5 border ${
                    here ? 'bg-amber-300/15 border-amber-300' : done ? 'bg-white/[0.04] border-white/10' : 'bg-transparent border-white/5'
                  }`}
                >
                  <span className={`text-base font-extrabold tabular-nums ${here ? 'text-amber-300' : done ? 'text-white' : 'text-white/60'}`}>{level}</span>
                  <span className={`text-[11px] font-semibold tabular-nums ${done || here ? 'text-white/80' : 'text-white/60'}`}>{`${xpAtLevel(level)} XP`}</span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </AppShell>
  );
}
