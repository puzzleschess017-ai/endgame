// The comparison table of the Pricing page: what a guest, a free account and Premium get. Every row is worked out from
// the same rules the browser and the server use (src/utils/access.ts), so the table cannot say something else than the
// site does when a limit changes.
import { ACCESS, canUseEngine, TIERS, type Tier } from './access.ts';
import { levelDescription } from './blindfold.ts';
import { drillLabel, drillLimitLabel, DRILL_KINDS } from './drills.ts';
import { GUEST_BLINDFOLD_ROUND } from './guestTrial.ts';
import { MATE2_COUNT } from '../matein2/progress.ts';

/** The Opening Trainer has this many openings and lines (utils/trainerOpenings.ts is too big to load for two numbers; the test compares them). */
export const OPENINGS_COUNT = 24;
export const OPENING_LINES_COUNT = 83;
/** The Endgame Trainer has this many endgames (utils/endgameTrainer.ts; the test compares them). */
export const ENDGAMES_COUNT = 100;

/** One cell: text, a tick (true) or "not included" (false). */
export type Cell = string | boolean;

export interface PricingRow {
  label: string;
  guest: Cell;
  free: Cell;
  premium: Cell;
}

export interface PricingGroup {
  id: 'open' | 'account' | 'games' | 'mate2' | 'eval' | 'woodpecker' | 'blindfold' | 'openings' | 'endgames';
  title: string;
  rows: PricingRow[];
}

function row(label: string, cell: (tier: Tier) => Cell): PricingRow {
  const [guest, free, premium] = TIERS.map(cell);
  return { label, guest, free, premium };
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "Up to 9" for a list that starts low and grows; false for an empty list (closed). */
function upTo(values: number[], unit = ''): Cell {
  if (values.length === 0) return false;
  const max = Math.max(...values);
  return values.length === 1 ? `${max}${unit}` : `Up to ${max}${unit}`;
}

function names(values: string[]): Cell {
  return values.length === 0 ? false : values.map(capitalize).join(', ');
}

export function pricingGroups(): PricingGroup[] {
  return [
    {
      // No plan limits these (the test looks at their pages), so they stand here once and not in a row of numbers each.
      id: 'open',
      title: 'Free, no account needed',
      rows: [
        row('Puzzle Streak, Survival, Sprint and the daily puzzle', () => true),
        row('Pawn Memory, Coordinate Training and Blindfold vs Computer', () => true),
        row("Memory Cards, Knight's Tour and 8 Queens", () => true),
        row('Board Analysis with Stockfish and every lesson', canUseEngine),
      ],
    },
    {
      id: 'account',
      title: 'Your account',
      rows: [
        row('Results saved to your account on every device', (tier) => tier !== 'guest'),
        row('Mistakes that come back for review', (tier) => (ACCESS[tier].review === Infinity ? 'All of them' : `The ${ACCESS[tier].review} newest`)),
      ],
    },
    {
      id: 'games',
      title: 'Your own games',
      rows: [
        row('Whole games analyzed move by move', (tier) => {
          const { most, per } = ACCESS[tier].reviews;
          return most === Infinity ? 'As many as you like' : per === 'day' ? `${most} a day` : `${most} game to try`;
        }),
        row('Games searched for tactics', (tier) => {
          const { counts, everyDays, training } = ACCESS[tier].games;
          return training ? `Up to ${Math.max(...counts)}` : everyDays > 0 ? `Last ${Math.max(...counts)}, once a week` : `Last ${Math.max(...counts)}`;
        }),
        row('Puzzles from them to solve', (tier) => (ACCESS[tier].games.solve ? 'All of them' : false)),
        row('New games searched by themselves', (tier) => ACCESS[tier].games.training),
        row('Woodpecker cycles with them', (tier) => ACCESS[tier].games.training),
        row('Weekly report', (tier) => ACCESS[tier].games.training),
      ],
    },
    {
      id: 'mate2',
      title: 'Mate in 2',
      rows: [
        row('Puzzles', (tier) => {
          const { most, per } = ACCESS[tier].mate2;
          return most === Infinity ? `All ${MATE2_COUNT} puzzles` : per === 'day' ? `${most} new ones a day` : `${most} puzzle to try`;
        }),
      ],
    },
    {
      id: 'eval',
      title: 'Chess Eval and Spot the Blunder',
      rows: [
        row('Rounds of 10 positions, in each', (tier) => {
          const { most, per } = ACCESS[tier].evalRounds;
          return most === Infinity ? 'As many as you like' : per === 'day' ? `${most} a day` : `${most} round to try`;
        }),
      ],
    },
    {
      id: 'woodpecker',
      title: 'Woodpecker Method',
      rows: [
        // A guest's set is a trial: one small set, solved twice (utils/guestTrial.ts).
        row('Cycles per set', (tier) => (tier === 'guest' ? `${upTo(ACCESS.guest.woodpecker.cycles)} (trial set)` : upTo(ACCESS[tier].woodpecker.cycles))),
        row('Puzzles in a set', (tier) => (tier === 'guest' ? `${upTo(ACCESS.guest.woodpecker.counts)} (trial set)` : upTo(ACCESS[tier].woodpecker.counts))),
        row('Difficulty', (tier) => names(ACCESS[tier].woodpecker.difficulties)),
        row('Puzzle types', (tier) => names(ACCESS[tier].woodpecker.types)),
        row('Sets saved for later, on every device', (tier) => (ACCESS[tier].woodpecker.save ? 'As many as you like' : false)),
      ],
    },
    {
      id: 'blindfold',
      title: 'Blindfold Training',
      rows: [
        row('Rounds', (tier) => (tier === 'guest' ? `1 trial round of ${GUEST_BLINDFOLD_ROUND} puzzles` : 'As many as you like')),
        row('Mate positions', (tier) => {
          const levels = ACCESS[tier].blindfold.levels;
          return levels.length === 0 ? false : capitalize(levelDescription(levels[levels.length - 1]));
        }),
        row('Time to memorize', (tier) => {
          const seconds = ACCESS[tier].blindfold.memorize;
          return seconds.length === 0 ? false : `${seconds.join(', ')} seconds`;
        }),
        row('Time with a piece list instead of the board', (tier) => {
          const minutes = ACCESS[tier].blindfold.listMinutes;
          return minutes.length === 0 ? false : `${minutes.join(', ')} minutes`;
        }),
        row('Mate in', (tier) => {
          const moves = ACCESS[tier].blindfold.mateIn;
          return moves.length === 0 ? false : moves.length === 1 ? `${moves[0]} move` : `Up to ${Math.max(...moves)} moves`;
        }),
        row('Drills', (tier) => {
          const drills = ACCESS[tier].blindfold.drills;
          if (drills.length === 0) return false;
          return drills.length === DRILL_KINDS.length ? `All ${drills.length} drills` : drills.map(drillLabel).join(', ');
        }),
        row('Timed drills', (tier) => {
          const limits = ACCESS[tier].blindfold.drillLimits;
          return limits.length === 0 ? false : limits.map(drillLimitLabel).join(' or ');
        }),
      ],
    },
    {
      id: 'openings',
      title: 'Opening Trainer',
      rows: [
        row('Lines', (tier) => (ACCESS[tier].openingLines === 'all' ? `All ${OPENING_LINES_COUNT}` : `The first line of all ${OPENINGS_COUNT} openings`)),
      ],
    },
    {
      id: 'endgames',
      title: 'Endgame Trainer',
      rows: [
        row('Endgames against Stockfish', (tier) => {
          const { endgames } = ACCESS[tier];
          return endgames === Infinity ? `All ${ENDGAMES_COUNT} endgames` : tier === 'guest' ? `${endgames} endgame to try` : `${endgames} endgames: the basic checkmates and one from every other chapter`;
        }),
      ],
    },
  ];
}
