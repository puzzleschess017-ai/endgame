// The sentences of the About page (src/pages/legal/AboutPage.tsx) that the server writes into it too (server/prerender.ts).
import { PREMIUM_TRIAL_DAYS } from './premium.ts';

export const ABOUT_PARAGRAPHS = {
  start:
    'Chess Tactics Guide is a free place to train chess. It started with one idea, the Woodpecker method: solve the same set of puzzles again and again, a little faster every cycle, until the patterns become automatic.',
  today:
    'Today it has puzzles for every level, blindfold training, trainers for openings and endgames, free lessons, and a search that turns the chances you missed in your own games into puzzles. All of it works on a computer and on a phone, in 12 languages.',
  puzzles:
    'Most puzzles come from the open Lichess puzzle database, which is released under the CC0 licence. Thank you to Lichess and its community for making this possible.',
  mates:
    'The puzzles of Mate in 2 - Extreme are mostly composed problems, among them the ones from our Instagram reels. A computer checked every one of them: only one first move works.',
  plans: `Puzzle Streak, Survival, Sprint, the daily puzzle, Board Analysis and the lessons are open to everyone. A free account opens Woodpecker, blindfold training and Mate in 2, and keeps your results on every device. Premium opens all of it, and the first ${PREMIUM_TRIAL_DAYS} days are free.`,
};
