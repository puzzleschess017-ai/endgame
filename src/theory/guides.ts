// Training guides: longer articles on how to train (the Woodpecker method, tactics, calculation). Same shape as the
// lessons (src/theory/types.ts), shown by the same page. Every position was checked with chess.js (guides.test.ts).
// A guide also needs an entry in server/seo.ts (a test checks that). The guides are in English only for now:
// server/seo.ts keeps their addresses in other languages out of search engines until they are translated.

import type { Diagram, Lesson, TheoryCollection } from './types.ts';

export const GUIDES_BASE = '/guides';

const GROUP_TRAINING = 'Training guides';

function position(fen: string, caption: string, arrows?: Array<[string, string]>): Diagram {
  return { fen, caption, arrows };
}

// Réti - Tartakower, Vienna 1910, after 8...Nxe4: 9. Qd8+ Kxd8 10. Bg5+ (double check) Kc7 11. Bd8# (10...Ke8 11. Rd8#).
export const GUIDE_RETI = 'rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9';
// Morphy - Duke of Brunswick and Count Isouard, Paris 1858 (the Opera Game), after 15...Nxd7: 16. Qb8+ Nxb8 17. Rd8#.
export const GUIDE_OPERA = '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16';
// Lichess puzzle J2WH4 after Black's ...Qxa4: 27. Qxh7+ Rxh7 28. Nf7#.
export const GUIDE_CALCULATION = 'r6k/pp1bb1rp/3Npp2/2Pp3Q/qP6/6RR/2P2PPP/6K1 w - - 0 27';

export const GUIDES_LESSONS: Lesson[] = [
  {
    slug: 'woodpecker-method',
    title: 'The Woodpecker Method: A Step-by-Step Guide',
    summary: 'A practical guide to the Woodpecker method: how big a set to choose, how hard, how many cycles, how fast, and what to do with the puzzles you miss.',
    group: GROUP_TRAINING,
    kind: 'Principles',
    intro: [
      'The Woodpecker method is a way of training chess tactics by repetition. Instead of solving a new puzzle every time, you take one fixed set of puzzles and solve the whole set again and again, a little faster on every pass. Each pass through the set is called a cycle.',
      'The method was developed by the Swedish grandmaster Hans Tikkanen and described by him and Axel Smith in their book The Woodpecker Method (2018). This guide explains why it works and how to set it up so that it actually makes you better, not just faster at one list of puzzles.',
    ],
    sections: [
      {
        heading: 'Why repetition works',
        paragraphs: [
          'Strong players do not calculate every tactic from scratch. They recognise it. When a knight can jump to a square next to the king and the queen, a strong player sees the fork before thinking about it, because they have seen the same pattern hundreds of times.',
          'Solving new puzzles trains your calculation, but each pattern only passes by once. Solving the same puzzles again moves the patterns from slow, conscious calculation into fast recognition. The first cycle teaches you the positions; the later cycles turn them into reflexes that show up in your own games.',
        ],
        diagram: position(
          GUIDE_RETI,
          'Réti - Tartakower, Vienna 1910. White to move: 9. Qd8+!! Kxd8 10. Bg5+, a double check, and mate next move. Once you know the double check pattern, the queen sacrifice is no longer a mystery.',
          [
            ['d3', 'd8'],
            ['d2', 'g5'],
          ],
        ),
      },
      {
        heading: 'Choose the size of your set',
        paragraphs: [
          'The size of the set decides how long one cycle takes. A set that is too big makes the first cycle take weeks, and you forget the early puzzles before you see them again. A set that is too small runs out of new patterns.',
        ],
        bullets: [
          'Starting out: 50 to 100 puzzles. One cycle fits into a few sessions, and you see the effect quickly.',
          'After a few complete sets: 150 to 300 puzzles, for more patterns per set.',
          'Very large sets (500 and more) are for players who can train every day for months.',
        ],
      },
      {
        heading: 'Choose the difficulty',
        paragraphs: [
          'Pick puzzles you can solve most of the time with honest effort. If you miss more than about a third of the puzzles in the first cycle, the set is too hard: you are memorising answers instead of learning patterns. If you solve everything at a glance, the set is too easy and teaches you little.',
          'A good rule is to start a little below your own rating. Mixed difficulty works well too, because it puts easy patterns, which you will meet in every game, next to harder ones.',
        ],
      },
      {
        heading: 'How many cycles, and how fast',
        paragraphs: [
          'The first cycle is the most important one. Take your time, calculate each puzzle properly and only play a move when you are sure. Accuracy matters far more than speed here.',
          'In the next cycles you solve the same set again, aiming to be faster without making more mistakes. Most players need four to seven cycles before the whole set feels automatic. Rest a day or two between cycles, so that each one tests what you remember, not what you saw an hour ago.',
          'You can stop a set when you solve almost every puzzle correctly and quickly. Then start a new set rather than repeating the old one forever.',
        ],
      },
      {
        heading: 'What to do with the puzzles you miss',
        bullets: [
          'After each cycle, look again at every puzzle you got wrong or solved slowest.',
          'Find out why you missed it: did you not see the idea at all, did you miss a defence, or did you stop calculating too early?',
          'Set the position up on a board and play through the solution until you could explain it to someone else.',
          'Expect these puzzles to be the ones that improve the most in the next cycle.',
        ],
      },
      {
        heading: 'Common mistakes',
        bullets: [
          'Guessing a move to save time. A guess teaches nothing, and a lucky guess teaches you the wrong thing.',
          'A set that is too hard, which turns the method into memorising a list of answers.',
          'A set so big that the first cycle never ends.',
          'Skipping the review of the missed puzzles.',
          'Training only with the method: keep playing games, preferably with a longer time control, so the patterns have a chance to show up.',
        ],
      },
      {
        heading: 'How to train it on Chess Tactics Guide',
        paragraphs: [
          'The Woodpecker page builds a set for you from the open Lichess puzzle database. Choose the number of puzzles, the number of cycles, the difficulty and the type of puzzle (tactics from every phase of the game, or endgames only). The site keeps the set, times every cycle and shows your time and accuracy per cycle, so you can see how much faster you get. You can try a set of 10 puzzles without an account.',
        ],
      },
    ],
    practice: { fen: GUIDE_RETI, label: 'Find the queen sacrifice in Board Analysis' },
    related: ['improve-chess-tactics', 'how-to-calculate'],
  },
  {
    slug: 'improve-chess-tactics',
    title: 'How to Get Better at Chess Tactics',
    summary: 'Tactics decide most games below master level. A practical plan: learn the patterns, solve puzzles the right way, check every move, and learn from your own games.',
    group: GROUP_TRAINING,
    kind: 'Principles',
    intro: [
      'Most games between club players are not decided by deep strategy but by tactics: a piece left without protection, a fork that was missed, a mate on the back rank. Getting better at tactics is the fastest way to win more games, and it is something everybody can train.',
      'This guide gives a simple plan in four parts: learn the patterns, solve puzzles in the right way, look for tactics in every position you play, and learn from your own mistakes.',
    ],
    sections: [
      {
        heading: 'Learn the patterns first',
        paragraphs: [
          'A tactic is a pattern: a fork, a pin, a skewer, a discovered attack, a back rank mate. Before you solve hundreds of puzzles, make sure you know what each pattern looks like and why it works. Then, when you see a position, the question is not "is there something?" but "which pattern fits here?".',
          'The tactics lessons on this site explain the most important patterns with diagrams: the fork, the pin, the skewer, the discovered attack and double check, deflection and attraction, zugzwang, the back rank mate and the smothered mate.',
        ],
        diagram: position(
          GUIDE_OPERA,
          'Morphy, Paris 1858 (the Opera Game). White to move: 16. Qb8+!! Nxb8 17. Rd8#. Two patterns at once: deflection of the knight, and a mate on the back rank.',
          [
            ['b3', 'b8'],
            ['d1', 'd8'],
          ],
        ),
      },
      {
        heading: 'Solve puzzles the right way',
        paragraphs: [
          'Puzzles are the best tactics training, but only when they are solved properly. Treat each puzzle like a position in a real game: look for the forcing moves, calculate the line to the end, and only then play the first move. A puzzle solved by trying moves until one works trains nothing.',
        ],
        bullets: [
          'Untimed puzzles train accuracy and calculation. Do these most of the time.',
          'Puzzles against the clock train speed, which matters in rapid and blitz. Add them once you are accurate.',
          'Repeating the same set (the Woodpecker method) turns patterns into reflexes.',
          'A puzzle streak that gets harder with every puzzle shows where your tactical vision ends today.',
        ],
      },
      {
        heading: 'Check every move for tactics',
        paragraphs: [
          'Most missed tactics in games are not too difficult; they are simply not looked for. Make a habit of a short check before every move, for both sides: what are the checks, what are the captures, and what are the threats? Forcing moves are where tactics live.',
          'Do the same check for your opponent before you play your move. Many games are lost not because a player missed his own tactic, but because he did not see what his opponent could do next.',
        ],
      },
      {
        heading: 'Learn from your own games',
        paragraphs: [
          'After every serious game, go through it, first without an engine. Mark the moments where you were unsure, then check them with the engine. Every tactic you missed in your own game is worth ten puzzles, because it is exactly the kind of position you tend to reach. Put those positions into your own list and solve them again a week later.',
        ],
      },
      {
        heading: 'The patterns to know first',
        paragraphs: [
          'Not every pattern is equally common. Club games are full of a few simple ideas, and knowing them well is worth more than knowing many rare ones a little. Start with these, roughly in this order:',
        ],
        bullets: [
          'Hanging pieces: a piece that is attacked and not defended. Before anything else, check whether you can simply take something.',
          'The fork: one piece attacks two. Knight forks are the most frequent, and a fork with check usually wins material.',
          'The pin and the skewer: a line piece attacks two pieces standing on the same line.',
          'The discovered attack: one piece moves away and uncovers an attack by another; with check it is often decisive.',
          'The back rank mate: a king shut in behind its own pawns is mated by a rook or a queen on the last rank.',
          'Removing the defender: capture or chase away the piece that protects something, then take what it was protecting.',
        ],
      },
      {
        heading: 'Why you miss tactics in your own games',
        paragraphs: [
          'Players who solve puzzles well often still miss tactics over the board. The reason is simple: a puzzle tells you that there is something to find, a game does not. In a game, most positions have no tactic, so it is easy to stop looking.',
          'The cure is the habit from the section above, applied to every move, and a little patience. Many tactics also appear one move later than expected: after the opponent\'s reply, a piece is suddenly loose or the king is suddenly exposed. Look again after every move of your opponent, not only when you think something should be there.',
          'Time trouble is the other big cause. Tactics are missed most often when the clock is low, so give yourself enough time in the opening and the quiet middlegame, and train faster recognition with timed puzzles once your accuracy is good.',
        ],
      },
      {
        heading: 'A weekly plan',
        bullets: [
          'Every day, 20 to 30 minutes: untimed puzzles, or one cycle of a Woodpecker set split into sessions.',
          'Two or three times a week: one tactics lesson, then puzzles on that pattern.',
          'Once a week: a puzzle streak or a survival run, to measure how far you get.',
          'Every week: play a few longer games and review the tactics in them.',
          'Keep it up for at least a few weeks before judging the result: pattern recognition grows slowly, then suddenly shows in your games.',
        ],
      },
      {
        heading: 'How to measure your progress',
        paragraphs: [
          'Your rating is the final measure, but it moves slowly. On the way, watch the numbers that move faster: how quickly you finish a Woodpecker cycle, how far you get in a puzzle streak, and how many tactics you miss in your own games. When those improve, the rating follows.',
        ],
      },
    ],
    practice: { fen: GUIDE_OPERA, label: "Find Morphy's finish in Board Analysis" },
    related: ['woodpecker-method', 'how-to-calculate'],
  },
  {
    slug: 'how-to-calculate',
    title: 'How to Calculate in Chess, Step by Step',
    summary: 'Calculation step by step: choose candidate moves, start with checks, captures and threats, see the final position clearly and check the opponent\'s best answer.',
    group: GROUP_TRAINING,
    kind: 'Principles',
    intro: [
      'Calculation is looking ahead: playing moves in your head, without touching the pieces, and judging the position at the end. Every tactic needs it, and good calculation is what separates players who see a combination from players who only see it afterwards.',
      'Calculation can be learned. It is a method more than a talent: choose the right moves to look at, look at them in the right order, and see the final position clearly.',
    ],
    sections: [
      {
        heading: 'Step 1: find the candidate moves',
        paragraphs: [
          'Before calculating anything, list the moves that are worth looking at. These are your candidate moves, an idea the Soviet grandmaster Alexander Kotov made famous in his book Think Like a Grandmaster. Two or three candidates are usually enough. Calculating one move very deeply while a better one is never looked at is one of the most common mistakes.',
        ],
      },
      {
        heading: 'Step 2: start with checks, captures and threats',
        paragraphs: [
          'Forcing moves limit the opponent\'s answers, so they can be calculated far ahead. A check has only a few replies, a capture usually has to be recaptured, and a threat has to be met. Always look at these first, even when they look like sacrifices: the strongest moves in a position are very often the forcing ones.',
          'In this position White has a queen sacrifice. 1. Qxh7+ is a check, so Black has only one legal answer, 1... Rxh7. Then 2. Nf7 is checkmate: the king on h8 is shut in by its own rook on h7, the rook on g3 controls the g-file, and nothing can take the knight. Because every move is forcing, the whole line can be calculated to the end with certainty.',
        ],
        diagram: position(GUIDE_CALCULATION, 'White to move: 1. Qxh7+ Rxh7 2. Nf7# (Lichess puzzle J2WH4).', [
          ['h5', 'h7'],
          ['d6', 'f7'],
        ]),
      },
      {
        heading: 'Step 3: see the final position',
        paragraphs: [
          'At the end of a line, stop and look at the position in your head as if it were on the board. Where is every piece now? Which pieces have been captured? A common error is the "retained image": you still see a piece on the square it left two moves ago, and your evaluation is wrong.',
          'Then evaluate: is it mate, do you win material, is it simply a better position? A line that ends without an evaluation has not been calculated.',
        ],
      },
      {
        heading: 'Step 4: check the opponent\'s best answer',
        paragraphs: [
          'The most dangerous moment in calculation is assuming the opponent will play the move you want. For every move in your line, ask what the best reply is, not the most likely one. Look especially for in-between moves: a check or a capture that the opponent can insert before answering your threat.',
        ],
        bullets: [
          'Can the opponent give a check in the middle of my line?',
          'Can he capture something with a gain of time?',
          'Can he ignore my threat and make a bigger one?',
        ],
      },
      {
        heading: 'How deep should you calculate?',
        paragraphs: [
          'Calculate until the position is quiet: no more checks, captures or direct threats, so that you can judge it calmly. In forcing lines this can be many moves deep; in quiet positions two or three moves are often enough, and your judgement of the position matters more than depth.',
        ],
      },
      {
        heading: 'Common calculation mistakes',
        bullets: [
          'Stopping one move too early: the line looks winning, but the opponent has one more check or capture at the end.',
          'Calculating only your own moves and giving the opponent the replies you would like.',
          'Jumping between candidate moves without finishing any of them, so that the time is spent and nothing is certain.',
          'Calculating the same line again and again. Once a line is checked, trust it and move on.',
          'Forgetting a piece that moved in the line, or a piece that was captured: the "retained image" from Step 3.',
          'Calculating forever in a quiet position where a simple, sensible move would do.',
        ],
      },
      {
        heading: 'An order for your thinking',
        paragraphs: [
          'Put the four steps together and you have a routine for every important moment of a game. First, look at the position and at the opponent\'s last move: what does it threaten? Then list your candidates, forcing moves first. Calculate each candidate until the position is quiet, and evaluate the end. Compare the candidates and choose. Finally, before you play the move, take one last look for a blunder: is anything left without protection after this move?',
          'The routine feels slow at first. With practice it becomes automatic, and you will find that you use it in a fraction of the time, especially when the position is sharp and calculation matters most.',
        ],
      },
      {
        heading: 'How to train calculation',
        bullets: [
          'Solve puzzles without moving the pieces until you have seen the whole line, including the opponent\'s replies.',
          'Mate in 2 and mate in 3 puzzles are ideal: the line is short enough to see completely, and the answer is certain.',
          'Blindfold puzzles train the skill directly: you memorise the position, the pieces vanish, and you find the mate in your head.',
          'In your own games, write down the line you calculated and compare it with the engine afterwards. Where your calculation went wrong is exactly what to train.',
        ],
      },
    ],
    practice: { fen: GUIDE_CALCULATION, label: 'Calculate the mate in Board Analysis' },
    related: ['improve-chess-tactics', 'woodpecker-method'],
  },
];

export function guideBySlug(slug: string): Lesson | undefined {
  return GUIDES_LESSONS.find((lesson) => lesson.slug === slug);
}

export function guidePath(slug: string): string {
  return `${GUIDES_BASE}/${slug}`;
}

/** The guide shown at an address such as "/guides/how-to-calculate" (undefined for the index and unknown paths). */
export function guideForPath(pathname: string): Lesson | undefined {
  const clean = pathname.replace(/\/+$/, '');
  if (!clean.startsWith(`${GUIDES_BASE}/`)) return undefined;
  return guideBySlug(clean.slice(GUIDES_BASE.length + 1));
}

export const GUIDES: TheoryCollection = {
  base: GUIDES_BASE,
  name: 'Training guides',
  allLabel: 'All training guides',
  lessons: GUIDES_LESSONS,
  groups: [GROUP_TRAINING],
  bySlug: guideBySlug,
  forPath: guideForPath,
  pathFor: guidePath,
  index: {
    title: 'Chess Training Guides: Woodpecker, Tactics, Calculation',
    heading: 'Chess training guides',
    intro:
      'How to train, not only what to learn: practical guides to the Woodpecker method, to getting better at tactics, and to calculating variations. Each guide ends with a position to try in Board Analysis and links to the training on this site.',
  },
  practiceText:
    'Training is learned by doing. Open the position in Board Analysis and work out the idea yourself, then check it with the engine. After that, put the guide into practice with real puzzles.',
  woodpecker: false,
  training: [
    { href: '/woodpecker', label: 'Woodpecker Method' },
    { href: '/streak', label: 'Puzzle Streak' },
    { href: '/blindfold', label: 'Blindfold training' },
  ],
};
