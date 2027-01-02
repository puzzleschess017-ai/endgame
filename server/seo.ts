// What search engines and link previews see: a title, description, canonical address and a few tags per
// page, put into index.html by the server (the app itself is built in the browser, and not every crawler
// runs it), plus robots.txt and sitemap.xml.

import { HUB_DESCRIPTIONS, HUB_TITLES } from '../src/utils/hubText.ts';
import { SOCIAL_LINKS } from '../src/site.ts';
import { FAQ } from '../src/utils/faq.ts';
import { PREMIUM_MONTHLY_CENTS, PREMIUM_YEARLY_CENTS } from '../src/utils/premium.ts';
import { LOCALIZED_LANGS, isTranslatedPath, localizedPath, type SiteLang } from '../src/i18n/paths.ts';
import { ARCHIVE_INDEX_PATH, archiveDayOf, archiveDays, archivePath, archiveTitle, formatDay, isArchiveDay } from '../src/utils/dailyArchive.ts';
import { LEGENDS, LEGENDS_BASE, LEGENDS_INDEX_DESCRIPTION, gamePath, legendPath, legendsTitle } from '../src/legends/index.ts';

export const DEFAULT_SITE_URL = 'https://chesstacticsguide.com';
export const SITE_NAME = 'Chess Tactics Guide';
/** The picture a shared link shows (WhatsApp, Discord, Instagram, X …): 1200×630, made from the site's own look. */
const SHARE_IMAGE_PATH = '/assets/social-card.png';

/** A share picture of its own for each training mode (made by scripts/make-share-cards.py); every other page uses the site's. */
const MODE_IMAGES: Record<string, string> = {
  '/woodpecker': '/assets/og/woodpecker.jpg',
  '/streak': '/assets/og/streak.jpg',
  '/survival': '/assets/og/survival.jpg',
  '/blindfold': '/assets/og/blindfold.jpg',
  '/blindfold/tactics': '/assets/og/blindfold.jpg',
  '/daily': '/assets/og/daily.jpg',
  '/coordinates': '/assets/og/coordinates.jpg',
  '/mate-in-2': '/assets/og/mate.jpg',
};

/** The picture shown when a page is shared (WhatsApp, Instagram, Viber...). */
export function shareImagePath(path: string | undefined): string {
  return (path && MODE_IMAGES[path]) || SHARE_IMAGE_PATH;
}
// The logo on the site's dark background: the plain logo has white letters that vanish on a white page.
const LOGO_PATH = '/icon-512.png';

export interface PageMeta {
  path: string;
  title: string;
  description: string;
  /** false: asks search engines not to list the page (personal pages) and keeps it out of the sitemap. */
  indexable: boolean;
  /** Page type for structured data: the home page is the website itself, the rest are free web apps, text pages or lessons. */
  kind: 'website' | 'app' | 'info' | 'article';
  priority: number;
  /**
   * The day (YYYY-MM-DD) the text of the page last changed, for the sitemap. Only the theory pages have one:
   * their text is what a search engine reads. Change it when you edit a lesson; a date that is too new
   * teaches the search engine to ignore all of them.
   */
  lastmod?: string;
  /** The person a page is about (a chess legend): written into its structured data. */
  person?: { name: string; birthDate: string; deathDate?: string; alternateName?: string };
}

export const PAGES: PageMeta[] = [
  {
    path: '/',
    title: 'Woodpecker & Blindfold Chess Training | Chess Tactics Guide',
    description:
      'Free chess training: the Woodpecker method online, blindfold chess, puzzle streaks, a daily puzzle and endgame lessons. In your browser, no download.',
    indexable: true,
    kind: 'website',
    priority: 1.0,
  },
  {
    path: '/woodpecker',
    title: 'Woodpecker Method Online: Free Chess Puzzles | Chess Tactics Guide',
    description:
      'Train the Woodpecker method online for free: solve the same chess puzzles again and again, faster every cycle. Puzzles from Lichess, from Easy to Expert.',
    indexable: true,
    kind: 'app',
    priority: 0.9,
  },
  {
    path: '/daily',
    title: 'Daily Chess Puzzle: Mate in 2 | Chess Tactics Guide',
    description: 'A new chess puzzle every day: find the mate in 2. Free, no account needed, the same puzzle for everybody.',
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: ARCHIVE_INDEX_PATH,
    title: 'Daily Chess Puzzle Archive: Every Mate in 2 | Chess Tactics Guide',
    description: 'Every past daily chess puzzle, one page per day: find the mate in 2, then see the solution. Popular Lichess puzzles, free.',
    indexable: true,
    kind: 'info',
    priority: 0.6,
  },
  {
    path: '/puzzles',
    title: HUB_TITLES['/puzzles'],
    description:
      HUB_DESCRIPTIONS['/puzzles'],
    indexable: true,
    kind: 'app',
    priority: 0.9,
  },
  {
    path: '/blindfold',
    title: HUB_TITLES['/blindfold'],
    description:
      HUB_DESCRIPTIONS['/blindfold'],
    indexable: true,
    kind: 'app',
    priority: 0.9,
  },
  {
    path: '/tools',
    title: HUB_TITLES['/tools'],
    description:
      HUB_DESCRIPTIONS['/tools'],
    indexable: true,
    kind: 'app',
    priority: 0.9,
  },
  {
    path: '/streak',
    title: 'Chess Puzzle Streak: How Far Can You Go? | Chess Tactics Guide',
    description:
      'Chess puzzle streak: solve tactics puzzles that start easy and get harder with every one you solve. One wrong move ends the run, so beat your best streak.',
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/mate-in-2',
    title: 'Mate in 2 Chess Puzzles with Solutions | Chess Tactics Guide',
    description:
      'Hard mate in 2 chess puzzles with solutions, free to play online: find the quiet first move, then the mate against every defence of Black.',
    indexable: true,
    kind: 'app',
    priority: 0.9,
  },
  {
    path: '/games',
    title: 'Chess Puzzles From Your Own Games | Chess Tactics Guide',
    description:
      'Type your Lichess or Chess.com username and get puzzles from your last games: the tactics you missed, found and allowed. No account needed to look.',
    indexable: true,
    kind: 'app',
    priority: 0.9,
  },
  {
    path: '/survival',
    title: 'Chess Puzzle Survival: 3 Lives, No Clock | Chess Tactics Guide',
    description:
      'Chess puzzle survival: solve tactics puzzles that get harder one by one, with 3 lives and no clock. Every wrong move costs a life. How far can you get?',
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/sprint',
    title: 'Chess Puzzle Sprint: 3 or 5 Minutes on the Clock | Chess Tactics Guide',
    description:
      'Chess puzzle sprint: solve as many tactics puzzles as you can in 3 or 5 minutes. They get harder one by one, and every mistake costs 10 seconds. Beat your best.',
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/rated-puzzles',
    title: 'Rated Chess Puzzles: Find Your Puzzle Rating | Chess Tactics Guide',
    description:
      'Free chess puzzles at your own level, with no clock and no daily limit. Every puzzle moves your rating, and the next ones follow it. No account needed.',
    indexable: true,
    kind: 'app',
    priority: 0.9,
  },
  {
    path: '/spot-the-blunder',
    title: 'Spot the Blunder: Which Chess Move Loses? | Chess Tactics Guide',
    description:
      'Two moves on the board, and one of them is a blunder from a real game. Find the one you must not play, then see how it is punished. Free, 10 positions a round.',
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/chess-eval',
    title: 'Guess the Eval: Chess Evaluation Trainer | Chess Tactics Guide',
    description:
      'Look at a position from a real game and say who is better: White, Black or nobody. Then see what Stockfish says and the best line. 10 positions a round.',
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/pawn-memory',
    title: 'Chess Memory Test: Remember the Pawns | Chess Tactics Guide',
    description:
      'A visual memory test on a chessboard: the pawns show for a moment, then you tap where they stood. Three boards, 4×4, 6×6 and 8×8, and one more pawn on every level.',
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/memory-cards',
    title: "Chess Memory Game: Match the Pieces | Chess Tactics Guide",
    description:
      "A memory card game with chess pieces: turn two cards over and find the pairs. Eleven levels, from two pairs to all twelve pieces, free and without an account.",
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/knights-tour',
    title: "Knight's Tour Puzzle Online: 5×5, 6×6 and 8×8 | Chess Tactics Guide",
    description:
      "Play the Knight's Tour online: take the knight over the whole board and visit every square once. Three boards, 5×5, 6×6 and 8×8, with take-backs and a hint.",
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/chess-clock',
    title: 'Chess Clock Online: Free for Phone and Computer | Chess Tactics Guide',
    description:
      'A free online chess clock for two players. Choose 3+2, 5+3, 10+0 or your own time, put the phone between you and tap after every move. No app needed.',
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/eight-queens',
    title: "8 Queens Puzzle Online: Can You Find All 92? | Chess Tactics Guide",
    description:
      "Play the 8 Queens puzzle online: place the queens so that none attacks another. Start with 4 queens on a 4×4 board and work up to all 92 solutions on 8×8.",
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/endgame-trainer',
    title: 'Chess Endgame Trainer: Play Against Stockfish | Chess Tactics Guide',
    description:
      'Practise the chess endgames you must know against the engine, from the basic mates to Lucena, Philidor and Vancura. The basic checkmates are free.',
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/opening-trainer',
    title: 'Free Chess Opening Trainer: Spaced Repetition | Chess Tactics Guide',
    description:
      'Learn chess openings by playing them: the Italian, Sicilian, French, London and more, move by move. Spaced repetition brings each line back before you forget it.',
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/coordinates',
    title: 'Chess Coordinates Trainer: Learn the Board Fast | Chess Tactics Guide',
    description:
      'Learn chess board coordinates against the clock: a square is named, you click it as fast as you can. Makes notation, puzzles and blindfold chess easier.',
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/blindfold/tactics',
    title: 'Blindfold Chess Tactics: Find the Mate | Chess Tactics Guide',
    description:
      'Blindfold chess tactics: memorize the position, the pieces vanish, then find the mate in 1, 2 or 3 in your head. Try a free round without an account.',
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/blindfold/drills',
    title: 'Blindfold Chess Drills: Train Board Vision | Chess Tactics Guide',
    description:
      'Chess visualization drills without a board: square colours, checks and attacks, knight routes, following moves and rebuilding a position from memory.',
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/blindfold/play',
    title: 'Play Blindfold Chess Online vs Computer | Chess Tactics Guide',
    description:
      'Play blindfold chess online against the computer: the pieces are hidden, you follow the moves and type yours. Free, 8 levels from beginner to master.',
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/blindfold/guide',
    title: 'How to Play Blindfold Chess: Step-by-Step Guide | Chess Tactics Guide',
    description:
      'How to play blindfold chess: a step-by-step guide from knowing the squares to whole blindfold games, with exercises for every step.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/analysis',
    title: 'Chess Board Analysis With Stockfish | Chess Tactics Guide',
    description:
      'Board analysis: load a game or any chess position and see every move rated with Stockfish, from brilliant to blunder. Free.',
    indexable: true,
    kind: 'app',
    priority: 0.8,
  },
  {
    path: '/editor',
    title: 'Chess Board Editor: Set Up Any Position (FEN) | Chess Tactics Guide',
    description: 'Free chess board editor: set up any position, then copy the FEN or check it in Board Analysis.',
    indexable: true,
    kind: 'app',
    priority: 0.6,
  },
  {
    path: '/endgames',
    title: 'Chess Endgame Theory and Lessons | Chess Tactics Guide',
    description:
      'Free chess endgame lessons with diagrams: the Lucena and Philidor positions, the opposition, the rule of the square, basic mates, stalemate tricks and more.',
    indexable: true,
    kind: 'info',
    priority: 0.8,
  },
  {
    path: '/endgames/king-and-pawn-opposition',
    title: 'Opposition and Key Squares in Pawn Endings | Chess Tactics Guide',
    description:
      'Learn the opposition and key squares in king and pawn endgames, and see why the same position is a win or a draw depending on who is to move.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/king-and-rook-vs-king',
    title: 'King and Rook vs King: The Box Method | Chess Tactics Guide',
    description:
      'How to checkmate with a king and rook against a lone king in at most 16 moves: cut the king off, shrink the box and give mate on the edge.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/king-and-queen-vs-king',
    title: 'King and Queen vs King: Mate Without Stalemate | Chess Tactics Guide',
    description:
      'How to checkmate with a king and queen against a lone king in at most 10 moves, and how to avoid the stalemate trap.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/lucena-position',
    title: 'The Lucena Position: How to Win a Rook Endgame | Chess Tactics Guide',
    description:
      'The Lucena position explained with diagrams: how to build the bridge with your rook and win a rook endgame with an extra pawn on the seventh rank.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/philidor-position',
    title: 'The Philidor Position: Draw a Rook Endgame | Chess Tactics Guide',
    description:
      'The Philidor position explained with diagrams: keep your rook on the sixth rank, then check from behind to hold a rook endgame a pawn down.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/wrong-colored-bishop',
    title: 'Wrong-Colored Bishop: A Draw With an Extra Piece | Chess Tactics Guide',
    description:
      'Why a bishop and a rook pawn can only draw when the bishop is the wrong colour, and how the right bishop wins the same position.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/rule-of-the-square',
    title: 'The Rule of the Square in Pawn Endings | Chess Tactics Guide',
    description:
      'The rule of the square explained with diagrams: see at a glance whether a king can catch a passed pawn, and why the side to move matters.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/queen-vs-pawn-on-the-seventh',
    title: 'Queen vs Pawn on the Seventh Rank | Chess Tactics Guide',
    description:
      'Queen against a pawn on the seventh rank: when the bishop pawn or the rook pawn draws by stalemate, and when the queen wins. With diagrams.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/bishop-and-knight-mate',
    title: 'Checkmate With Bishop and Knight | Chess Tactics Guide',
    description:
      'How to checkmate with a bishop and a knight: drive the king to the corner of the bishop\'s colour and finish with the knight. With diagrams.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/two-bishops-mate',
    title: 'Checkmate With Two Bishops | Chess Tactics Guide',
    description:
      'How to checkmate with two bishops of opposite colours: build a wall, push the king to the edge and finish with the king\'s help. With diagrams.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/two-knights-vs-king',
    title: 'Is Two Knights vs King a Draw? Yes. Here Is Why | Chess Tactics Guide',
    description:
      'Is two knights vs king a draw? Yes: two knights cannot force checkmate against a lone king. The one mate that works if the defender errs, and what to do.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/stalemate-tricks',
    title: 'Stalemate: Avoid It, or Use It to Draw | Chess Tactics Guide',
    description:
      'Typical stalemate traps with a queen, a rook and a pawn, with diagrams: how to avoid them when you are winning and use them when you are losing.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/triangulation',
    title: 'Triangulation in Chess: How to Lose a Move | Chess Tactics Guide',
    description:
      'Triangulation in chess explained with diagrams: how a king takes three moves to come back to the same square, passes the move to the opponent and wins.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/reti-endgame',
    title: 'The Réti Endgame: One King, Two Goals | Chess Tactics Guide',
    description:
      'The Réti endgame study explained move by move: how the white king walks down the diagonal, comes closer to both pawns at once and saves a lost game.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/pawn-breakthrough',
    title: 'Pawn Breakthrough: Three Against Three | Chess Tactics Guide',
    description:
      'The pawn breakthrough in chess with diagrams: how three pawns against three win by force, when the trick works and how the defender stops it in time.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/vancura-position',
    title: 'The Vancura Position: Draw From the Side | Chess Tactics Guide',
    description:
      'The Vancura position explained with diagrams: how to draw a rook endgame against a rook pawn by attacking it from the side, and where the king must stand.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/rook-vs-bishop',
    title: 'Rook vs Bishop Endgame: Find the Safe Corner | Chess Tactics Guide',
    description:
      'Rook vs bishop without pawns is normally a draw. See with diagrams which corner is safe for the king, which one loses and how to defend it.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/rook-and-bishop-vs-rook',
    title: 'Rook and Bishop vs Rook: Draw or Win? | Chess Tactics Guide',
    description:
      'Rook and bishop vs rook is a draw with the best defence. Learn the Cochrane defence, the second rank defence and the Philidor position that loses.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/queen-vs-rook',
    title: 'Queen vs Rook: How to Win It | Chess Tactics Guide',
    description:
      'How to win queen vs rook: the key position in which the rook has to leave its king, the checks that win it and the stalemate trick to avoid. With diagrams.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/endgames/opposite-colored-bishops',
    title: 'Opposite-Colored Bishops: Why So Often a Draw | Chess Tactics Guide',
    description:
      'Opposite-colored bishops explained with diagrams: why one extra pawn is a draw, how to stop two connected pawns and when two pawns far apart win.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings',
    title: 'Chess Opening Theory and Lessons | Chess Tactics Guide',
    description:
      'Free chess opening lessons with diagrams: the Italian, Ruy Lopez, Scotch, Sicilian, French, Caro-Kann, Queen\'s Gambit, London and more.',
    indexable: true,
    kind: 'info',
    priority: 0.8,
  },
  {
    path: '/openings/italian-game',
    title: 'The Italian Game: Quick Development and Attack | Chess Tactics Guide',
    description:
      'The Italian Game explained with diagrams: the Giuoco Piano, the Two Knights Defence, the ideas behind 3.Bc4 and the plans for both sides.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/ruy-lopez',
    title: 'The Ruy Lopez: The Classic Spanish Opening | Chess Tactics Guide',
    description:
      'The Ruy Lopez explained with diagrams: the Closed Variation, the Berlin Defence and the main plans after 1.e4 e5 2.Nf3 Nc6 3.Bb5.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/sicilian-defense',
    title: 'The Sicilian Defence: Fight for the Win as Black | Chess Tactics Guide',
    description:
      'The Sicilian Defence explained with diagrams: the idea of 1...c5, the Najdorf, the Dragon and how to meet White\'s side lines.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/french-defense',
    title: 'The French Defence: Solid With Counterplay | Chess Tactics Guide',
    description:
      'The French Defence explained with diagrams: the Winawer, the Advance Variation, the bad bishop problem and Black\'s pawn breaks ...c5 and ...f6.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/caro-kann-defense',
    title: 'The Caro-Kann Defence: Solid and Reliable | Chess Tactics Guide',
    description:
      'The Caro-Kann Defence explained with diagrams: the Classical and Advance Variations, and how to develop the bishop before closing the chain.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/queens-gambit',
    title: 'The Queen\'s Gambit: Classic Play With 1.d4 | Chess Tactics Guide',
    description:
      'The Queen\'s Gambit explained with diagrams: how Black declines or accepts the pawn, the main plans for both sides and the key pawn breaks.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/vienna-game',
    title: 'The Vienna Game: Knight First, Then f4 | Chess Tactics Guide',
    description:
      'Play 2.Nc3 instead of 2.Nf3, keep the f-pawn free and attack with f4, or set up quietly with Bc4 or g3.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/kings-gambit',
    title: 'The King\'s Gambit: A Pawn for the Attack | Chess Tactics Guide',
    description:
      'White gives the f-pawn with 2.f4 to open the f-file and take the centre. Learn the accepted line, 2...Bc5 and the Falkbeer.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/evans-gambit',
    title: 'The Evans Gambit: A Pawn for a Fast Attack | Chess Tactics Guide',
    description:
      'In the Italian Game White gives the b-pawn with 4.b4 to win time for c3 and d4. Learn the main lines for both sides.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/petrov-defense',
    title: 'The Petrov Defence: Solid and Symmetrical | Chess Tactics Guide',
    description:
      'Answer 2.Nf3 with 2...Nf6 and attack e4 back. A solid defence for Black that leads to balanced positions.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/pirc-defense',
    title: 'The Pirc Defence: Let White Build, Then Strike | Chess Tactics Guide',
    description:
      'Black lets White take the centre, puts the bishop on g7 and hits back later with ...c5, ...e5 or ...b5. Learn three main set-ups.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/alekhine-defense',
    title: 'The Alekhine Defence: Provoke the Pawns | Chess Tactics Guide',
    description:
      '1...Nf6 invites White\'s pawns forward so that Black can attack them later. Learn the modern line, the Exchange and the Four Pawns Attack.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/slav-defense',
    title: 'The Slav Defence: Defend d5 With the c-Pawn | Chess Tactics Guide',
    description:
      'Answer the Queen\'s Gambit with 2...c6, keep the centre and develop the light-squared bishop. Learn the main line, the Exchange and the Semi-Slav.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/grunfeld-defense',
    title: 'The Grünfeld Defence: Attack the Centre | Chess Tactics Guide',
    description:
      'Black lets White build a big pawn centre and then attacks it with pieces and ...c5. Learn the Exchange line and two quieter systems.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/queens-indian-defense',
    title: 'The Queen\'s Indian: Control e4 With the Bishop | Chess Tactics Guide',
    description:
      'After 3.Nf3 Black plays 3...b6 and puts the bishop on a6 or b7 to fight for the light squares. A solid, flexible defence.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/dutch-defense',
    title: 'The Dutch Defence: Fight for e4 With 1...f5 | Chess Tactics Guide',
    description:
      'Answer 1.d4 with 1...f5 for an unbalanced game. Learn the Leningrad, the Stonewall and the Classical Dutch.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/catalan-opening',
    title: 'The Catalan: Queen\'s Gambit With a Fianchetto | Chess Tactics Guide',
    description:
      'White combines d4 and c4 with g3 and Bg2. The bishop on g2 puts lasting pressure on the queenside. Learn the closed and open lines.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/reti-opening',
    title: 'The Réti Opening: Hit the Centre From the Side | Chess Tactics Guide',
    description:
      'Start with 1.Nf3 and attack Black\'s centre with c4 and a fianchetto. Learn the quiet line, the advance with ...d4 and the King\'s Indian Attack.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/scotch-game',
    title: 'The Scotch Game: Open the Centre at Once | Chess Tactics Guide',
    description:
      'The Scotch Game explained with diagrams: how 3.d4 opens the centre, the Classical Variation with 4...Bc5 and the Mieses Variation with 4...Nf6.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/scandinavian-defense',
    title: 'The Scandinavian Defence: Hit e4 at Once | Chess Tactics Guide',
    description:
      'The Scandinavian Defence explained with diagrams: 1...d5, the queen recapture on d5, the modern 2...Nf6 line and the plans for both sides.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/london-system',
    title: 'The London System: A Simple Set-Up With 1.d4 | Chess Tactics Guide',
    description:
      'The London System explained with diagrams: the Bf4 set-up with e3, c3 and Nbd2, the typical plans and how to meet ...c5 and ...Qb6.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/kings-indian-defense',
    title: 'The King\'s Indian Defence: Strike the Centre | Chess Tactics Guide',
    description:
      'The King\'s Indian Defence explained with diagrams: how Black lets White take the centre, then attacks it with ...e5 and a kingside pawn storm.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/nimzo-indian-defense',
    title: 'The Nimzo-Indian Defence: Pin and Control e4 | Chess Tactics Guide',
    description:
      'The Nimzo-Indian Defence explained with diagrams: the pin on c3, the Rubinstein 4.e3 and Classical 4.Qc2 variations and the ideas for both sides.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/openings/english-opening',
    title: 'The English Opening: Fight From the Flank | Chess Tactics Guide',
    description:
      'The English Opening explained with diagrams: 1.c4, the reversed Sicilian after 1...e5, the symmetrical 1...c5 and the typical plans.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/tactics',
    title: 'Chess Tactics: Lessons with Diagrams | Chess Tactics Guide',
    description:
      'Free chess tactics lessons with diagrams: fork, pin, skewer, discovered attack, double check, deflection, attraction, zugzwang and mating patterns.',
    indexable: true,
    kind: 'info',
    priority: 0.8,
  },
  {
    path: '/tactics/fork',
    title: 'The Chess Fork: Attack Two Pieces at Once | Chess Tactics Guide',
    description:
      'The chess fork explained with diagrams: knight, queen and pawn forks, why a fork with check wins material, and how to spot and avoid forks.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/tactics/pin',
    title: 'The Pin in Chess: Absolute and Relative Pins | Chess Tactics Guide',
    description:
      'Absolute and relative pins in chess with diagrams: how a pin works, examples from the Ruy Lopez and the Nimzo-Indian, and how to win a pinned piece.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/tactics/skewer',
    title: 'The Skewer: Force the Big Piece to Move | Chess Tactics Guide',
    description:
      'The skewer in chess explained with diagrams: how it differs from a pin, a skewer against the king and against the queen, and how to find one.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/tactics/discovered-attack',
    title: 'Discovered Attack in Chess: Two Threats at Once | Chess Tactics Guide',
    description:
      'Discovered attack in chess with diagrams: move one piece to open a line for another and make two threats at once, plus discovered check and a queen trap.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/tactics/double-check',
    title: 'Double Check: When Only the King Can Move | Chess Tactics Guide',
    description:
      'Double check in chess with diagrams: why only the king can move, how a double check leads to mate or wins the queen, and how to look for it.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/tactics/deflection',
    title: 'Deflection in Chess: Lure the Defender Away | Chess Tactics Guide',
    description:
      'Deflection in chess explained with diagrams: force a defender away from what it guards, from a back rank trick to the queen sacrifice of Morphy\'s Opera Game.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/tactics/attraction',
    title: 'Attraction (Decoy): Drag a Piece to a Bad Square | Chess Tactics Guide',
    description:
      'Attraction (decoy) in chess with diagrams: a sacrifice that drags the king to a bad square, with Légal\'s mate and a rook sacrifice that wins a queen.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/tactics/zugzwang',
    title: 'Zugzwang: When Every Move Makes It Worse | Chess Tactics Guide',
    description:
      'Zugzwang explained with diagrams: why the same king and pawn position is a draw with one side to move and a win with the other, and where it appears.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/tactics/back-rank-mate',
    title: 'Back Rank Mate: Patterns and How to Avoid It | Chess Tactics Guide',
    description:
      'Back rank mate in chess with diagrams: the king is trapped by its own pawns. How to give it with a rook or queen, how to see it coming and how luft stops it.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/tactics/smothered-mate',
    title: 'Smothered Mate: The Knight\'s Finishing Blow | Chess Tactics Guide',
    description:
      'The smothered mate in chess with diagrams: the knight\'s finishing blow, the pattern, a trap from the Blackburne Shilling Gambit and how to avoid it.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/guides',
    title: 'Chess Training Guides: How to Train | Chess Tactics Guide',
    description:
      'Free chess training guides: the Woodpecker method and a daily schedule for it, tactics, calculation, visualization and how to start blindfold chess.',
    indexable: true,
    kind: 'info',
    priority: 0.8,
  },
  {
    path: '/guides/woodpecker-method',
    title: 'The Woodpecker Method: A Step-by-Step Guide | Chess Tactics Guide',
    description:
      'How to train the Woodpecker method: how many puzzles, how hard, how many cycles, how fast, and what to do with the puzzles you miss.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/guides/improve-chess-tactics',
    title: 'How to Get Better at Chess Tactics | Chess Tactics Guide',
    description:
      'A practical plan to get better at chess tactics: learn the patterns, solve puzzles the right way, check every move and learn from your own games.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/guides/woodpecker-method-schedule',
    title: 'Woodpecker Method Plan: Puzzles per Day | Chess Tactics Guide',
    description:
      'A day-by-day Woodpecker method plan: how many puzzles per session, how long each cycle should take, rest between cycles and when to start a new set.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/guides/blindfold-chess-for-beginners',
    title: 'Blindfold Chess for Beginners: How to Start | Chess Tactics Guide',
    description:
      'How to start blindfold chess: learn every square, follow pieces in your head, solve short mates without seeing the board, then read games in notation.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/guides/chess-visualization',
    title: 'Chess Visualization: How to See the Board | Chess Tactics Guide',
    description:
      'Chess visualization exercises: why calculation fails when the picture blurs, and drills that train you to see the board and the moves in your head.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/guides/how-to-calculate',
    title: 'How to Calculate in Chess, Step by Step | Chess Tactics Guide',
    description:
      'How to calculate in chess, step by step: candidate moves, checks, captures and threats first, seeing the final position and the best defence.',
    indexable: true,
    kind: 'article',
    priority: 0.7,
  },
  {
    path: '/pricing',
    title: 'Pricing: Free and Premium | Chess Tactics Guide',
    description:
      'Chess Tactics Guide is free to train with. Premium is $3.99 a month or $24.99 a year, the first 7 days are free: every puzzle from your own games and every option.',
    indexable: true,
    kind: 'info',
    priority: 0.6,
  },
  {
    path: '/about',
    title: 'About | Chess Tactics Guide',
    description:
      'About Chess Tactics Guide: free chess training with mate in 2 puzzles, the Woodpecker method, blindfold drills and the chances you missed in your games.',
    indexable: true,
    kind: 'info',
    priority: 0.5,
  },
  {
    path: '/privacy',
    title: 'Privacy | Chess Tactics Guide',
    description: 'What Chess Tactics Guide stores about you, how cookies and analytics work, and how to ask for your data to be deleted.',
    indexable: true,
    kind: 'info',
    priority: 0.3,
  },
  {
    path: '/terms',
    title: 'Terms of Service | Chess Tactics Guide',
    description: 'The terms for using Chess Tactics Guide and for the Premium subscription: what you get, billing, cancelling and fair use.',
    indexable: true,
    kind: 'info',
    priority: 0.3,
  },
  {
    path: '/refunds',
    title: 'Refund and Cancellation Policy | Chess Tactics Guide',
    description: 'How to cancel a Chess Tactics Guide Premium subscription, how the free days work, and which payments are refunded.',
    indexable: true,
    kind: 'info',
    priority: 0.3,
  },
  {
    path: '/contact',
    title: 'Contact | Chess Tactics Guide',
    description: 'Contact Chess Tactics Guide: report a bug, suggest an idea or ask about your account data.',
    indexable: true,
    kind: 'info',
    priority: 0.3,
  },
  {
    path: '/login',
    title: 'Sign in | Chess Tactics Guide',
    description: 'Sign in or create a free account to use Woodpecker and Blindfold Training and keep your results on every device.',
    indexable: false,
    kind: 'app',
    priority: 0.1,
  },
  {
    path: '/review',
    title: 'Review Your Mistakes | Chess Tactics Guide',
    description: 'The chess puzzles you missed come back tomorrow, after 3 days and after 7, until you solve them every time.',
    indexable: false,
    kind: 'app',
    priority: 0.1,
  },
  {
    path: '/unsubscribe',
    title: 'Daily puzzle by email | Chess Tactics Guide',
    description: 'Turns off the daily puzzle emails of Chess Tactics Guide.',
    indexable: false,
    kind: 'app',
    priority: 0.1,
  },
  {
    path: '/gift',
    title: 'A gift for you: Premium for 30 days | Chess Tactics Guide',
    description: 'Every mate in 2, longer Woodpecker sets and all endgames, free for 30 days. No card needed.',
    indexable: false,
    kind: 'app',
    priority: 0.1,
  },
  {
    path: '/levels',
    title: 'Levels | Chess Tactics Guide',
    description: 'Earn XP by solving chess puzzles and level up from Pawn to Grandmaster. See every level and how to earn XP.',
    indexable: false,
    kind: 'app',
    priority: 0.1,
  },
  {
    path: '/badges',
    title: 'My badges | Chess Tactics Guide',
    description: 'Every badge you can earn on Chess Tactics Guide, and how far you are with each one.',
    indexable: false,
    kind: 'app',
    priority: 0.1,
  },
  {
    path: '/statistics',
    title: 'Statistics | Chess Tactics Guide',
    description: 'Your personal records in every chess training mode, saved in your browser.',
    indexable: false,
    kind: 'app',
    priority: 0.1,
  },
];

// The chess legends (src/legends): the section, each player and each game.
PAGES.push(
  { path: LEGENDS_BASE, title: legendsTitle({ kind: 'index' }), description: LEGENDS_INDEX_DESCRIPTION, indexable: true, kind: 'info', priority: 0.7 },
  ...LEGENDS.flatMap((legend): PageMeta[] => [
    {
      path: legendPath(legend),
      title: legendsTitle({ kind: 'player', legend }),
      description: legend.description,
      indexable: true,
      kind: 'article',
      priority: 0.7,
      person: { name: legend.name, birthDate: legend.birthDate, deathDate: legend.deathDate, alternateName: legend.nickname },
    },
    ...legend.games.map((game, index) => ({
      path: gamePath(legend, game),
      title: legendsTitle({ kind: 'game', legend, game, index }),
      description: game.description,
      indexable: true,
      kind: 'article' as const,
      priority: 0.6,
    })),
  ]),
);

// The day the lessons (src/theory) last changed. One date for each collection: bump it when you edit a lesson.
const THEORY_LASTMOD: Record<string, string> = { '/endgames': '2026-12-28', '/openings': '2026-12-16', '/tactics': '2026-12-16', '/guides': '2026-12-15', '/world-champions': '2026-12-10' };
for (const page of PAGES) {
  const lastmod = THEORY_LASTMOD['/' + page.path.split('/')[1]];
  if (lastmod) page.lastmod = lastmod;
}

const UNKNOWN_TITLE = `Page not found | ${SITE_NAME}`;

/** "/streak/" and "/streak" are the same page. */
export function normalizePath(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}

/** The page of one past daily puzzle (/daily/2026-12-07). */
export function archivePage(day: string): PageMeta {
  return {
    path: archivePath(day),
    title: `${archiveTitle(day)} | ${SITE_NAME}`,
    description: `The daily chess puzzle of ${formatDay(day)}: find the mate in 2, then see the solution. A popular Lichess puzzle, free, no account needed.`,
    indexable: true,
    kind: 'article',
    priority: 0.4,
    lastmod: day,
  };
}

/** The page at this path: a fixed page, or a past daily puzzle (today's and future days are not pages yet). */
export function pageFor(pathname: string, now: Date = new Date()): PageMeta | undefined {
  const path = normalizePath(pathname);
  // The link of a gift carries its code (/gift/<code>).
  const fixed = PAGES.find((page) => page.path === (/^\/gift\/[A-Za-z0-9-]+$/.test(path) ? '/gift' : path));
  if (fixed) return fixed;
  const day = archiveDayOf(path);
  return day && isArchiveDay(day, now) ? archivePage(day) : undefined;
}

export function cleanSiteUrl(raw: string | undefined): string {
  const value = (raw ?? '').trim().replace(/\/+$/, '');
  return /^https?:\/\/[^\s/]+$/i.test(value) ? value : DEFAULT_SITE_URL;
}

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** What the structured data of a page needs to be in the page's language: its texts, the names and addresses of pages. */
interface DataWords {
  lang: SiteLang;
  text: (english: string) => string;
  name: (page: PageMeta) => string;
  url: (page: PageMeta) => string;
}

/** The structured data of /de/... is in German, like the page: the question of a FAQ must stand on the page word for word. */
function dataWords(page: PageMeta, siteUrl: string, language?: PageLanguage): DataWords {
  const local = language && language.lang !== 'en' && isLocalized(page) ? language : undefined;
  const lang: SiteLang = local?.lang ?? 'en';
  return {
    lang,
    text: (english) => local?.translate(english) ?? english,
    name: (p) => translatedTitle(p.title, local).split(' | ')[0],
    url: (p) => absolute(siteUrl, isLocalized(p) ? lang : 'en', p.path),
  };
}

/** "Home > Tactics > The Chess Fork" for a lesson, "Home > Tactics" for an index: Google shows it in the results. */
function breadcrumb(page: PageMeta, siteUrl: string, words: DataWords): Record<string, unknown> | null {
  const parts = page.path.split('/').filter(Boolean);
  if (parts.length === 0 || !THEORY_LASTMOD['/' + parts[0]]) return null;
  const trail: Array<{ name: string; url: string }> = [{ name: SITE_NAME, url: absolute(siteUrl, words.lang, '/') }];
  // Every level of the path that is a page of its own: Home > Chess Legends > Mikhail Tal > one game.
  for (let i = 1; i <= parts.length; i++) {
    const path = '/' + parts.slice(0, i).join('/');
    const level = i === parts.length ? page : PAGES.find((p) => p.path === path);
    if (level) trail.push({ name: words.name(level), url: words.url(level) });
  }
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: item.url })),
  };
}

/** What Premium costs (utils/premium.ts), as structured data. */
const PREMIUM_OFFERS = [
  { '@type': 'Offer', name: 'Premium, monthly', price: (PREMIUM_MONTHLY_CENTS / 100).toFixed(2), priceCurrency: 'USD' },
  { '@type': 'Offer', name: 'Premium, yearly', price: (PREMIUM_YEARLY_CENTS / 100).toFixed(2), priceCurrency: 'USD' },
];

function jsonLd(page: PageMeta, siteUrl: string, language?: PageLanguage): string {
  const words = dataWords(page, siteUrl, language);
  const url = words.url(page);
  const description = words.text(page.description);
  const data: Record<string, unknown> =
    page.kind === 'website'
      ? // The site itself: one, with one address, in every language.
        { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: siteUrl + '/', description, publisher: { '@id': `${siteUrl}/#organization` } }
      : page.kind === 'article'
        ? {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: words.name(page),
            url,
            mainEntityOfPage: url,
            description,
            image: siteUrl + SHARE_IMAGE_PATH,
            ...(page.lastmod ? { dateModified: page.lastmod } : {}),
            ...(page.person ? { about: { '@type': 'Person', ...page.person, name: words.text(page.person.name), jobTitle: 'Chess player' } } : {}),
            inLanguage: words.lang,
            author: { '@type': 'Organization', name: SITE_NAME, url: siteUrl },
            publisher: { '@type': 'Organization', name: SITE_NAME, url: siteUrl },
            isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: siteUrl },
          }
      : page.kind === 'info'
        ? {
            '@context': 'https://schema.org',
            '@type': page.path === '/about' ? 'AboutPage' : page.path === '/contact' ? 'ContactPage' : 'WebPage',
            name: words.name(page),
            url,
            description,
            isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: siteUrl },
          }
        : {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: words.name(page),
          url,
          description,
          inLanguage: words.lang,
          applicationCategory: 'GameApplication',
          operatingSystem: 'Any',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          publisher: { '@type': 'Organization', name: SITE_NAME, url: siteUrl },
        };
  const crumbs = breadcrumb(page, siteUrl, words);
  // Home also says who is behind the site: its name, logo and accounts elsewhere, so Google can tie them together.
  const organization =
    page.path === '/'
      ? {
          '@type': 'Organization',
          '@id': `${siteUrl}/#organization`,
          name: SITE_NAME,
          url: siteUrl + '/',
          logo: siteUrl + LOGO_PATH,
          sameAs: SOCIAL_LINKS.map((link) => link.href),
        }
      : null;
  // Home also describes the training app itself, with its free plan and the two Premium prices (utils/premium.ts).
  const app =
    page.path === '/'
      ? {
          '@type': 'WebApplication',
          '@id': `${siteUrl}/#app`,
          name: SITE_NAME,
          url: siteUrl + '/',
          description,
          applicationCategory: 'EducationalApplication',
          operatingSystem: 'Any',
          publisher: { '@id': `${siteUrl}/#organization` },
          offers: [
            { '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'USD' },
            ...PREMIUM_OFFERS,
          ],
        }
      : null;
  // The common questions shown on the page (utils/faq.ts), as FAQPage data.
  const faq = FAQ[page.path]
    ? {
        '@type': 'FAQPage',
        mainEntity: FAQ[page.path].items.map((item) => ({
          '@type': 'Question',
          name: words.text(item.q),
          acceptedAnswer: { '@type': 'Answer', text: words.text(item.a) },
        })),
      }
    : null;
  const extra = [crumbs, organization, app, faq].filter((item): item is Record<string, unknown> => item !== null);
  const out = extra.length ? { '@context': 'https://schema.org', '@graph': [{ ...data, '@context': undefined }, ...extra] } : data;
  // "<" is escaped so the data can never close the script tag.
  return JSON.stringify(out).replace(/</g, '\\u003c');
}

/**
 * Replaces the generic tags of index.html with the ones of the page (or "not found" for an unknown path).
 * `content` is the text of the page (see prerender.ts): it goes into the empty root element, which the app
 * replaces when it starts.
 */
/** Search results show about 60 characters of a title, so a longer one leaves out the " | Chess Tactics Guide" at its end. */
export const SEARCH_TITLE_MAX = 60;

export function searchTitle(title: string): string {
  const suffix = ` | ${SITE_NAME}`;
  return title.length > SEARCH_TITLE_MAX && title.endsWith(suffix) ? title.slice(0, -suffix.length) : title;
}

/**
 * True for a page that has an address in every language (/ru/woodpecker...). Pages that are only in English (the list
 * is in src/i18n/paths.ts, shared with the links) redirect to their English address, so no half-English page is
 * indexed as Russian or Japanese.
 */
export function isLocalized(page: PageMeta): boolean {
  return page.indexable && isTranslatedPath(page.path);
}

function absolute(siteUrl: string, lang: SiteLang, path: string): string {
  const local = localizedPath(lang, path);
  return siteUrl + (local === '/' ? '/' : local);
}

/** The language of a page and how to translate its texts (server/i18n.ts); English needs neither. */
export interface PageLanguage {
  lang: SiteLang;
  /** The translation of a text, or null when there is none (the text stays English). */
  translate: (text: string) => string | null;
}

/** A title in the page's language: the whole title, or its first part with " | Chess Tactics Guide" kept. */
function translatedTitle(title: string, language?: PageLanguage): string {
  if (!language || language.lang === 'en') return title;
  const whole = language.translate(title);
  if (whole) return whole;
  const suffix = ` | ${SITE_NAME}`;
  if (title.endsWith(suffix)) {
    const head = language.translate(title.slice(0, -suffix.length));
    if (head) return head + suffix;
  }
  return title;
}

/** `head` is extra markup for the end of the head (the preload links of server/preload.ts). */
export function renderPage(
  template: string,
  page: PageMeta | undefined,
  siteUrl: string,
  content?: string,
  head?: string,
  language?: PageLanguage,
  /** What follows "?" in a link that is sent with a preview of its own (a challenge): og:url has to keep it. */
  sharedQuery?: string,
): string {
  const lang: SiteLang = language?.lang ?? 'en';
  const localized = page ? lang === 'en' || isLocalized(page) : false;
  const title = escapeHtml(page ? searchTitle(translatedTitle(page.title, language)) : UNKNOWN_TITLE);
  const rawDescription = page ? page.description : 'This page does not exist.';
  const description = escapeHtml((lang !== 'en' && language?.translate(rawDescription)) || rawDescription);
  // The address of this page in this language; an English-only page in another language points to the English one.
  const url = page ? absolute(siteUrl, localized ? lang : 'en', page.path) : null;
  const image = siteUrl + shareImagePath(page?.path);
  const robots = page && page.indexable && localized ? 'index, follow' : 'noindex, follow';
  // Every language of the page, so search engines show each searcher the right one; x-default is the English one.
  const alternates =
    page && isLocalized(page)
      ? [
          `<link rel="alternate" hreflang="en" href="${absolute(siteUrl, 'en', page.path)}" />`,
          ...LOCALIZED_LANGS.map((code) => `<link rel="alternate" hreflang="${code}" href="${absolute(siteUrl, code, page.path)}" />`),
          `<link rel="alternate" hreflang="x-default" href="${absolute(siteUrl, 'en', page.path)}" />`,
        ]
      : [];

  const tags = [
    `<meta name="description" content="${description}" />`,
    `<meta name="robots" content="${robots}" />`,
    url ? `<link rel="canonical" href="${url}" />` : '',
    ...alternates,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    url ? `<meta property="og:url" content="${url}${sharedQuery ? `?${sharedQuery}` : ''}" />` : '',
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${page && MODE_IMAGES[page.path] ? title : `${SITE_NAME}: Train tactics. Every day.`}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    page && page.indexable ? `<script type="application/ld+json">${jsonLd(page, siteUrl, language)}</script>` : '',
    head ?? '',
  ]
    .filter(Boolean)
    .join('\n    ');

  // Function replacers: a "$" in the text (a price, say) must not be read as a replacement pattern.
  return template
    .replace(/<html lang="en"/i, () => `<html lang="${lang}"${lang === 'fa' ? ' dir="rtl"' : ''}`)
    .replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${title}</title>`)
    .replace(/\s*<meta\s+(?:name|property)="(?:description|og:title|og:description|og:type|twitter:card)"[^>]*>/gi, '')
    .replace(/<\/head>/i, () => `    ${tags}\n  </head>`)
    // A page with its own text already has a heading: drop the generic fallback, so the page has one <h1>.
    .replace(/\s*<noscript>[\s\S]*?<\/noscript>/i, (block) => (content ? '' : block))
    .replace(/<div id="root"><\/div>/, () => `<div id="root">${content ?? ''}</div>`);
}

export function robotsTxt(siteUrl: string): string {
  // The daily puzzle pages load their puzzle from the API: search engines that run the page must be able to read it,
  // or they see "could not be loaded" and treat the page as a soft 404. The rest of the API stays closed.
  return [
    'User-agent: *',
    'Allow: /',
    'Allow: /api/puzzles/daily',
    'Disallow: /api/',
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n');
}

export function sitemapXml(siteUrl: string, now: Date = new Date()): string {
  // The daily puzzle changes every day (UTC), so its page is new every day.
  const today = now.toISOString().slice(0, 10);
  const pages = [...PAGES.filter((page) => page.indexable), ...archiveDays(now).map(archivePage)];
  const entry = (page: PageMeta, lang: SiteLang) => {
    const lastmod = page.path === '/daily' || page.path === ARCHIVE_INDEX_PATH ? today : page.lastmod;
    return `  <url>\n    <loc>${escapeHtml(absolute(siteUrl, lang, page.path))}</loc>\n${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ''}    <priority>${page.priority.toFixed(1)}</priority>\n  </url>`;
  };
  // Every page in English, then the pages that have their own address in each other language.
  const entries = [
    ...pages.map((page) => entry(page, 'en')),
    ...LOCALIZED_LANGS.flatMap((lang) => pages.filter(isLocalized).map((page) => entry(page, lang))),
  ].join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}
