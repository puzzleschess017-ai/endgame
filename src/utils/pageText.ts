// What each training page is, in plain words: shown under the trainer to visitors without an account (and so to
// search engines, which read the page after it has run), and written into the HTML by the server (server/prerender.ts)
// for the moment before the app starts. One text for both, so the two can not drift apart.
import { HUB_DESCRIPTIONS } from './hubText.ts';
import { ACCESS } from './access.ts';
import { DAILY_RULES } from './dailyRules.ts';
import { streakTarget } from './streak.ts';

export interface PageText {
  h1: string;
  paragraphs: string[];
  bullets?: string[];
  /** More headed sections under the first text (how it works, why train it). */
  sections?: Array<{ heading: string; paragraphs?: string[]; bullets?: string[] }>;
  /** The link under the text: where to start. */
  start?: { href: string; label: string };
}

/** The puzzles of Streak and Survival, which are equally hard. */
const HOW_HARD = [
  `The first puzzle is rated about ${streakTarget(1)}, the 10th about ${streakTarget(10)}, the 50th about ${streakTarget(50)} and the 100th about ${streakTarget(100)}.`,
  'The rating climbs fast at first and more slowly later.',
];

export const TRAINING_TEXTS: Record<string, PageText> = {
  '/woodpecker': {
    h1: 'Woodpecker Method Online: Free Chess Puzzles',
    paragraphs: [
      'Train the Woodpecker method online, for free: choose a set of puzzles from the Lichess database, solve it, then solve the same set again, faster each cycle. Repeating the same positions is how the patterns stick.',
      'You choose how many puzzles are in a set (20 to 1000), how many cycles you go through (3 to 9), the difficulty (Easy, Medium, Hard, Expert or Mixed) and the puzzle type (classic or endgame). You can try a set of 5 puzzles without an account. A free account opens everything except the endgame sets, the Mixed level and the sets of 500 and 1000 puzzles, which are part of Premium.',
    ],
    sections: [
      {
        heading: 'What is the Woodpecker method?',
        paragraphs: [
          'The Woodpecker method trains chess by repetition. It was developed by the Swedish chess player Hans Tikkanen and described by him and Axel Smith in their book The Woodpecker Method (2018). Instead of always solving new puzzles, you solve one fixed set several times, so the patterns become automatic and you spot them at a glance in your own games.',
        ],
      },
      {
        heading: 'How a Woodpecker set works here',
        bullets: [
          'Pick the number of puzzles, the number of cycles, the difficulty and the puzzle type.',
          'Cycle 1: solve every puzzle carefully. Your time and accuracy are recorded.',
          'Next cycles: the same puzzles again, trying to be faster without more mistakes.',
          'After each cycle, review the puzzles you missed or solved slowest.',
          'Your cycles are saved, so you can see how much faster you got.',
        ],
      },
    ],
    start: { href: '/woodpecker', label: 'Start a Woodpecker set' },
  },
  '/streak': {
    h1: 'Puzzle Streak',
    paragraphs: ['Solve chess puzzles that get harder one by one. One wrong move ends your streak, so the aim is to get as far as you can and beat your best streak.'],
    sections: [
      {
        heading: 'How Puzzle Streak works',
        bullets: [
          ...HOW_HARD,
          'You may skip one puzzle per run.',
          'One wrong move ends the streak, and your best streak is saved.',
        ],
      },
      {
        heading: 'Why train with a puzzle streak?',
        paragraphs: [
          'With no clock you can take your time and calculate every move, as in a real game. Because the puzzles keep getting harder, every streak ends where your tactical vision ends, and beating your best streak shows that you are improving.',
        ],
      },
    ],
    start: { href: '/streak', label: 'Start a streak' },
  },
  '/mate-in-2': {
    h1: 'Mate in 2 Chess Puzzles with Solutions',
    paragraphs: [
      `Hard mate in 2 puzzles, among them the ones from our Instagram reels: White moves first and gives mate on the second move, whatever Black answers. You can play one of them without an account and ${ACCESS.free.mate2.most} new ones a day with a free one.`,
      'Even strong players need several minutes for one, so solve them slowly.',
      'Most of them are composed problems, not positions from games, so the first move is rarely a check. If your move does not work, the board shows how Black escapes; if it works, Black defends and you still have to find the mate.',
    ],
    sections: [
      {
        heading: 'How to solve a hard mate in 2',
        bullets: [
          'Count the squares the black king can go to.',
          'Do not start with a check. Look for a quiet move that takes away the last free square.',
          'See which mates White already has if Black could pass, then find a move that keeps them.',
          'Before you move, go through every answer of Black, captures and checks included.',
        ],
      },
      {
        heading: 'Every solution is checked',
        paragraphs: [
          'Show solution gives the first move and the mate after every defence of Black. A computer checked every position, so there is exactly one right first move.',
        ],
      },
    ],
    start: { href: '/mate-in-2', label: 'Start solving' },
  },
  '/games': {
    h1: 'Chess Puzzles From Your Own Games',
    paragraphs: [
      'Type your username on Lichess or Chess.com. The engine goes through your newest games and turns the tactics in them into puzzles: the ones you missed, the ones you found and the ones your opponent had.',
      'Most players miss the same kind of chance again and again, so your own games are the best puzzles you can get: they come from your openings and your opponents.',
    ],
    sections: [
      {
        heading: 'What becomes a puzzle',
        bullets: [
          'A moment when one move wins and no other one does: a mate, a fork, a pin, a sacrifice.',
          'You play the whole combination, to the mate or until you have won what it wins.',
          'Taking a piece that hangs, or taking back, is no puzzle. Your blunders are counted too, but only those with a tactic in them become puzzles.',
        ],
      },
      {
        heading: 'What is free',
        bullets: [
          `Without an account you see the tactics in your last ${ACCESS.guest.games.counts[0]} games.`,
          `With a free account you search your last ${ACCESS.free.games.counts[0]} games once a week and solve every puzzle found in them.`,
          `Premium searches up to ${Math.max(...ACCESS.premium.games.counts)} games, opens every puzzle, trains them in Woodpecker cycles and counts your blunders week by week.`,
        ],
      },
    ],
    start: { href: '/games', label: 'See what you missed' },
  },
  '/survival': {
    h1: 'Puzzle Survival',
    paragraphs: ['Solve chess puzzles that get harder one by one. You have 3 lives and no clock: every wrong move costs a life, and the run ends when the last life is gone.'],
    sections: [
      {
        heading: 'How Puzzle Survival works',
        bullets: [
          ...HOW_HARD,
          'A wrong move costs one of your 3 lives; the run ends when all 3 are gone.',
          'Your best run is saved, so you can try to beat it.',
        ],
      },
      {
        heading: 'Survival or Streak?',
        paragraphs: [
          'The puzzles are equally hard in both. Puzzle Survival forgives two mistakes, so it suits longer runs and players who are still building their tactics. Puzzle Streak ends at the first mistake, so every move counts.',
        ],
      },
    ],
    start: { href: '/survival', label: 'Start a survival run' },
  },
  '/rated-puzzles': {
    h1: 'Rated Puzzles',
    paragraphs: ['Chess puzzles at your own level, one after another, with no clock and no daily limit. Every puzzle moves your rating, so you always know how strong you are in tactics.'],
    sections: [
      {
        heading: 'How the puzzle rating works',
        bullets: [
          'Everybody starts at 1200. The question mark beside the rating goes away after about ten puzzles.',
          'A solved puzzle gives points and a missed one takes them: more when the result is a surprise.',
          'You get puzzles close to your rating, or easier or harder ones if you like. An easier one gives fewer points and a harder one more.',
          'Choose one motif, such as the fork or the pin, or play them all mixed.',
          'Every puzzle counts once, on the first try. One wrong move ends it, and then you see the solution.',
        ],
      },
    ],
    start: { href: '/rated-puzzles', label: 'Start solving' },
  },
  '/spot-the-blunder': {
    h1: 'Spot the Blunder',
    paragraphs: ['Two moves are drawn on the board. One is fine, the other loses. It trains the check that saves the most points: before you play a move, look at what your opponent can do after it.'],
    sections: [
      {
        heading: 'How Spot the Blunder works',
        bullets: [
          'A round has 10 positions, from easy to hard, and there is no clock.',
          'Every blunder was really played in a game on Lichess.',
          'You say which of the two moves is the blunder.',
          'After every answer the board plays the blunder and how it is punished.',
        ],
      },
      {
        heading: 'How to see a blunder before you play it',
        bullets: [
          'Imagine the move on the board, and then look for every check, capture and threat of your opponent.',
          'Ask what the piece did on its old square: did it guard something?',
          'Look at the squares around both kings.',
          'Look for two of your pieces that a knight, a pawn or a queen can attack at once.',
        ],
      },
    ],
    start: { href: '/spot-the-blunder', label: 'Start a round' },
  },
  '/chess-eval': {
    h1: 'Guess the Eval',
    paragraphs: ['Look at a position from a real game and say who is better. It trains the question you ask yourself in every game: do I stand well here, or do I have to defend?'],
    sections: [
      {
        heading: 'How Chess Eval works',
        bullets: [
          'A round has 10 positions from games of strong players, and there is no clock.',
          'You choose one of five answers: White or Black is winning, White or Black is a bit better, or it is equal.',
          'The right answer gives 10 points, one step away gives 5.',
          'After every answer you see the evaluation of Stockfish and the best line.',
        ],
      },
      {
        heading: 'What to look at first',
        bullets: [
          'Count the pieces and pawns.',
          'Look at both kings: which one is easier to attack?',
          'Compare the pieces: whose are active, and whose have nothing to do?',
          'Look at whose move it is and at every check and capture. One move can change it all.',
        ],
      },
    ],
    start: { href: '/chess-eval', label: 'Start a round' },
  },
  '/pawn-memory': {
    h1: 'Pawn Memory',
    paragraphs: ['A visual memory test on a chessboard. The pawns show for a moment, then they are gone, and you tap every square they stood on.'],
    sections: [
      {
        heading: 'How Pawn Memory works',
        bullets: [
          'Choose the board: Easy is 4×4, Medium is 6×6 and Hard is the whole chessboard, 8×8.',
          'Level 1 has one pawn, and every level adds one more, until only one square is empty.',
          'The pawns can stand on any square of the board from the first level on.',
          'You choose how long you see the pawns: 3, 5 or 10 seconds.',
          'One wrong square ends the run.',
        ],
      },
      {
        heading: 'How to remember more pawns',
        bullets: [
          'Look for shapes: a line, a triangle, a pair. Four shapes are easier to keep than twelve squares.',
          'Go over the board in the same order every time, for example from left to right.',
          'With more than half of the board full, remember the empty squares.',
        ],
      },
    ],
    start: { href: '/pawn-memory', label: 'Start at level 1' },
  },
  '/memory-cards': {
    h1: 'Chess Memory Cards',
    paragraphs: ['A memory game with chess pieces. The cards lie face down: turn two over, and if they show the same piece in the same colour they stay open.'],
    sections: [
      {
        heading: 'How Memory Cards works',
        bullets: [
          'Level 1 has two pairs, and every level adds one, up to all twelve pieces on level 11.',
          'White and black pieces are different: a white knight and a black knight are not a pair.',
          'Every level allows only a few misses. When they are used up, you try the same level again.',
          'The cards lie differently every time.',
        ],
      },
      {
        heading: 'How to remember the cards',
        bullets: [
          'Turn over a new card first, and only then one you have seen: a known card first gives nothing away.',
          'Give every card a place in words, for example: queen in the corner, rook next to it.',
          'Work row by row, so that you always know which cards you have seen.',
        ],
      },
    ],
    start: { href: '/memory-cards', label: 'Start with two pairs' },
  },
  '/knights-tour': {
    h1: "Knight's Tour",
    paragraphs: ["The Knight's Tour is an old chess puzzle: the knight goes over the whole board and stands on every square exactly once."],
    sections: [
      {
        heading: "How the Knight's Tour works",
        bullets: [
          'Choose the board: Easy is 5×5, Medium is 6×6 and Hard is the whole chessboard, 8×8.',
          'The knight starts on a square from which the tour can be done, and it is another one every time.',
          'The dots show where it can jump. You can take back as many jumps as you like.',
          'The button Ways out shows how many ways out every next square has.',
        ],
      },
      {
        heading: "How to solve the Knight's Tour",
        bullets: [
          'Always jump to the square with the fewest ways out. This rule was found by H. C. von Warnsdorff in 1823, and it nearly always works.',
          'Visit the corners and the edges first: they are the easiest squares to leave behind.',
          'When you are stuck, take back a few jumps, not only one: the mistake was usually made earlier.',
        ],
      },
    ],
    start: { href: '/knights-tour', label: 'Start on the 5×5 board' },
  },
  '/chess-clock': {
    h1: 'Chess Clock',
    paragraphs: ['A free chess clock for a game over the board. It works in the browser of any phone, tablet or computer, without an app and without an account.'],
    sections: [
      {
        heading: 'How the chess clock works',
        bullets: [
          'Choose the time: 3+2 means 3 minutes for each player and 2 more seconds after every move.',
          'Put the phone between you. Each player taps the own half after a move, and the time of the other one runs.',
          'The first tap belongs to Black: it starts the time of White.',
          'On a computer, Space changes the side. Pause stops both times.',
        ],
      },
    ],
    start: { href: '/chess-clock', label: 'Open the clock' },
  },
  '/eight-queens': {
    h1: '8 Queens Puzzle',
    paragraphs: ['Place eight queens on the chessboard so that none of them attacks another. The puzzle is from 1848, and it has 92 solutions.'],
    sections: [
      {
        heading: 'How the 8 Queens puzzle works',
        bullets: [
          'Start with 4 queens on a 4×4 board, then 5, 6 and 7, up to 8 queens on the chessboard.',
          'No two queens may stand on the same rank, file or diagonal. Queens that attack each other turn red.',
          'Every board has several solutions: 2, 10, 4, 40 and 92. The page remembers the ones you have found.',
        ],
      },
      {
        heading: 'How to solve it',
        bullets: [
          'Every file needs exactly one queen, so go file by file from left to right.',
          'Try a knight’s jump from one queen to the next: two queens a knight’s jump apart never attack each other.',
          'Turn or mirror a solution and you usually have a new one.',
        ],
      },
    ],
    start: { href: '/eight-queens', label: 'Start with 4 queens' },
  },
  '/sprint': {
    h1: 'Puzzle Sprint',
    paragraphs: [
      'Solve as many chess puzzles as you can in 3 or 5 minutes. They start easy and get harder one by one, so you train to see a tactic quickly, the way you need it in blitz.',
      'There are no lives: a wrong move costs 10 seconds. Puzzles solved in a row fill the combo bar and win time back.',
    ],
    start: { href: '/sprint', label: 'Start a sprint' },
  },
  '/endgame-trainer': {
    h1: 'Endgame Trainer',
    paragraphs: ['Practise the chess endgames you must know against the engine, from the basic mates to Lucena, Philidor and Vancura. The basic checkmates are free.'],
    start: { href: '/endgame-trainer', label: 'Start training' },
  },
  '/opening-trainer': {
    h1: 'Chess Opening Trainer',
    paragraphs: ['Learn the openings by playing them: you make the moves of your side on the board, and spaced repetition brings each line back just before you would forget it.'],
    start: { href: '/opening-trainer', label: 'Start the opening trainer' },
  },
  '/coordinates': {
    h1: 'Chess Coordinates Trainer',
    paragraphs: ['Practise the names of the squares against the clock: a square is named, and you click it on the board as fast as you can. Knowing the coordinates by heart makes notation, puzzles and blindfold chess easier.'],
    start: { href: '/coordinates', label: 'Start Coordinate Training' },
  },
  '/blindfold/tactics': {
    h1: 'Blindfold Tactics',
    paragraphs: [
      'Memorize the position, then the pieces disappear and you find the checkmate without seeing them. You choose how many pieces are on the board, how long you have to memorize and how many moves the mate takes.',
      'You can try a round of 5 mate-in-1 puzzles and the square colour drill without an account. A free account opens the first levels and keeps your results; Premium opens every level and every drill.',
    ],
    sections: [
      {
        heading: 'How blindfold training works',
        bullets: [
          'The position stays for 5 to 15 seconds. If you choose a list of the pieces instead of the board, you get 1 to 3 minutes.',
          'The pieces vanish and only the empty board is left.',
          'You type the checkmating move in chess notation, for example Qh7#.',
          'Mates in 2 or 3 moves: you type your moves one at a time and see the replies.',
        ],
      },
      {
        heading: 'Why train blindfold?',
        paragraphs: [
          'Seeing the board in your head is the skill behind calculating long lines: when you calculate, the pieces on the real board stay where they are and you have to imagine where they go. Blindfold puzzles train exactly that, a little at a time.',
        ],
      },
    ],
    start: { href: '/blindfold/tactics', label: 'Start blindfold training' },
  },
  '/blindfold/drills': {
    h1: 'Blindfold Drills',
    paragraphs: ['Chess visualization drills without a board: square colours, checks and attacks, knight routes, following moves and rebuilding a position from memory.'],
    start: { href: '/blindfold/drills', label: 'Start training' },
  },
  '/blindfold/play': {
    h1: 'Play Blindfold Chess vs Computer',
    paragraphs: [
      'Play a whole game of chess against the computer without seeing the pieces. The board stays empty: you follow the moves in the move list and type yours in chess notation, for example e4, Nf3 or O-O. If you lose track, you can peek at the board for 3 seconds.',
      'Choose one of 8 levels, from a beginner who makes mistakes (about 400 rating) up to master strength. A low level is the best start, so you can concentrate on the board in your head. Free, no account needed.',
    ],
    start: { href: '/blindfold/play', label: 'Play blindfold chess' },
  },

  '/analysis': {
    h1: 'Board Analysis',
    paragraphs: ['Set up or load any chess position, play moves on the board and check them with the Stockfish engine. Paste a game and every move gets its mark, from brilliant to blunder, and each side its accuracy. The board and the engine are free for everybody. Your first whole game needs no account, and a free account analyzes 5 a day.'],
    start: { href: '/analysis', label: 'Open the analysis board' },
  },
  '/editor': {
    h1: 'Board Editor',
    paragraphs: ['A free chess board editor: set up any position with the pieces you want, copy the FEN, or open the position in Board Analysis to check it with the engine.'],
    start: { href: '/editor', label: 'Open the board editor' },
  },
  '/daily': {
    h1: 'Daily Chess Puzzle',
    paragraphs: [
      'A new chess puzzle every day, the same one for everybody: your opponent has just moved, find the mate in 2. It is free and needs no account.',
      `Every puzzle comes from the open Lichess puzzle database and is a popular mate in 2 rated between ${DAILY_RULES.minRating} and ${DAILY_RULES.maxRating}. A new one comes every day at midnight UTC. When you have solved it, you can share your result.`,
    ],
    start: { href: '/daily/archive', label: 'See every past daily puzzle and its solution' },
  },
};

/** The pages with a card for each training (src/pages/HubPage.tsx), for search engines. */
export const HUB_TEXTS: Record<string, PageText> = {
  '/puzzles': {
    h1: 'Chess Puzzles',
    paragraphs: [HUB_DESCRIPTIONS['/puzzles']],
    start: { href: '/streak', label: 'Start a streak' },
  },
  '/blindfold': {
    h1: 'Blindfold Chess Training',
    paragraphs: [HUB_DESCRIPTIONS['/blindfold']],
    start: { href: '/blindfold/tactics', label: 'Start blindfold training' },
  },
  '/tools': {
    h1: 'Tools',
    paragraphs: [HUB_DESCRIPTIONS['/tools']],
    start: { href: '/analysis', label: 'Open the analysis board' },
  },
};
