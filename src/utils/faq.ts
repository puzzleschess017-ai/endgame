// Common questions of the training pages. Shown under the trainer (components/PageFaq.tsx), written into the
// HTML the server sends (server/prerender.ts) and given to search engines as FAQPage data (server/seo.ts), all
// from this one list, so what a search engine reads is what a visitor sees.
import { ACCESS } from './access.ts';
import { GUEST_BLINDFOLD_ROUND } from './guestTrial.ts';
import { MATE2_COUNT } from '../matein2/progress.ts';
import { PREMIUM_MONTHLY_LABEL, PREMIUM_TRIAL_DAYS, PREMIUM_YEARLY_LABEL } from './premium.ts';
import { OPENING_LINES_COUNT } from './pricing.ts';
import { streakTarget } from './streak.ts';
import { SURVIVAL_STRIKES } from './survival.ts';

export interface FaqItem {
  q: string;
  a: string;
}

export interface PageFaqData {
  heading: string;
  items: FaqItem[];
}

const GUEST_SET = ACCESS.guest.woodpecker.counts[0];
const most = (list: number[]) => Math.max(...list);

export const FAQ: Record<string, PageFaqData> = {
  // Home: what a first-time visitor asks before signing up or paying.
  '/': {
    heading: 'Common questions',
    items: [
      {
        q: 'Do I need an account?',
        a: `Not to look around: Puzzle Streak, Survival, Sprint, Coordinate Training, Board Analysis and every lesson are open to everyone. You can also try a Woodpecker set of ${GUEST_SET} puzzles, a blindfold round of ${GUEST_BLINDFOLD_ROUND} puzzles, a Mate in 2, an endgame and a round of Chess Eval. A free account opens much more of each of them and keeps your results on every device.`,
      },
      {
        q: 'What is free, and what does Premium add?',
        a: `Training is free. A free account gets every line of the Opening Trainer and all of Woodpecker except the endgame sets, the Mixed level and the sets of 500 and 1000 puzzles: up to ${most(ACCESS.free.woodpecker.counts)} puzzles, up to ${most(ACCESS.free.woodpecker.cycles)} cycles and every level from Easy to Expert. Premium (${PREMIUM_MONTHLY_LABEL} a month or ${PREMIUM_YEARLY_LABEL} a year, the first ${PREMIUM_TRIAL_DAYS} days free) finds the chances you missed in your last ${most(ACCESS.premium.games.counts)} games and trains them with you, and opens every endgame of the Endgame Trainer, endgame Woodpecker sets, every Mate in 2 puzzle, as many rounds of Chess Eval as you like, and every blindfold level and drill.`,
      },
      {
        q: 'Is it right for my level?',
        a: 'Yes, if you know how the pieces move. Woodpecker sets go from Easy to Expert, and blindfold training starts with a mate in one move and only a few pieces on the board.',
      },
      {
        q: 'How do I enter a move in blindfold training?',
        a: 'Type it in chess notation, for example Qh7#. In a mate in 2 or 3 you enter your moves one at a time and see the replies.',
      },
      {
        q: 'Where do the puzzles come from?',
        a: 'From the open Lichess puzzle database, released under the CC0 licence: more than 120,000 puzzles, rated by thousands of players.',
      },
      {
        q: 'Can I cancel, or get my money back?',
        a: `The first ${PREMIUM_TRIAL_DAYS} days are free: cancel before they end and you pay nothing. After that you can cancel at any time and keep Premium until the end of the period you paid for. Payments already taken are not refunded, so use the free days to try everything.`,
      },
    ],
  },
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
        q: 'Can I stop a set and go on later?',
        a: 'Yes. The set you are playing waits in this browser until you come back. With Premium you can also save as many sets as you like: each one keeps its puzzles, its cycles and your place, and you go on with it on any device.',
      },
      {
        q: 'Does the Woodpecker method work?',
        a: 'It trains pattern recognition: after a few cycles you see the tactics of the set at a glance, and the same patterns come up in your own games. It works best together with playing and analysing your games, not instead of them.',
      },
      {
        q: 'Where do the puzzles come from?',
        a: 'From the open Lichess puzzle database, rated by thousands of players. You can train classic puzzles of every kind or, with Premium, endgames only, from Easy (800 to 1400) to Expert (2200 and up).',
      },
      {
        q: 'Is this the official Woodpecker Method?',
        a: 'No. Chess Tactics Guide is an independent site and is not affiliated with the authors or the publisher of the book The Woodpecker Method. It lets you train the same idea with free puzzles.',
      },
    ],
  },
  '/blindfold/tactics': {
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
        a: 'Yes, you type your moves in chess notation, for example Qh7#. If the names of the squares do not come without thinking yet, Coordinate Training and the square colour drill help.',
      },
      {
        q: 'Which drills are there besides the mates?',
        a: 'Square colours, check or not, attacked squares, diagonals, knight routes, moves needed, counting squares, the rule of the square and opposition, following a sequence of moves, and rebuilding a whole position from memory.',
      },
      {
        q: 'Is blindfold training free?',
        a: `You can try a round of ${GUEST_BLINDFOLD_ROUND} mate-in-1 puzzles and the square colour drill without an account. A free account opens the first levels and keeps your results; Premium opens every level and every drill.`,
      },
    ],
  },
  '/streak': {
    heading: 'Common questions',
    items: [
      {
        q: 'How hard are the puzzles in Puzzle Streak?',
        a: `The first puzzle is rated about ${streakTarget(1)}, and they get harder one by one, fast at first and more slowly later. The 10th is rated about ${streakTarget(10)}, the 20th about ${streakTarget(20)}, the 50th about ${streakTarget(50)} and the 100th about ${streakTarget(100)}.`,
      },
      {
        q: 'Can I play against a friend?',
        a: 'Yes. At the end of a run press “Challenge a friend” and send the link. Your friend gets the same puzzles in the same order and has to beat your score. No account is needed.',
      },
      {
        q: 'What happens after a wrong move?',
        a: 'One wrong move ends the streak. You may skip one puzzle per run, so use the skip on a puzzle you really cannot see. Your best streak is saved, and a free account keeps it on every device.',
      },
      {
        q: 'Is Puzzle Streak good training?',
        a: 'It trains accuracy under pressure: you only lose by playing a move you have not checked. Take your time on every puzzle, because there is no clock. For learning new patterns, the Woodpecker method works better.',
      },
    ],
  },
  '/survival': {
    heading: 'Common questions',
    items: [
      {
        q: 'How is Puzzle Survival different from Puzzle Streak?',
        a: `The puzzles get harder in the same way: the first one is rated about ${streakTarget(1)} and the 50th about ${streakTarget(50)}. The difference is the lives: in Survival you have ${SURVIVAL_STRIKES} instead of one, so one mistake does not end the run and you can reach harder puzzles.`,
      },
      {
        q: 'Is there a time limit?',
        a: 'No. There is no clock in Puzzle Survival, so you can calculate every puzzle to the end before you move. That is also the best way to play it.',
      },
      {
        q: 'Do I need an account?',
        a: 'No. Puzzle Survival is free for everyone. Without an account your best run is kept in this browser; a free account keeps it on every device.',
      },
    ],
  },
  '/pawn-memory': {
    heading: 'Common questions',
    items: [
      {
        q: 'Does remembering pawns help my chess?',
        a: 'It trains you to hold a picture of the board in your head, and you need that picture when you calculate. It is a warm-up: it does not replace solving puzzles and playing.',
      },
      {
        q: 'How many pawns can people remember?',
        a: 'Most people can hold only a few separate things in mind at once. Whoever sees groups of pawns instead of single squares gets much further.',
      },
      {
        q: 'Is Pawn Memory free?',
        a: 'Yes, all three boards and all their levels, with or without an account. A free account keeps your best levels on every device.',
      },
    ],
  },
  '/memory-cards': {
    heading: 'Common questions',
    items: [
      { q: 'Do I start again when I run out of misses?', a: 'No. You try the same level again with new cards, and the levels you have cleared stay yours.' },
      { q: 'Can a level be lost through bad luck?', a: 'No. Somebody who forgets nothing always has enough misses, however the cards lie.' },
      { q: 'Is Memory Cards free?', a: 'Yes, all eleven levels, with or without an account. A free account keeps your level on every device.' },
    ],
  },
  '/knights-tour': {
    heading: 'Common questions',
    items: [
      { q: "Can the Knight's Tour always be solved?", a: 'From the square the knight gets here, yes. On the 5×5 board it only works from squares of the colour of the corners, so the game never starts on the others.' },
      { q: "How many Knight's Tours are there?", a: 'On the 5×5 board there are 1,728. On the 8×8 board there are more than 19 quadrillion, so there is always another one.' },
      { q: "Does the Knight's Tour help my chess?", a: 'You learn to see the jumps of the knight without counting, and which squares it can hardly leave. It is a puzzle and a warm-up, not a replacement for tactics.' },
    ],
  },
  '/chess-clock': {
    heading: 'Common questions',
    items: [
      { q: 'What does 3+2 mean on a chess clock?', a: 'Each player has 3 minutes for the whole game and gets 2 more seconds after every move. 5+0 means 5 minutes and nothing added.' },
      { q: 'Who starts the clock?', a: 'Black taps first, and the time of White begins. White moves, taps the own half, and then the time of Black runs.' },
      { q: 'Which time should we choose?', a: 'For a quick game 5+3, for a calm one 15+10. In games of an hour or more there is time to calculate properly, and you learn the most from them.' },
      { q: 'Does the screen stay on?', a: 'Yes, while the clock is running, in every newer browser. The time is also right if the phone locks: it is measured from the last tap.' },
    ],
  },
  '/eight-queens': {
    heading: 'Common questions',
    items: [
      { q: 'How many solutions does the 8 Queens puzzle have?', a: '92. If turned and mirrored boards count as the same, 12 are left.' },
      { q: 'Who invented the 8 Queens puzzle?', a: 'The chess problem composer Max Bezzel published it in 1848. Mathematicians, Gauss among them, worked on it soon after.' },
      { q: 'Why does it start with 4 queens?', a: 'With 2 or 3 queens on a board of that size there is no solution. 4 is the first number that works, and it has 2 solutions.' },
    ],
  },
  '/rated-puzzles': {
    heading: 'Common questions',
    items: [
      { q: 'What is a good puzzle rating?', a: 'It depends on how long you have played. Around 1000 you see simple forks and mates in one, around 1500 combinations of two or three moves, and above 2000 long and quiet ones.' },
      { q: 'Is a puzzle rating the same as a rating in games?', a: 'No. It is usually higher, because in a puzzle you know that there is something to find. Compare it only with your own rating of last month.' },
      { q: 'Which puzzles change my rating?', a: 'Only Rated Puzzles and the daily puzzle, each puzzle once. The other modes, such as Puzzle Streak and Woodpecker, do not change it.' },
      { q: 'Are Rated Puzzles free?', a: 'Yes, with no daily limit. You can play without an account; a free account keeps your rating on every device.' },
    ],
  },
  '/spot-the-blunder': {
    heading: 'Common questions',
    items: [
      { q: 'What is a blunder in chess?', a: 'A very bad move: one that loses a piece, the game or a won position at once. In chess notation it is marked with two question marks, for example Qd8??.' },
      { q: 'How do I stop blundering?', a: 'Before every move, stop for a moment and ask what your opponent can do after it: every check, every capture, every threat. That is exactly what you practise here.' },
      { q: 'Where do the positions come from?', a: 'From games on Lichess. Somebody really played the losing move, and Stockfish has checked that the other one is fine.' },
      { q: 'Is Spot the Blunder free?', a: 'Yes. You can try one round without an account, and a free account gets a new round every day. Premium opens as many rounds as you like.' },
    ],
  },
  '/chess-eval': {
    heading: 'Common questions',
    items: [
      {
        q: 'What does an evaluation of +1.5 mean?',
        a: 'White stands better, by about a pawn and a half. A minus means that Black stands better. The number counts everything, not only the pieces: a safe king or active pieces can be worth as much as a pawn.',
      },
      {
        q: 'Where do the positions come from?',
        a: 'From games of strong players on Lichess. Stockfish has checked every position twice, and positions near the border of two answers were left out.',
      },
      {
        q: 'Is Chess Eval free?',
        a: 'Yes. You can try one round without an account, and a free account gets a new round every day. Premium opens as many rounds as you like.',
      },
    ],
  },
  '/mate-in-2': {
    heading: 'Common questions',
    items: [
      {
        q: 'Why are these puzzles so hard?',
        a: 'They are composed so that the obvious moves fail. Even strong players need several minutes for one. Do not hurry: there is no clock, and one puzzle solved slowly teaches more than ten guessed.',
      },
      {
        q: 'How do I solve a mate in 2?',
        a: "Look at the squares the black king can go to and at the moves Black has. Then look for a quiet move that covers the last free square, or one after which every move of Black makes things worse. A check on the first move usually lets the king out.",
      },
      {
        q: 'Can a puzzle have two solutions?',
        a: 'No. Every puzzle here was checked by computer: exactly one first move mates in two against every defence. If you think you found another one, play it and the board shows the move that saves Black.',
      },
      {
        q: 'Is my progress saved?',
        a: 'Yes. The solved puzzles are marked in this browser, and with an account on every device. The XP you earn is added to your level.',
      },
      {
        q: 'How many puzzles can I play for free?',
        a: `One without an account, and ${ACCESS.free.mate2.most} new ones every day with a free account. What you have played stays open. Premium opens all ${MATE2_COUNT} at once.`,
      },
    ],
  },
  '/games': {
    heading: 'Common questions',
    items: [
      {
        q: 'Do I have to sign in to Lichess or Chess.com?',
        a: 'No. Your games there are public, so your username is enough. We never ask for your password.',
      },
      {
        q: 'How long does the search take?',
        a: 'About half a minute for 10 games on a computer, longer on a phone. It runs in your browser, and you can stop it at any time: what was found stays.',
      },
      {
        q: 'Why does a computer analysis show more mistakes?',
        a: 'An analysis marks every mistake. Here the blunders are counted too, but only a real tactic becomes a puzzle: a moment when one move wins and no other one does.',
      },
    ],
  },
  '/sprint': {
    heading: 'Common questions',
    items: [
      {
        q: 'How does Puzzle Sprint work?',
        a: 'Choose 3 or 5 minutes and solve as many puzzles as you can before the clock runs out. The puzzles start easy and get harder one by one. There are no lives: every wrong move costs 10 seconds. Puzzles solved in a row fill the combo bar: 3 in a row give 3 seconds back, 6 give 5, 10 give 7 and 15 give 10. A mistake resets the combo to 0.',
      },
      {
        q: 'Can I play against a friend?',
        a: 'Yes. At the end of a run press “Challenge a friend” and send the link. Your friend gets the same puzzles in the same order and has to beat your score. No account is needed.',
      },
      {
        q: 'How is it different from Puzzle Streak?',
        a: 'Puzzle Streak has no clock and ends at the first mistake, so you can calculate every puzzle to the end. Sprint has a clock instead, and a mistake costs time: it trains you to see the tactic quickly, the way you need it in blitz.',
      },
      {
        q: 'Is my best score saved?',
        a: 'Yes, your best score for 3 minutes and for 5 minutes. Without an account it is kept in this browser; a free account keeps it on every device.',
      },
    ],
  },
  '/opening-trainer': {
    heading: 'Common questions',
    items: [
      {
        q: 'How does the opening trainer work?',
        a: 'Pick an opening and a line. You play your side on the board and the other side moves by itself. The first time an arrow shows every move; after that you play the line from memory.',
      },
      {
        q: 'What is spaced repetition?',
        a: 'A line you play without a mistake comes back after 1, 3, 7, 14 and 30 days, a little before you would forget it. A mistake brings it back tomorrow. This way you spend your time on the lines you do not know yet.',
      },
      {
        q: 'Is the opening trainer free?',
        a: `Yes. The first line of every opening needs no account, and a free account opens all ${OPENING_LINES_COUNT} lines.`,
      },
    ],
  },
  '/coordinates': {
    heading: 'Common questions',
    items: [
      {
        q: 'Why learn the chess coordinates?',
        a: 'Knowing every square by name makes it easier to read chess books, follow notation, enter moves in blindfold training and talk about positions. It is the first step towards seeing the board in your head.',
      },
      {
        q: 'How does the coordinates trainer work?',
        a: 'A square is named, for example e4, and you click it on the board as fast as you can. A run lasts 30 seconds, or you can practise without a clock. You can play from White\'s or Black\'s side.',
      },
      {
        q: 'What is a good score?',
        a: 'Beginners usually find 10 to 15 squares in 30 seconds. With a few minutes of practice a day, 25 to 30 comes within a couple of weeks. Practise from Black\'s side too: it is harder, and you will need it in your games.',
      },
    ],
  },
  '/blindfold/play': {
    heading: 'Common questions',
    items: [
      {
        q: 'How strong is the computer?',
        a: 'There are 8 levels. Level 1 plays at about 400 rating and makes many mistakes, level 4 is about 1300, level 6 about 1900, and level 8 plays at master strength, about 2700.',
      },
      {
        q: 'Can I take back a move?',
        a: 'Yes. You can take back a move at any time, resign, and start a new game. A takeback is useful for learning, but try to play the whole game without one now and then.',
      },
      {
        q: 'How can I learn from my games?',
        a: 'When the game is over, open it in Board Analysis. The Stockfish engine shows where the evaluation changed: that is where the game was won or lost, and those moments are what to study.',
      },
    ],
  },
  '/endgames/two-knights-vs-king': {
    heading: 'Two knights vs king: common questions',
    items: [
      {
        q: 'Is two knights vs king a draw?',
        a: 'Yes. With correct defence it is a draw: a king and two knights cannot force checkmate against a lone king. A mate only happens if the defending king walks into it.',
      },
      {
        q: 'Can two knights ever checkmate a king?',
        a: "Yes, but only with the defender's help. With the king trapped in the corner a knight can give mate, but a careful defender never lets the king be driven there and keeps it in the centre.",
      },
      {
        q: 'Is it a draw automatically, like king against king?',
        a: 'No. Because a checkmate is still possible on the board, the game does not end by itself. It ends in a draw by agreement, by the fifty-move rule or by repetition.',
      },
      {
        q: 'Can two knights win against a king and pawn?',
        a: 'Sometimes. With a pawn the defender may run out of safe moves, so in some positions two knights win. It is one of the hardest endings, and the result depends on how far the pawn has advanced.',
      },
    ],
  },
  '/tactics/deflection': {
    heading: 'Deflection in chess: common questions',
    items: [
      {
        q: 'What is a deflection in chess?',
        a: 'A tactic that forces an enemy piece away from its job, usually with a sacrifice or a capture it has to answer. The piece or square it was guarding then falls.',
      },
      {
        q: 'What is the difference between deflection and attraction (decoy)?',
        a: 'A deflection drags a defender away from where it is needed. An attraction, or decoy, drags a piece onto a bad square, often the king onto a square where it can be checkmated or forked.',
      },
      {
        q: 'How do I spot a deflection?',
        a: 'Ask which enemy piece holds the position together. If one piece guards something important, look for a check or a capture that forces it to move, and see what is left unguarded.',
      },
    ],
  },
  '/openings/london-system': {
    heading: 'London System: common questions',
    items: [
      {
        q: 'Is the London System good for beginners?',
        a: 'Yes. White plays the same set-up against almost every reply, so there is little theory to learn, and the positions are solid. It is a good way to learn plans instead of memorising long lines.',
      },
      {
        q: 'Is the London System too passive?',
        a: 'It is solid rather than passive. White keeps plans with Ne5 and a kingside attack or the central break e4, and world champions use it in top games.',
      },
      {
        q: 'What is the best defence against the London System?',
        a: 'The most testing plan is ...c5 with ...Qb6, hitting d4 and b2. Trading the dark-squared bishops with ...Bd6, or a King\'s Indian set-up with ...g6 and ...e5, are good alternatives.',
      },
    ],
  },
  '/tactics/discovered-attack': {
    heading: 'Discovered attack: common questions',
    items: [
      {
        q: 'What is a discovered attack in chess?',
        a: 'You move one piece and open the line of another piece behind it. Both pieces now attack at once, so the opponent faces two threats in one move.',
      },
      {
        q: 'What is a discovered check?',
        a: 'A discovered attack where the opened line leads to the enemy king. The opponent has to answer the check, so the piece that moved can take something for free, often the queen.',
      },
      {
        q: 'What is the difference between a discovered check and a double check?',
        a: 'In a double check both pieces give check at the same time. Then the only answer is a king move, because no single move can block or capture both checking pieces.',
      },
      {
        q: 'How can I practise discovered attacks?',
        a: 'Solve puzzles with the pattern and repeat the same set a few times, as in the Woodpecker method. In your own games, check every line from your rooks, bishops and queen to the enemy king and queen.',
      },
    ],
  },
  '/tactics/back-rank-mate': {
    heading: 'Back rank mate: common questions',
    items: [
      {
        q: 'What is a back rank mate?',
        a: 'A checkmate on the first or the eighth rank: a rook or queen checks along the last rank, and the king cannot escape because its own pawns block the squares in front of it.',
      },
      {
        q: 'How do I avoid a back rank mate?',
        a: 'Make an escape square for the king, called luft, by moving one of the pawns in front of it (for example h3), and keep a rook or the queen guarding your back rank.',
      },
      {
        q: 'Why is the back rank mate so common?',
        a: 'After castling, the pawns in front of the king usually stay at home, and the rooks often leave the back rank. One check on the last rank is then enough, at every level of play.',
      },
    ],
  },
};
