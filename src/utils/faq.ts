// Common questions of the training pages. Shown under the trainer (components/PageFaq.tsx), written into the
// HTML the server sends (server/prerender.ts) and given to search engines as FAQPage data (server/seo.ts), all
// from this one list, so what a search engine reads is what a visitor sees.
import { ACCESS } from './access.ts';
import { GUEST_BLINDFOLD_ROUND } from './guestTrial.ts';

export interface FaqItem {
  q: string;
  a: string;
}

export interface PageFaqData {
  heading: string;
  items: FaqItem[];
}

const GUEST_SET = ACCESS.guest.woodpecker.counts[0];

export const FAQ: Record<string, PageFaqData> = {
  '/woodpecker': {
    heading: 'Woodpecker method: common questions',
    items: [
      {
        q: 'Can I train the Woodpecker method online for free?',
        a: `Yes. Choose a set of puzzles here, solve it and repeat it cycle after cycle, right in your browser. A set of ${GUEST_SET} puzzles needs no account; a free account saves your results on every device and opens bigger sets.`,
      },
      {
        q: 'How many puzzles should a Woodpecker set have?',
        a: 'The book works with sets of several hundred puzzles, but for most players a set they can finish in one or two sittings works better. Start with 50 to 100 puzzles at a difficulty where you solve most of them, and take a bigger set once the cycles get fast.',
      },
      {
        q: 'How many cycles should I do?',
        a: 'The book describes up to seven cycles, each one finished in about half the time of the one before. Here you choose the number of cycles yourself; your time and accuracy are saved for every cycle, so you can see when the set has become automatic.',
      },
      {
        q: 'Does the Woodpecker method work?',
        a: 'It trains pattern recognition: after a few cycles you see the tactics of the set at a glance, and the same patterns come up in your own games. It works best together with playing and analysing your games, not instead of them.',
      },
      {
        q: 'Where do the puzzles come from?',
        a: 'From the open Lichess puzzle database, rated by thousands of players. You can train classic puzzles of every kind or endgames only, from Easy (under 1200) to Expert (2000 and up).',
      },
      {
        q: 'Is this the official Woodpecker Method?',
        a: 'No. Chess Tactics Guide is an independent site and is not affiliated with the authors or the publisher of the book The Woodpecker Method. It lets you train the same idea with free puzzles.',
      },
    ],
  },
  '/blindfold': {
    heading: 'Blindfold chess: common questions',
    items: [
      {
        q: 'How do I start training blindfold chess?',
        a: 'Start small: a few pieces and a mate in one move. Memorize the position, let the pieces disappear and type the mate. When that gets easy, add pieces, take less time to memorize, or move on to mates in 2 and 3.',
      },
      {
        q: 'Does blindfold training improve calculation?',
        a: 'Calculating a line means seeing pieces on squares where they do not stand yet. Blindfold puzzles train exactly that, so longer lines get easier to hold in your head.',
      },
      {
        q: 'Do I need to know the coordinates?',
        a: 'Yes, you type your moves in chess notation, for example Qh7#. If the names of the squares do not come without thinking yet, the Coordinates Trainer and the square colour drill help.',
      },
      {
        q: 'Which drills are there besides the mates?',
        a: 'Square colours, check or not, attacked squares, diagonals, knight routes, moves needed, counting squares, the rule of the square and opposition, following a sequence of moves, and rebuilding a whole position from memory.',
      },
      {
        q: 'Is blindfold training free?',
        a: `You can try a round of ${GUEST_BLINDFOLD_ROUND} mate-in-1 puzzles without an account. A free account opens the first levels and keeps your results; Premium opens every level and every drill.`,
      },
    ],
  },
};
