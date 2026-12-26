// Training guides: longer articles on how to train (the Woodpecker method, tactics, calculation). Same shape as the
// lessons (src/theory/types.ts), shown by the same page. Every position was checked with chess.js (guides.test.ts).
// A guide also needs an entry in server/seo.ts (a test checks that). The guides are translated into every language
// of the site through the dictionaries in src/i18n/lang.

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
          'The Woodpecker page builds a set for you from the open Lichess puzzle database. Choose the number of puzzles, the number of cycles, the difficulty and the type of puzzle (tactics from every phase of the game or, with Premium, endgames only). The site keeps the set, times every cycle and shows your time and accuracy per cycle, so you can see how much faster you get. You can try a set of 5 puzzles without an account.',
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
          'Once a week: a puzzle streak or a sprint, to measure how far you get.',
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
  {
    slug: 'woodpecker-method-schedule',
    title: 'Woodpecker Method Plan: Puzzles per Day',
    summary: 'A day-by-day plan for the Woodpecker method: how many puzzles to solve per session, how long each cycle should take, and when to start a new set.',
    group: GROUP_TRAINING,
    kind: 'Principles',
    intro: [
      'The Woodpecker method only works if you finish your cycles. Many players start with enthusiasm, solve a hundred puzzles on the first day and give up a week later. A simple schedule that fits into your week is worth more than a perfect set you never repeat.',
      'This guide turns the method into a concrete plan: how many puzzles to solve in one session, how long each cycle should take, how much rest to leave between cycles, and what to do when you miss a day.',
    ],
    sections: [
      {
        heading: 'Start with the time you really have',
        paragraphs: [
          'Before you choose a set, decide how much time you can train on a normal day, not on a good one. Twenty minutes every day is better than two hours on Sunday, because the patterns stay fresh between sessions.',
          'In the first cycle a club player solves about two to four puzzles in ten minutes, because every position is new and has to be calculated. In later cycles the same puzzles go much faster. Plan the size of your set from the speed of the first cycle, which is the slowest.',
        ],
        bullets: [
          '15 to 20 minutes a day: a set of 50 puzzles.',
          '30 to 45 minutes a day: a set of 100 puzzles.',
          'An hour a day or more: 150 to 300 puzzles.',
        ],
      },
      {
        heading: 'A schedule for a set of 100 puzzles',
        paragraphs: [
          'The book by Tikkanen and Smith suggests that each cycle should take about half as long as the one before. With a set of 100 puzzles and about half an hour a day, a typical plan looks like this.',
        ],
        bullets: [
          'Cycle 1: about 10 to 12 puzzles a day, so the whole set takes 8 to 10 days.',
          'Cycle 2: about 20 puzzles a day, 5 days for the set.',
          'Cycle 3: the whole set in 2 or 3 days.',
          'Cycle 4: the whole set in one long session, or two shorter ones.',
          'Later cycles: the whole set in one session, faster each time.',
        ],
      },
      {
        heading: 'Rest between cycles',
        paragraphs: [
          'Take a day or two off between cycles. A short break lets the patterns settle, and it stops you from simply remembering the answer of the last puzzle you saw. Do not wait much longer than that, or the first puzzles of the set start to fade.',
          'When a cycle is finished, look at the puzzles you missed before you start the next one. Set them up on a board, find the solution again, and make sure you understand why the move works. Those puzzles are the patterns you did not know yet.',
        ],
      },
      {
        heading: 'Speed comes from recognition, not from guessing',
        paragraphs: [
          'The goal of each cycle is to be faster without making more mistakes. If your accuracy drops when you speed up, slow down again. A fast wrong answer trains the wrong reflex, and that is worse than a slow right one.',
          'A good sign is when you see the solution the moment the position appears, and you only check it before you play. That is exactly the skill you want to bring into your own games.',
        ],
      },
      {
        heading: 'When to start a new set',
        paragraphs: [
          'Stop a set when you solve it quickly and almost without mistakes, usually after five to seven cycles. Then choose a new set with new puzzles, a little harder than the last one. Keep the old set: repeating it once a month keeps its patterns sharp.',
          'If you miss a few days in the middle of a cycle, do not start again from the beginning. Continue where you stopped, and accept that this cycle takes a little longer. What matters is that you finish it.',
        ],
      },
      {
        heading: 'Choose the right difficulty',
        paragraphs: [
          'The puzzles of a set should be hard enough that you need to think in the first cycle, but not so hard that you cannot solve most of them. A good rule is to get about 70 to 80 per cent right on the first pass. If you miss half of the set, choose easier puzzles: you would only be learning answers, not patterns.',
          'Choose puzzles of mixed themes rather than one theme only. In your games nobody tells you that a fork is coming, so the set should not tell you either.',
        ],
      },
      {
        heading: 'Keep track of your cycles',
        paragraphs: [
          'Write down how long each cycle took and how many puzzles you got right. Seeing the time fall from cycle to cycle keeps you going. The Woodpecker trainer on this site does this for you: it keeps the set, times every cycle and shows your accuracy, so you only have to solve.',
        ],
      },
    ],
    practice: { fen: GUIDE_CALCULATION, label: 'Warm up with this mate in Board Analysis' },
    related: ['woodpecker-method', 'improve-chess-tactics'],
  },
  {
    slug: 'blindfold-chess-for-beginners',
    title: 'Blindfold Chess for Beginners: How to Start',
    summary: 'Blindfold chess is not only for grandmasters. A step-by-step way to start: learn the squares, follow short lines in your head, then solve mates without seeing the pieces.',
    group: GROUP_TRAINING,
    kind: 'Principles',
    intro: [
      'Blindfold chess means playing or solving without seeing the board. It sounds like a party trick for grandmasters, but the skill behind it is the one every player needs: holding a position in your head while you calculate a line of moves.',
      'You do not have to play whole games blindfold to get better. Short, regular exercises are enough. This guide shows how to start from zero and build the skill step by step, without getting lost.',
    ],
    sections: [
      {
        heading: 'Why blindfold training helps',
        paragraphs: [
          'When you calculate a line in a game, the pieces stay where they are on the board, but in your head they move. After three or four moves most players lose track: a piece that has moved is still seen on its old square, and the calculation goes wrong.',
          'Blindfold training makes this inner board clearer and more stable. Players who train it calculate further, make fewer mistakes at the end of a line, and find it easier to remember positions and games.',
        ],
      },
      {
        heading: 'Step 1: know every square',
        paragraphs: [
          'The first step is to know the board by heart. You should be able to name the square that is clicked, and point to a square that is named, without counting along the edge. Ask yourself the colour of a square, for example f5 or c3, and answer at once.',
          'The coordinates trainer is made for this. A few minutes a day for two weeks is usually enough to know every square, from White\'s side and from Black\'s.',
        ],
      },
      {
        heading: 'Step 2: follow pieces in your head',
        paragraphs: [
          'Next, learn to follow a single piece. Imagine a knight on g1 and move it in your head: f3, e5, d7. Which squares does it attack now? Then do the same with a bishop and a rook. Drills like these train the board without any position to remember.',
        ],
        bullets: [
          'Name the colour of a square, then check it.',
          'Find a knight route from one square to another in the fewest moves.',
          'Say which squares a bishop or a queen controls from a given square.',
        ],
      },
      {
        heading: 'Step 3: small positions, short mates',
        paragraphs: [
          'Now combine the board and a position. Look at a position with only a few pieces for ten or fifteen seconds, then hide the pieces and find the mate in one move. Start with four to six pieces. When that becomes easy, add pieces, shorten the time, or go to mate in two.',
          'Mates are ideal for this training, because the answer is certain: either the king is mated or it is not. You always know whether your inner board was right.',
        ],
      },
      {
        heading: 'Step 4: read a game without a board',
        paragraphs: [
          'When short mates feel easy, read the opening moves of a game in notation and try to see the position after ten moves without a board. Then set it up and compare. A short game you know, such as the Opera Game by Morphy, is a good start.',
          'From there you can try a whole game against a weak opponent, or against the computer at a low level, with the board hidden. Keep the game short and simple at first.',
        ],
      },
      {
        heading: 'Common mistakes when starting',
        paragraphs: [
          'The most common mistake is to start too big. A full position with thirty pieces is too much for almost anyone at first, and failing again and again only makes the training feel hopeless. Start small and let the difficulty grow with you.',
          'The second mistake is guessing. If the picture in your head is unclear, look at the position again instead of playing a move and hoping. The aim is a clear picture, not a lucky answer.',
        ],
        bullets: [
          'Do not count squares along the edge of the board: learn them until you know them at once.',
          'Say the moves aloud or in your head in full, for example "knight from g1 to f3".',
          'After every exercise, compare your picture with the real position and see where it was wrong.',
        ],
      },
      {
        heading: 'How often to train',
        paragraphs: [
          'Ten minutes a day is enough. Blindfold training is tiring, and it works best in short, regular sessions. Stop when you start to make careless mistakes, and come back the next day.',
          'On this site you can do all of these steps: the coordinates trainer for the squares, drills for colours, knight routes and checks, and blindfold mates where you choose the number of pieces, the time to memorise and the length of the mate.',
        ],
      },
    ],
    practice: { fen: GUIDE_OPERA, label: 'Look at this mate, then try to see it with your eyes closed' },
    training: {
      links: [{ href: '/blindfold/tactics', label: 'Train with blindfold puzzles' }],
      text: 'Training is learned by doing. Put the guide into practice with blindfold puzzles: memorise the position, then find the mate in your head.',
    },
    related: ['chess-visualization', 'how-to-calculate'],
  },
  {
    slug: 'chess-visualization',
    title: 'Chess Visualization: How to See the Board',
    summary: 'Visualization is the ability to see moves and positions in your head. Why it decides how far you can calculate, and exercises that improve it.',
    group: GROUP_TRAINING,
    kind: 'Principles',
    intro: [
      'Visualization in chess is the ability to see the board in your head: where every piece stands after a few moves that have not been played yet. It is the base of calculation. You can only calculate as far as you can see clearly.',
      'The good news is that visualization can be trained like any other skill. This guide explains what goes wrong when visualization is weak, and gives exercises that make it stronger.',
    ],
    sections: [
      {
        heading: 'What weak visualization looks like',
        paragraphs: [
          'Most mistakes in calculation are not mistakes of logic but of seeing. You plan a knight fork on the fourth move of a line, and forget that your knight was captured on the second. Or you see your bishop attacking a square, but a pawn moved into its way two moves earlier.',
          'These are signs that the picture in your head is not stable. The further the line goes, the more the inner board blurs, until you are calculating a position that no longer exists.',
        ],
      },
      {
        heading: 'Exercise 1: the board without pieces',
        paragraphs: [
          'Start with the empty board. Close your eyes and answer: what colour is d5? Which squares are on the long diagonal from a1? How does a knight go from b1 to h8? These questions sound simple, but answering them at once builds the frame that every position sits on.',
        ],
      },
      {
        heading: 'Exercise 2: calculate before you touch',
        paragraphs: [
          'When you solve puzzles, do not move the pieces until you have seen the whole solution, including your opponent\'s best replies. Say the final position to yourself: where is the king, where are the attacking pieces? Then play the moves and check whether the picture was right.',
          'Short mates are ideal for this. In a mate in two or three, the line is short enough to see completely, and the mate itself tells you whether you saw it correctly.',
        ],
        diagram: position(
          GUIDE_CALCULATION,
          'White to move. 27. Qxh7+ Rxh7 28. Nf7#. Before you play the queen sacrifice, see the final position: the rook on h7 blocks its own king, and the knight on f7 gives mate.',
          [
            ['h5', 'h7'],
            ['d6', 'f7'],
          ],
        ),
      },
      {
        heading: 'Exercise 3: blindfold positions',
        paragraphs: [
          'Look at a position for a few seconds, hide it, and then answer questions about it or find the best move. Start with few pieces and plenty of time, then make it harder. This is the most direct visualization training there is, and blindfold mates on this site are built for it.',
        ],
      },
      {
        heading: 'Exercise 4: read games in notation',
        paragraphs: [
          'Read an annotated game from a book or from the world champions on this site, and try to follow a few moves at a time without a board. Stop, imagine the position, then check it on the board. Over time you will be able to follow longer and longer stretches.',
        ],
        bullets: [
          'Start with short, famous games: you will know whether your picture is right.',
          'Follow one side at a time if both together are too much.',
          'Before each check, name where every piece stands.',
        ],
      },
      {
        heading: 'Exercise 5: count the attackers',
        paragraphs: [
          'In any position from your own games, pick a square in the centre and count, without moving anything, how many white and black pieces attack it. Then imagine one exchange on that square and count again. This trains you to keep the whole board in view while one part of it changes.',
          'Do the same with the king: list every square around it and say which of them are attacked. Many mating ideas become obvious once you see that the king has no free square left.',
        ],
      },
      {
        heading: 'Why short, regular training works best',
        paragraphs: [
          'Visualization is tiring. After ten or fifteen minutes of serious work most players start to lose focus, and the exercises turn into guessing. That is why short daily sessions work better than long ones: you stop while the picture is still sharp, and come back to it the next day.',
          'Like a muscle, the inner board grows when it is used often. Skipping a week is not a disaster, but the steady rhythm is what makes the difference in the end.',
        ],
      },
      {
        heading: 'A weekly plan',
        paragraphs: [
          'Visualization grows slowly and steadily. Ten to fifteen minutes a day works better than one long session a week. A simple plan is the coordinates trainer for warming up, then a few blindfold mates, and one puzzle a day solved completely in your head before touching the board.',
          'After a few weeks most players notice the difference in their games: lines become clearer, and the mistake of a piece standing on a square it left two moves ago becomes rare.',
        ],
      },
    ],
    practice: { fen: GUIDE_CALCULATION, label: 'See the mate in your head, then check it in Board Analysis' },
    training: {
      links: [{ href: '/blindfold/tactics', label: 'Train with blindfold puzzles' }],
      text: 'Training is learned by doing. Put the guide into practice with blindfold puzzles: memorise the position, then find the mate in your head.',
    },
    related: ['blindfold-chess-for-beginners', 'how-to-calculate'],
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
      'How to train, not only what to learn: practical guides to the Woodpecker method and a daily plan for it, to getting better at tactics, to calculating variations, to visualization and to blindfold chess. Each guide ends with a link to the matching trainer on this site.',
  },
  practiceText:
    'Training is learned by doing. Put the guide into practice with a Woodpecker set of real puzzles.',
  woodpecker: false,
  trainingOnly: true,
  training: [{ href: '/woodpecker', label: 'Train with the Woodpecker Method' }],
};
