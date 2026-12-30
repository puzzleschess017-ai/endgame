// The opening theory lessons. Every line is written as moves, and the diagrams and practice positions are
// computed from them with chess.js when they are first shown (all of them at once froze a phone for a moment). The tests
// read every one, so a typo in a move fails there instead of showing a wrong board.
// A lesson also needs an entry in server/seo.ts (a test checks that).

import { Chess } from 'chess.js';
import type { Diagram, Lesson, TheoryCollection } from './types.ts';

export const OPENINGS_BASE = '/openings';

/** The position after a line of moves, e.g. after('1. e4 e5 2. Nf3'). Throws if a move is illegal. */
export function after(pgn: string): string {
  const chess = new Chess();
  chess.loadPgn(pgn);
  return chess.fen();
}

/** An object with the position after a line of moves, worked out when it is first read. */
function withPosition<T extends { pgn: string }>(item: T): T & { fen: string } {
  let fen: string | undefined;
  return Object.defineProperty(item, 'fen', { enumerable: true, get: () => (fen ??= after(item.pgn)) }) as T & { fen: string };
}

/** A diagram of the position after a line of moves. */
function board(pgn: string, caption: string, arrows?: Array<[string, string]>): Diagram {
  return withPosition({ caption, arrows, pgn });
}

/** The "practise this" button: opens the line in Board Analysis, ready to step through. */
function practise(pgn: string, label: string, line?: string): Lesson['practice'] {
  return withPosition({ pgn, label, line });
}

export const OPENING_LESSONS: Lesson[] = [
  {
    slug: 'italian-game',
    title: 'The Italian Game: Quick Development and Attack',
    summary: 'Develop with 1.e4 e5 2.Nf3 Nc6 3.Bc4, aim at f7 and choose between a calm Giuoco Piano and sharper tries.',
    group: 'Open games: 1.e4 e5',
    kind: 'Opening',
    intro: [
      'The Italian Game is one of the oldest openings and a good first one to learn. White puts the bishop on its most active square, eyes the weak f7 pawn and develops with the principles of the opening in mind.',
    ],
    sections: [
      {
        heading: 'The first moves',
        paragraphs: [
          'After 1.e4 e5 2.Nf3 Nc6 3.Bc4, the bishop on c4 attacks f7, the square only the king protects at the start. Black usually replies 3...Bc5 (the Giuoco Piano, the "quiet game") or 3...Nf6 (the Two Knights Defence).',
        ],
        diagram: board('1. e4 e5 2. Nf3 Nc6 3. Bc4', 'The Italian Game. The bishop on c4 eyes the f7 pawn.', [['c4', 'f7']]),
      },
      {
        heading: 'Giuoco Piano: a slow fight for the centre',
        paragraphs: [
          'The modern way is 4.c3 and 5.d3. White prepares d4 or a slow manoeuvre with Nbd2 and a knight jump to the kingside, and keeps a flexible position. Both sides castle and the game is decided in the middlegame.',
        ],
        diagram: board(
          '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 d6 6. O-O',
          'A typical Giuoco Piano. White has a solid centre and plenty of ways to continue.',
        ),
      },
      {
        heading: 'Two Knights: the sharp line',
        paragraphs: [
          'After 3...Nf6 4.Ng5 White attacks f7 a second time. Black\'s best answer is 4...d5 5.exd5 and now 5...Na5, which saves the pawn on f7 and drives the bishop away. The tempting 5...Nxd5 allows 6.Nxf7, the Fried Liver Attack, where Black is in real danger.',
        ],
        diagram: board(
          '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Na5',
          'The main line of the Two Knights Defence. Black is a pawn down for now, but the bishop will be driven away and Black gets active play.',
          [['a5', 'c4']],
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'White\'s plan: castle, build the centre with c3 and d4 or d3, and bring the pieces to the kingside.',
          'Black\'s plan: castle, play ...d6 and ...a6 or ...h6, and be ready for ...d5 when it is safe.',
          'Watch f7 (and f2 for White). Many beginner traps start on the f-file.',
        ],
      },
    ],
    practice: practise(
      '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 d6 6. O-O a6 7. Bb3 Ba7 8. Nbd2 O-O',
      'Step through the Giuoco Piano in Board Analysis',
      'Giuoco Piano',
    ),
    related: ['ruy-lopez', 'scotch-game'],
  },
  {
    slug: 'ruy-lopez',
    title: 'The Ruy Lopez: The Classic Spanish Opening',
    summary: 'Pin the knight with 3.Bb5, keep long-term pressure on e5 and learn the Closed, Berlin and Exchange variations.',
    group: 'Open games: 1.e4 e5',
    kind: 'Opening',
    intro: [
      'The Ruy Lopez, also called the Spanish Game, has been a top-level weapon for more than a century. White does not threaten anything at once; the pressure on the knight that defends e5 builds slowly and is felt for the whole game.',
    ],
    sections: [
      {
        heading: 'The first moves',
        paragraphs: [
          'After 1.e4 e5 2.Nf3 Nc6 3.Bb5, the bishop attacks the knight that protects the e5 pawn. It does not win the e5 pawn by force, but it takes away a defender and makes Black\'s life harder.',
        ],
        diagram: board('1. e4 e5 2. Nf3 Nc6 3. Bb5', 'The Ruy Lopez. The bishop pins the defender of the e5 pawn.', [['b5', 'c6']]),
      },
      {
        heading: 'The Closed Ruy Lopez',
        paragraphs: [
          'The main line goes 3...a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 d6 8.c3 O-O 9.h3. White builds a strong centre with c3 and d4, Black keeps a solid position and has counter-chances on the queenside.',
        ],
        diagram: board(
          '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3',
          'The Closed Ruy Lopez. White plans d4, Black plans ...Na5 and ...c5.',
        ),
      },
      {
        heading: 'The Berlin Defence: an early endgame',
        paragraphs: [
          'With 3...Nf6 Black develops at once. After 4.O-O Nxe4 5.d4 Nd6 6.Bxc6 dxc6 7.dxe5 Nf5 8.Qxd8+ Kxd8 the queens come off. Black loses the right to castle but has the bishop pair and a very solid position, and this endgame is hard to beat.',
        ],
        diagram: board(
          '1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 4. O-O Nxe4 5. d4 Nd6 6. Bxc6 dxc6 7. dxe5 Nf5 8. Qxd8+ Kxd8',
          'The Berlin endgame. White has the better pawn structure, Black has the two bishops.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'White often plays Re1, c3 and d4 to open the centre when the moment is right.',
          'Black\'s ...a6 and ...b5 gain space and drive the bishop to b3.',
          'Exchange Variation (4.Bxc6): White damages the pawn structure and plays for an endgame with a healthy kingside majority.',
        ],
      },
    ],
    practice: practise(
      '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3',
      'Step through the Closed Ruy Lopez in Board Analysis',
    ),
    related: ['italian-game', 'scotch-game'],
  },
  {
    slug: 'sicilian-defense',
    title: 'The Sicilian Defence: Fight for the Win as Black',
    summary: 'Answer 1.e4 with 1...c5, trade a wing pawn for a central one and learn the Najdorf and Dragon set-ups.',
    group: 'Answers to 1.e4',
    kind: 'Defence',
    intro: [
      'The Sicilian Defence is one of the most popular answers to 1.e4. Black does not copy White\'s central pawn but attacks the d4 square from the side, which leads to unbalanced positions where both sides have a real chance to win.',
    ],
    sections: [
      {
        heading: 'The idea behind 1...c5',
        paragraphs: [
          'Black\'s c-pawn fights for d4. If White opens the centre with d4 and trades it, Black has given a wing pawn for a central pawn and gets a half-open c-file. White usually has more space, Black gets counterplay on the queenside.',
        ],
        diagram: board('1. e4 c5', 'The Sicilian Defence. The pawn on c5 controls d4.', [['c5', 'd4']]),
      },
      {
        heading: 'The Open Sicilian and the Najdorf',
        paragraphs: [
          'After 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 we reach the Najdorf, a favourite of many world champions. The little move ...a6 stops a knight or a bishop jumping to b5 and prepares ...e5 or ...b5.',
        ],
        diagram: board(
          '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6',
          'The Najdorf Variation. Black controls b5 and keeps many ways to build a centre.',
        ),
      },
      {
        heading: 'The Dragon',
        paragraphs: [
          'With 5...g6 Black puts the bishop on g7 on the long diagonal, like the body of a dragon. White usually answers with the Yugoslav Attack: 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4. White attacks on the kingside, Black on the c-file, and the game is a race.',
        ],
        diagram: board(
          '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4',
          'The Dragon, Yugoslav Attack. Both kings are about to be attacked.',
        ),
      },
      {
        heading: 'If White avoids the open lines',
        bullets: [
          'The Alapin, 2.c3, prepares d4 with a pawn centre. Black can answer with 2...d5 or 2...Nf6.',
          'The Closed Sicilian, 2.Nc3, followed by g3 and Bg2, avoids early theory.',
          'In every Sicilian, remember that Black\'s plan is counterplay, so do not trade off your active pieces without a reason.',
        ],
      },
    ],
    practice: practise(
      '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 e5 7. Nb3 Be6',
      'Step through the Najdorf in Board Analysis',
      'English Attack',
    ),
    related: ['french-defense', 'caro-kann-defense', 'scandinavian-defense'],
  },
  {
    slug: 'french-defense',
    title: 'The French Defence: Solid With Counterplay',
    summary: 'Meet 1.e4 with 1...e6 and 2...d5: a sturdy pawn chain, a tricky light-squared bishop and a plan with ...c5.',
    group: 'Answers to 1.e4',
    kind: 'Defence',
    intro: [
      'The French Defence, 1.e4 e6, prepares ...d5 so that the centre is challenged at once. The price is a bishop on c8 that is shut in by its own pawns, and the reward is a solid position with a clear plan.',
    ],
    sections: [
      {
        heading: 'The basic structure',
        paragraphs: [
          'After 1.e4 e6 2.d4 d5, White can advance with 3.e5, defend with 3.Nc3 or 3.Nd2, or trade on d5. Black\'s main counter is the pawn break ...c5, which attacks the base of White\'s pawn chain on d4.',
        ],
        diagram: board('1. e4 e6 2. d4 d5', 'The French Defence. Black challenges the centre at once.', [['d5', 'e4']]),
      },
      {
        heading: 'The Winawer: a sharp fight',
        paragraphs: [
          'After 3.Nc3 Bb4 Black pins the knight. The typical line goes 4.e5 c5 5.a3 Bxc3+ 6.bxc3 Ne7. White has the two bishops and a space advantage, but the doubled pawns on the c-file are weak, and Black attacks them.',
        ],
        diagram: board(
          '1. e4 e6 2. d4 d5 3. Nc3 Bb4 4. e5 c5 5. a3 Bxc3+ 6. bxc3 Ne7',
          'The Winawer. White has the bishop pair, Black targets the weak pawns on c3 and d4.',
        ),
      },
      {
        heading: 'The Advance: Black attacks the chain',
        paragraphs: [
          'In the Advance Variation, 3.e5 c5 4.c3 Nc6 5.Nf3 Qb6, Black puts pressure on d4 with the c-pawn and the knight, while the queen eyes b2. White gets space, Black gets a target. Later Black often frees the position with ...f6.',
        ],
        diagram: board(
          '1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6',
          'The Advance Variation. The d4 pawn is under pressure from the c-pawn and the knight, and the queen eyes b2.',
          [['c5', 'd4'], ['c6', 'd4'], ['b6', 'b2']],
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'Black\'s bad bishop on c8: try to trade it or free it with ...b6 and ...Ba6, or ...Bd7 and ...Bb5.',
          'The pawn breaks ...c5 and ...f6 are Black\'s two ways to fight the pawn chain.',
          'White\'s plan is usually a kingside attack, supported by the space that e5 gives.',
        ],
      },
    ],
    practice: practise(
      '1. e4 e6 2. d4 d5 3. Nc3 Bb4 4. e5 c5 5. a3 Bxc3+ 6. bxc3 Ne7',
      'Step through the Winawer in Board Analysis',
    ),
    related: ['caro-kann-defense', 'sicilian-defense'],
  },
  {
    slug: 'caro-kann-defense',
    title: 'The Caro-Kann Defence: Solid and Reliable',
    summary: 'Play 1.e4 c6 and 2...d5 to get a sound pawn structure and a bishop that is free to develop before ...e6.',
    group: 'Answers to 1.e4',
    kind: 'Defence',
    intro: [
      'The Caro-Kann looks like the French, but with one important difference: Black plays ...c6 instead of ...e6, so the bishop on c8 is not locked in. It is a favourite of players who want a healthy structure and are not afraid of a long game.',
    ],
    sections: [
      {
        heading: 'The first moves',
        paragraphs: [
          'After 1.e4 c6 2.d4 d5 the pawn on c6 supports d5. Black will trade or hold the centre and then develop the light-squared bishop outside the pawn chain, before closing it in with ...e6.',
        ],
        diagram: board('1. e4 c6 2. d4 d5', 'The Caro-Kann. The c6 pawn supports the centre and leaves the c8 bishop free.', [['c6', 'd5']]),
      },
      {
        heading: 'The Classical Variation',
        paragraphs: [
          'The main line is 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6 6.h4 h6 7.Nf3 Nd7 8.h5 Bh7 9.Bd3 Bxd3 10.Qxd3. Black\'s bishop has been developed and then traded for White\'s, and Black is left with a solid, compact pawn structure.',
        ],
        diagram: board(
          '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6 7. Nf3 Nd7 8. h5 Bh7 9. Bd3 Bxd3 10. Qxd3',
          'The Classical Caro-Kann. Black will play ...e6 and ...Ngf6 and has a very healthy structure.',
        ),
      },
      {
        heading: 'The Advance Variation',
        paragraphs: [
          'After 3.e5 Bf5 Black develops the bishop before playing ...e6. Then 4.Nf3 e6 5.Be2 c5 hits the base of the pawn chain. White has more space, but Black\'s pieces are active and the structure is sound.',
        ],
        diagram: board(
          '1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nf3 e6 5. Be2 c5',
          'The Advance Variation. The light-squared bishop is outside the chain, and ...c5 attacks d4.',
          [['c5', 'd4']],
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'Develop the c8 bishop first, then close the pawn chain with ...e6.',
          'Black has a good endgame structure, so trading queens is rarely a problem.',
          'Be ready for Black\'s typical break ...c5, and watch for ...Qb6 in the Advance Variation.',
        ],
      },
    ],
    practice: practise(
      '1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6 7. Nf3 Nd7 8. h5 Bh7 9. Bd3 Bxd3 10. Qxd3',
      'Step through the Classical Caro-Kann in Board Analysis',
    ),
    related: ['french-defense', 'scandinavian-defense'],
  },
  {
    slug: 'queens-gambit',
    title: "The Queen's Gambit: Classic Play With 1.d4",
    summary: 'Offer a pawn with 1.d4 d5 2.c4 to win control of the centre, and learn how Black accepts or declines.',
    group: '1.d4 and flank openings',
    kind: 'Opening',
    intro: [
      "The Queen's Gambit is the most famous opening that starts with 1.d4. It is not a true gambit: if Black takes the pawn, White can win it back, and in return gets a strong pawn centre and fast development.",
    ],
    sections: [
      {
        heading: 'The first moves',
        paragraphs: [
          'After 1.d4 d5 2.c4 White attacks the d5 pawn with a wing pawn. Black can accept it, decline it with ...e6 or ...c6, or counter in a different way.',
        ],
        diagram: board('1. d4 d5 2. c4', "The Queen's Gambit. The c4 pawn attacks d5.", [['c4', 'd5']]),
      },
      {
        heading: "Queen's Gambit Declined",
        paragraphs: [
          'The classical reply is 2...e6. After 3.Nc3 Nf6 4.Bg5 Be7 5.e3 O-O 6.Nf3 Nbd7, Black has a solid pawn chain and White has more space. The weak point is the c8 bishop, which needs a plan, and Black usually frees the position with ...c5 or ...dxc4 and ...b6.',
        ],
        diagram: board(
          '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 Nbd7',
          "The Queen's Gambit Declined. Black has a sturdy position and waits for the chance to free it.",
        ),
      },
      {
        heading: "Queen's Gambit Accepted",
        paragraphs: [
          "If Black takes the pawn, 2...dxc4, White should not try to hold it by force. After 3.Nf3 Nf6 4.e3 e6 5.Bxc4 c5 6.O-O a6 White has won the pawn back and has a lead in development, while Black has a free game and challenges the centre with ...c5.",
        ],
        diagram: board(
          '1. d4 d5 2. c4 dxc4 3. Nf3 Nf6 4. e3 e6 5. Bxc4 c5 6. O-O a6',
          "The Queen's Gambit Accepted. White's bishop is active, Black has counterplay with ...c5.",
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'If Black takes on c4, White regains the pawn with a quick e3 and Bxc4. Do not rush to defend it.',
          'The Slav, 2...c6, is another solid answer. It keeps the c8 bishop free, like the Caro-Kann does against 1.e4.',
          'White\'s plan is a central break with e4 once the pieces are developed.',
        ],
      },
    ],
    practice: practise(
      '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 Nbd7',
      "Step through the Queen's Gambit Declined in Board Analysis",
    ),
    related: ['london-system', 'nimzo-indian-defense'],
  },
  {
    slug: 'scotch-game',
    title: 'The Scotch Game: Open the Centre at Once',
    summary: 'Play 3.d4 to open the centre immediately and get an easy, active game with quick development.',
    group: 'Open games: 1.e4 e5',
    kind: 'Opening',
    intro: [
      'In the Scotch Game White does not prepare d4 slowly, as in the Italian Game. After 1.e4 e5 2.Nf3 Nc6 3.d4 the centre is opened at once, and after 3...exd4 4.Nxd4 both sides can develop their pieces quickly.',
    ],
    sections: [
      {
        heading: 'The first moves',
        paragraphs: [
          'The pawn on d4 attacks e5. Black usually takes it, and White recaptures with the knight, which now stands in the centre. The position is open, so tactics come early.',
        ],
        diagram: board('1. e4 e5 2. Nf3 Nc6 3. d4', 'The Scotch Game. The d4 pawn attacks e5.', [['d4', 'e5']]),
      },
      {
        heading: 'Classical Variation: 4...Bc5',
        paragraphs: [
          'Black attacks the knight on d4 with the bishop. White defends it with 5.Be3, and after 5...Qf6 6.c3 Nge7 7.Bc4 Ne5 both sides have developed actively.',
        ],
        diagram: board(
          '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Qf6 6. c3 Nge7 7. Bc4 Ne5',
          'The Classical Scotch. White has more space, Black has active pieces.',
        ),
      },
      {
        heading: 'Mieses Variation: 4...Nf6',
        paragraphs: [
          'After 4...Nf6 5.Nxc6 bxc6 6.e5 Qe7 7.Qe2 Nd5 8.c4 Ba6 White gains space with the pawn on e5. Black has doubled c-pawns, but also active pieces and an open b-file.',
        ],
        diagram: board(
          '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nf6 5. Nxc6 bxc6 6. e5 Qe7 7. Qe2 Nd5 8. c4 Ba6',
          'The Mieses Variation. White has the space, and the bishop on a6 hits the pawn on c4.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'White gets an open centre and a lead in development, so look for tactics.',
          'Black\'s usual freeing move is ...d5, so be ready for it.',
          'Do not bring the queen out early: in the Scotch the pieces come first.',
        ],
      },
    ],
    practice: practise(
      '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Qf6 6. c3 Nge7 7. Bc4 Ne5',
      'Step through the Classical Scotch in Board Analysis',
    ),
    related: ['italian-game', 'ruy-lopez'],
  },
  {
    slug: 'scandinavian-defense',
    title: 'The Scandinavian Defence: Hit e4 at Once',
    summary: 'Reply 1...d5 to challenge e4 immediately, and learn where to put the queen after 2.exd5 Qxd5.',
    group: 'Answers to 1.e4',
    kind: 'Defence',
    intro: [
      'The Scandinavian is the most direct answer to 1.e4: Black attacks the pawn on the very first move. White usually takes on d5, Black recaptures and the game begins with a black piece in the centre. There is little theory to learn.',
    ],
    sections: [
      {
        heading: 'The first moves',
        paragraphs: [
          'After 1.e4 d5 2.exd5 Black can recapture with the queen or with the knight. The queen recapture is the main line, the knight recapture is the more modern one.',
        ],
        diagram: board('1. e4 d5 2. exd5', 'The Scandinavian Defence. Black recaptures with the queen or the knight.'),
      },
      {
        heading: 'The queen recapture: 2...Qxd5',
        paragraphs: [
          'White attacks the queen with 3.Nc3, and Black usually retreats to a5. After 4.d4 Nf6 5.Nf3 c6 6.Bc4 Bf5, Black has a solid structure and a bishop outside the pawn chain.',
        ],
        diagram: board(
          '1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5 4. d4 Nf6 5. Nf3 c6 6. Bc4 Bf5',
          'The main line. The queen on a5 is safe, and the bishop on f5 is developed before ...e6.',
        ),
      },
      {
        heading: 'The knight recapture: 2...Nf6',
        paragraphs: [
          'Black can avoid the early queen move: 2...Nf6 3.d4 Nxd5 4.Nf3 g6 5.Bc4 Nb6 6.Bb3 Bg7. Black has a comfortable position with a fianchettoed bishop, and White has more space.',
        ],
        diagram: board(
          '1. e4 d5 2. exd5 Nf6 3. d4 Nxd5 4. Nf3 g6 5. Bc4 Nb6 6. Bb3 Bg7',
          'The modern line. White has space, and Black has a solid, flexible set-up.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'The early queen loses a tempo to Nc3, but Black has no weaknesses, so it is hard for White to punish it.',
          'Develop the c8 bishop before playing ...e6.',
          'Castle early and keep the queen out of the knight jumps in the centre.',
        ],
      },
    ],
    practice: practise(
      '1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5 4. d4 Nf6 5. Nf3 c6 6. Bc4 Bf5',
      'Step through the Scandinavian in Board Analysis',
    ),
    related: ['caro-kann-defense', 'french-defense'],
  },
  {
    slug: 'london-system',
    title: 'The London System: A Simple Set-Up With 1.d4',
    summary: 'Develop with Bf4, e3 and Nf3 against almost anything, and play a solid, flexible position with little theory.',
    group: '1.d4 and flank openings',
    kind: 'Opening',
    intro: [
      'In the London System White plays the same set-up against nearly every reply: pawns on d4, e3 and c3, the dark-squared bishop outside the pawn chain on f4, and knights on f3 and d2. It is easy to remember and solid, so it is popular at every level.',
    ],
    sections: [
      {
        heading: 'The key move: Bf4',
        paragraphs: [
          'The bishop comes out before the pawn on e3 closes its diagonal. From f4 it looks along the diagonal at b8 and takes part in the fight for e5.',
        ],
        diagram: board('1. d4 d5 2. Nf3 Nf6 3. Bf4', 'The bishop develops outside the pawn chain, before e3 closes the diagonal.', [['f4', 'b8']]),
      },
      {
        heading: 'The typical set-up',
        paragraphs: [
          'White plays e3, c3, Nbd2 and Bd3, then castles. If Black trades bishops on g3, White recaptures with the h-pawn and gets an open h-file.',
        ],
        diagram: board(
          '1. d4 d5 2. Nf3 Nf6 3. Bf4 e6 4. e3 Bd6 5. Bg3 O-O 6. Nbd2 c5 7. c3 Nc6 8. Bd3',
          'White has a solid pawn triangle on d4, e3 and c3, and all the pieces are ready.',
        ),
      },
      {
        heading: 'Move order: why 2.Bf4 comes first',
        paragraphs: [
          'Today most London players start with 1.d4 and 2.Bf4, before Nf3. The bishop is out at once, so Black has fewer ways to stop it, and White keeps the choice between Nf3 and Nd2. The older order with 2.Nf3 and 3.Bf4 leads to the same positions in most games, but it gives Black a move to set up ...Bg4 or a quick ...c5 first.',
          'The one move White must not play too early is e3 before Bf4. Then the pawn shuts the bishop in, and the opening turns into a passive Colle System instead of a London.',
        ],
        diagram: board('1. d4 d5 2. Bf4', 'The modern move order: the bishop comes out on move two.', [['c1', 'f4']]),
      },
      {
        heading: "Black's sharpest reply: ...c5 and ...Qb6",
        paragraphs: [
          'The most testing plan against the London is to hit d4 and b2 at once. Black plays ...c5, ...Nc6 and ...Qb6, and the queen attacks the b2 pawn, which the bishop on f4 no longer protects.',
          'White\'s usual answer is Qb3, offering a queen trade. If Black takes on b3, White recaptures with the a-pawn and gets a half-open a-file. Nb3 and Qc1 are other ways to cover b2. What White should not do is take on c5 too early and leave the d4 square and the b2 pawn without protection.',
        ],
        diagram: board(
          '1. d4 d5 2. Bf4 Nf6 3. e3 c5 4. c3 Nc6 5. Nd2 Qb6 6. Qb3',
          'White meets ...Qb6 with Qb3 and covers the b2 pawn.',
          [['b3', 'b6']],
        ),
      },
      {
        heading: 'The knight on e5 and the kingside attack',
        paragraphs: [
          'Once White has castled, a common plan is Ne5, supported by the pawn on d4 and the bishop on g3. The knight is hard to drive away, and White can follow up with f4, Rf3 and a rook lift to the kingside. If Black takes the knight, the pawn that recaptures on e5 gains space and closes the long diagonal for Black\'s bishop.',
          'The other plan is the break e4. It opens the centre for the bishops, and it works best when Black has already castled and the bishop on d3 points at h7.',
        ],
        diagram: board(
          '1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Nd2 c5 5. c3 Nc6 6. Ngf3 Bd6 7. Bg3 O-O 8. Bd3 b6 9. Ne5',
          'The knight lands on e5, backed by d4 and the bishop on g3.',
          [['f3', 'e5']],
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'White\'s plans: the central break e4, or a knight jump to e5.',
          'Black\'s main counter is ...c5 followed by ...Qb6, which attacks the pawn on b2 and the one on d4.',
          'Against ...c5, support d4 with c3, and keep the b2 pawn protected.',
        ],
      },
      {
        heading: 'How to play against the London',
        paragraphs: [
          'There is no refutation, but Black has good plans. The most direct one is the ...c5 and ...Qb6 attack described above. Another is to trade the dark-squared bishops with ...Bd6, because the bishop on f4 is the best piece in White\'s set-up. Players who like sharper positions often choose a King\'s Indian set-up with ...g6, ...d6 and ...e5, which hits the bishop with a pawn.',
          'The London is popular at every level, from club players to world champions: Magnus Carlsen has played it in many top games, and Gata Kamsky made it one of his main weapons. That makes it worth knowing for both colours.',
        ],
      },
    ],
    practice: practise(
      '1. d4 d5 2. Nf3 Nf6 3. Bf4 e6 4. e3 Bd6 5. Bg3 O-O 6. Nbd2 c5 7. c3 Nc6 8. Bd3',
      'Step through the London System in Board Analysis',
    ),
    related: ['queens-gambit', 'kings-indian-defense'],
  },
  {
    slug: 'kings-indian-defense',
    title: "The King's Indian Defence: Strike the Centre",
    summary: 'Let White build a big centre, then hit it with ...e5 and attack the king with a pawn storm.',
    group: '1.d4 and flank openings',
    kind: 'Defence',
    intro: [
      'In the King\'s Indian Black does not fight for the centre with pawns at first. The bishop goes to g7, Black castles and lets White take space with e4, d4 and c4. Then ...e5 strikes at the centre and the bishop wakes up. Both sides usually attack on opposite wings.',
    ],
    sections: [
      {
        heading: 'White takes the centre',
        paragraphs: [
          'After 1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 White has a broad pawn centre. Black\'s position looks passive, but the pawns are targets.',
        ],
        diagram: board('1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6', 'White has taken the centre. Black will castle and then challenge it.'),
      },
      {
        heading: 'The Classical Variation',
        paragraphs: [
          'After 5.Nf3 O-O 6.Be2 e5 7.O-O Nc6 8.d5 Ne7 the centre is closed. White attacks on the queenside with c5, and Black attacks on the kingside with ...f5 and a pawn storm. The side that attacks faster wins.',
        ],
        diagram: board(
          '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 7. O-O Nc6 8. d5 Ne7 9. Ne1 Nd7 10. Be3 f5',
          'The Mar del Plata set-up. White plays on the queenside, Black on the kingside.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'Black\'s plans: ...e5 or ...c5 against the centre, then ...f5 and a pawn storm against the king.',
          'White\'s plans: c5 to open the queenside, or a break in the centre.',
          'The bishop on g7 is Black\'s best piece, so try not to trade it for nothing.',
        ],
      },
    ],
    practice: practise(
      '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 7. O-O Nc6 8. d5 Ne7 9. Ne1 Nd7 10. Be3 f5',
      "Step through the King's Indian in Board Analysis",
    ),
    related: ['nimzo-indian-defense', 'queens-gambit'],
  },
  {
    slug: 'nimzo-indian-defense',
    title: 'The Nimzo-Indian Defence: Pin and Control e4',
    summary: 'After 1.d4 Nf6 2.c4 e6 3.Nc3 Bb4, Black pins the knight, controls e4 and may damage the white pawns.',
    group: '1.d4 and flank openings',
    kind: 'Defence',
    intro: [
      'The Nimzo-Indian is one of the most respected answers to 1.d4. Black does not occupy the centre with pawns. The bishop pins the knight on c3, the pieces control e4, and Black is ready to give up the bishop for the knight to double White\'s pawns.',
    ],
    sections: [
      {
        heading: 'The pin',
        paragraphs: [
          'The pinned knight on c3 cannot help to control e4, so White cannot easily build a pawn centre with e4. In return White gets the bishop pair if Black takes on c3.',
        ],
        diagram: board('1. d4 Nf6 2. c4 e6 3. Nc3 Bb4', 'The Nimzo-Indian. The knight on c3 is pinned, and Black eyes e4.', [['b4', 'c3'], ['f6', 'e4']]),
      },
      {
        heading: 'The solid line: 4.e3',
        paragraphs: [
          'White develops simply. After 4...O-O 5.Bd3 d5 6.Nf3 c5 7.O-O Nc6 the centre is under tension, both sides have developed naturally and the game is balanced.',
        ],
        diagram: board(
          '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 O-O 5. Bd3 d5 6. Nf3 c5 7. O-O Nc6',
          'A typical position of the Rubinstein Variation. Black fights for the centre with ...d5 and ...c5.',
        ),
      },
      {
        heading: 'The Classical line: 4.Qc2',
        paragraphs: [
          'The queen guards c3, so White can recapture with the queen and keeps the pawn structure healthy. After 4...O-O 5.a3 Bxc3+ 6.Qxc3 b6 7.Bg5 Bb7 White has the bishop pair, and Black controls e4.',
        ],
        diagram: board(
          '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. Qc2 O-O 5. a3 Bxc3+ 6. Qxc3 b6 7. Bg5 Bb7',
          'The Classical Nimzo-Indian. White has the bishop pair, Black has the control of e4.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'Black\'s idea: trade the bishop for the knight when it damages the pawn structure.',
          'White\'s counters: the bishop pair, the centre, and a quick Qc2 or a3 to avoid the doubled pawns.',
          'Castle early: both sides do it in nearly every line.',
        ],
      },
    ],
    practice: practise(
      '1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. e3 O-O 5. Bd3 d5 6. Nf3 c5 7. O-O Nc6',
      'Step through the Nimzo-Indian in Board Analysis',
    ),
    related: ['kings-indian-defense', 'queens-gambit'],
  },
  {
    slug: 'english-opening',
    title: 'The English Opening: Fight From the Flank',
    summary: 'Start with 1.c4 to fight for d5 from the side and choose between a reversed Sicilian and a symmetrical game.',
    group: '1.d4 and flank openings',
    kind: 'Opening',
    intro: [
      '1.c4 is a flexible first move. White fights for the centre with a flank pawn, aims at d5, and keeps the choice of the next moves open. Many lines are a Sicilian Defence with the colours reversed, and White has an extra move.',
    ],
    sections: [
      {
        heading: 'The reversed Sicilian: 1...e5',
        paragraphs: [
          'After 1.c4 e5 White plays Nc3, Nf3 and g3, then puts the bishop on g2 and castles. If Black takes space with ...d5, White captures and develops.',
        ],
        diagram: board(
          '1. c4 e5 2. Nc3 Nf6 3. Nf3 Nc6 4. g3 d5 5. cxd5 Nxd5 6. Bg2 Nb6 7. O-O Be7',
          'The reversed Sicilian. The bishop on g2 looks along the long diagonal.',
        ),
      },
      {
        heading: 'The symmetrical game: 1...c5',
        paragraphs: [
          'Black can copy White\'s moves. After 1.c4 c5 2.Nc3 Nc6 3.g3 g6 4.Bg2 Bg7 5.Nf3 e6 6.O-O Nge7 the game is slow and manoeuvring, with plans on both wings.',
        ],
        diagram: board(
          '1. c4 c5 2. Nc3 Nc6 3. g3 g6 4. Bg2 Bg7 5. Nf3 e6 6. O-O Nge7',
          'The Symmetrical English. Both sides have the same set-up, and the fight is for the d-file and the centre.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'The bishop on g2 is White\'s key piece. It presses on d5 and on the long diagonal.',
          'White can later play d4 and move into a queen\'s-pawn opening, so it is flexible.',
          'Be patient: the English rewards a slow build-up and a good knowledge of typical plans.',
        ],
      },
    ],
    practice: practise(
      '1. c4 e5 2. Nc3 Nf6 3. Nf3 Nc6 4. g3 d5 5. cxd5 Nxd5 6. Bg2 Nb6 7. O-O Be7',
      'Step through the English Opening in Board Analysis',
    ),
    related: ['sicilian-defense', 'queens-gambit'],
  },
  {
    slug: 'vienna-game',
    title: 'The Vienna Game: Knight First, Then f4',
    summary: 'Play 2.Nc3 instead of 2.Nf3, keep the f-pawn free and attack with f4, or set up quietly with Bc4 or g3.',
    group: 'Open games: 1.e4 e5',
    kind: 'Opening',
    intro: [
      'In the Vienna Game White answers 1...e5 with 2.Nc3. The knight defends e4 and leaves the f-pawn free, so White can strike with f4 later, like a King\'s Gambit with better preparation.',
    ],
    sections: [
      {
        heading: 'Vienna Gambit',
        paragraphs: [
          'After 2...Nf6 3.f4 Black hits back in the centre with 3...d5. White pushes on with 4.fxe5 Nxe4 5.Nf3 and gets space on the kingside, while Black\'s knight on e4 is strong but can be challenged.',
        ],
        diagram: board(
          '1. e4 e5 2. Nc3 Nf6 3. f4 d5 4. fxe5 Nxe4 5. Nf3 Be7 6. d4 O-O 7. Bd3',
          'The Vienna Gambit. White has a pawn on e5 and plays for a kingside attack.',
        ),
      },
      {
        heading: 'Quiet line',
        paragraphs: [
          'With 3.Bc4 White aims at f7 first. After 3...Bc5 4.d3 d6 5.f4 Nc6 6.Nf3 the f-pawn break comes later, once White is fully developed.',
        ],
        diagram: board(
          '1. e4 e5 2. Nc3 Nf6 3. Bc4 Bc5 4. d3 d6 5. f4 Nc6 6. Nf3',
          'The quiet line. White prepares f4 and keeps the bishop on the a2-g8 diagonal.',
        ),
      },
      {
        heading: 'Fianchetto line',
        paragraphs: [
          'After 2...Nc6 White can put the bishop on g2 with 3.g3. The bishop supports the centre, and White castles quickly before playing d3 and f4.',
        ],
        diagram: board(
          '1. e4 e5 2. Nc3 Nc6 3. g3 Nf6 4. Bg2 Bc5 5. Nge2 d6 6. O-O',
          'The fianchetto line. The bishop on g2 watches the long diagonal.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'The knight on c3 protects e4, so f4 can come without losing the e-pawn.',
          'Black\'s best answer to f4 is often ...d5, hitting back in the centre.',
          'Watch the f7 square: the bishop on c4 and the f-file point at it.',
        ],
      },
    ],
    practice: practise(
      '1. e4 e5 2. Nc3 Nf6 3. f4 d5 4. fxe5 Nxe4 5. Nf3 Be7 6. d4 O-O 7. Bd3',
      'Step through the Vienna Gambit in Board Analysis',
    ),
    related: ['italian-game', 'kings-gambit'],
  },
  {
    slug: 'kings-gambit',
    title: 'The King\'s Gambit: A Pawn for the Attack',
    summary: 'White gives the f-pawn with 2.f4 to open the f-file and take the centre. Learn the accepted line, 2...Bc5 and the Falkbeer.',
    group: 'Open games: 1.e4 e5',
    kind: 'Opening',
    intro: [
      'The King\'s Gambit, 1.e4 e5 2.f4, is one of the oldest openings. White offers a pawn to pull Black\'s e-pawn away, take the centre with d4 and attack along the open f-file.',
    ],
    sections: [
      {
        heading: 'King\'s Gambit Accepted',
        paragraphs: [
          'After 2...exf4 3.Nf3 g5 Black tries to keep the extra pawn. White breaks the pawn chain with 4.h4 g4 5.Ne5, and after 5...Nf6 6.Bc4 d5 7.exd5 Bd6 8.d4 the game is sharp for both sides.',
        ],
        diagram: board(
          '1. e4 e5 2. f4 exf4 3. Nf3 g5 4. h4 g4 5. Ne5 Nf6 6. Bc4 d5 7. exd5 Bd6 8. d4',
          'The Kieseritzky line. The knight on e5 is strong, but White\'s king is open too.',
        ),
      },
      {
        heading: 'King\'s Gambit Declined',
        paragraphs: [
          'With 2...Bc5 Black does not take the pawn and stops White from castling short. White plays 3.Nf3 d6 4.c3 and prepares d4 to drive the bishop away.',
        ],
        diagram: board(
          '1. e4 e5 2. f4 Bc5 3. Nf3 d6 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Bd2 Bxd2+ 8. Nbxd2',
          'The King\'s Gambit Declined after the exchanges. White has a pawn on d4.',
        ),
      },
      {
        heading: 'Falkbeer Countergambit',
        paragraphs: [
          'With 2...d5 Black strikes back at once. After 3.exd5 e4 4.d3 Nf6 5.dxe4 Nxe4 6.Nf3 Bc5 7.Qe2 White pins the knight and attacks it.',
        ],
        diagram: board(
          '1. e4 e5 2. f4 d5 3. exd5 e4 4. d3 Nf6 5. dxe4 Nxe4 6. Nf3 Bc5 7. Qe2',
          'The Falkbeer Countergambit. The queen on e2 pins the knight on e4 to the king.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'White\'s aims are the centre with d4 and the open f-file for an attack on f7.',
          'Castle quickly: after f4 White\'s own king is also exposed.',
          'Against the gambit, ...d5 is often the best way for Black to hit back.',
        ],
      },
    ],
    practice: practise(
      '1. e4 e5 2. f4 exf4 3. Nf3 g5 4. h4 g4 5. Ne5 Nf6 6. Bc4 d5 7. exd5 Bd6 8. d4',
      'Step through the King\'s Gambit Accepted in Board Analysis',
    ),
    related: ['vienna-game', 'italian-game'],
  },
  {
    slug: 'evans-gambit',
    title: 'The Evans Gambit: A Pawn for a Fast Attack',
    summary: 'In the Italian Game White gives the b-pawn with 4.b4 to win time for c3 and d4. Learn the main lines for both sides.',
    group: 'Open games: 1.e4 e5',
    kind: 'Opening',
    intro: [
      'The Evans Gambit starts 1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4. White gives a pawn to drive the bishop away with tempo, build the centre with c3 and d4 and attack before Black has castled.',
    ],
    sections: [
      {
        heading: 'Evans Gambit Accepted',
        paragraphs: [
          'After 4...Bxb4 5.c3 Ba5 6.d4 exd4 7.O-O White has given a pawn, but has a lead in development and open lines against Black\'s king.',
        ],
        diagram: board(
          '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 exd4 7. O-O',
          'The Evans Gambit Accepted. White is a pawn down but much faster.',
        ),
      },
      {
        heading: 'Evans Gambit Declined',
        paragraphs: [
          'With 4...Bb6 Black keeps the material level. White gains space on the queenside with 5.a4 a6 6.Nc3 Nf6 7.Nd5 and attacks the bishop on b6.',
        ],
        diagram: board(
          '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bb6 5. a4 a6 6. Nc3 Nf6 7. Nd5',
          'The Evans Gambit Declined. The knight on d5 eyes the bishop on b6.',
        ),
      },
      {
        heading: 'Solid defence',
        paragraphs: [
          'With 5...Be7 Black takes the pawn and keeps the bishop near the king. After 6.d4 Na5 7.Be2 exd4 8.Qxd4 White has a strong centre, but Black\'s position is solid.',
        ],
        diagram: board(
          '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Be7 6. d4 Na5 7. Be2 exd4 8. Qxd4',
          'The solid defence. Black has an extra pawn and a safe king.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'The gambit gives time for c3 and d4: use it to open the centre.',
          'Black should give back the pawn if that helps to finish development.',
          'The f7 square is the main target of the bishop on c4.',
        ],
      },
    ],
    practice: practise(
      '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 exd4 7. O-O',
      'Step through the Evans Gambit Accepted in Board Analysis',
    ),
    related: ['italian-game', 'scotch-game'],
  },
  {
    slug: 'petrov-defense',
    title: 'The Petrov Defence: Solid and Symmetrical',
    summary: 'Answer 2.Nf3 with 2...Nf6 and attack e4 back. A solid defence for Black that leads to balanced positions.',
    group: 'Open games: 1.e4 e5',
    kind: 'Defence',
    intro: [
      'In the Petrov Defence Black answers 1.e4 e5 2.Nf3 with 2...Nf6. Instead of defending e5, Black counterattacks e4. It is one of the most solid defences to 1.e4 and is played at the top level.',
    ],
    sections: [
      {
        heading: 'Main line',
        paragraphs: [
          'After 3.Nxe5 Black must not take on e4 at once. First 3...d6 drives the knight back, then 4.Nf3 Nxe4 5.d4 d5 6.Bd3 Nc6 7.O-O Be7 gives a solid, symmetrical position.',
        ],
        diagram: board(
          '1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6 4. Nf3 Nxe4 5. d4 d5 6. Bd3 Nc6 7. O-O Be7',
          'The main line. Black\'s knight on e4 is well placed and both kings are safe.',
        ),
      },
      {
        heading: 'Steinitz line',
        paragraphs: [
          'With 3.d4 White opens the centre. After 3...Nxe4 4.Bd3 d5 5.Nxe5 Nd7 6.Nxd7 Bxd7 7.O-O Bd6 Black develops quickly and the position is equal.',
        ],
        diagram: board(
          '1. e4 e5 2. Nf3 Nf6 3. d4 Nxe4 4. Bd3 d5 5. Nxe5 Nd7 6. Nxd7 Bxd7 7. O-O Bd6',
          'The Steinitz line. Both sides have developed and Black castles next.',
        ),
      },
      {
        heading: 'Three Knights line',
        paragraphs: [
          'With 3.Nc3 Black can play 3...Bb4. After 4.Nxe5 O-O 5.Be2 Re8 6.Nd3 Bxc3 7.dxc3 Nxe4 8.O-O Black has won the pawn back.',
        ],
        diagram: board(
          '1. e4 e5 2. Nf3 Nf6 3. Nc3 Bb4 4. Nxe5 O-O 5. Be2 Re8 6. Nd3 Bxc3 7. dxc3 Nxe4 8. O-O',
          'The Three Knights line. Black has won back the pawn on e4.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'After 3.Nxe5 play 3...d6 first: taking on e4 at once runs into 4.Qe2.',
          'The position is often symmetrical, so small details decide.',
          'Black aims for quick development and a safe king, not for an early attack.',
        ],
      },
    ],
    practice: practise(
      '1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6 4. Nf3 Nxe4 5. d4 d5 6. Bd3 Nc6 7. O-O Be7',
      'Step through the main line of the Petrov Defence in Board Analysis',
    ),
    related: ['italian-game', 'ruy-lopez'],
  },
  {
    slug: 'pirc-defense',
    title: 'The Pirc Defence: Let White Build, Then Strike',
    summary: 'Black lets White take the centre, puts the bishop on g7 and hits back later with ...c5, ...e5 or ...b5. Learn three main set-ups.',
    group: 'Answers to 1.e4',
    kind: 'Defence',
    intro: [
      'The Pirc Defence starts 1.e4 d6 2.d4 Nf6 3.Nc3 g6. Black does not fight for the centre at once. The bishop on g7 and moves like ...c5, ...e5 or ...b5 attack White\'s centre later.',
    ],
    sections: [
      {
        heading: 'Austrian Attack',
        paragraphs: [
          'With 4.f4 White takes as much space as possible. After 4...Bg7 5.Nf3 O-O 6.Bd3 Na6 Black prepares ...c5 to attack the centre.',
        ],
        diagram: board(
          '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. f4 Bg7 5. Nf3 O-O 6. Bd3 Na6',
          'The Austrian Attack. White has a big centre, and Black is ready to strike at it.',
        ),
      },
      {
        heading: 'Classical line',
        paragraphs: [
          'With 4.Nf3 and 5.Be2 White develops calmly and castles. After 4...Bg7 5.Be2 O-O 6.O-O c6 Black prepares ...b5 or ...e5.',
        ],
        diagram: board(
          '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Nf3 Bg7 5. Be2 O-O 6. O-O c6',
          'The Classical line. A calm position where both kings are safe.',
        ),
      },
      {
        heading: 'Kingside attack',
        paragraphs: [
          'With 4.Be3 and 5.Qd2 White plans Bh6 to trade the bishop on g7 and then attack the king. Black answers with 5...c6 6.f3 b5 and play on the queenside.',
        ],
        diagram: board(
          '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Be3 Bg7 5. Qd2 c6 6. f3 b5',
          'The attack with Be3 and Qd2. Black starts queenside play with ...b5.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'The bishop on g7 is Black\'s best piece: keep it.',
          'Black must hit the centre in time with ...c5, ...e5 or ...b5.',
          'If White\'s centre gets too strong, Black will be short of space.',
        ],
      },
    ],
    practice: practise(
      '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. f4 Bg7 5. Nf3 O-O 6. Bd3 Na6',
      'Step through the Austrian Attack in Board Analysis',
    ),
    related: ['sicilian-defense', 'kings-indian-defense'],
  },
  {
    slug: 'alekhine-defense',
    title: 'The Alekhine Defence: Provoke the Pawns',
    summary: '1...Nf6 invites White\'s pawns forward so that Black can attack them later. Learn the modern line, the Exchange and the Four Pawns Attack.',
    group: 'Answers to 1.e4',
    kind: 'Defence',
    intro: [
      'In the Alekhine Defence Black plays 1.e4 Nf6. The knight invites White to chase it with the pawns. White gets space, but the pawns in the centre can become targets.',
    ],
    sections: [
      {
        heading: 'Modern line',
        paragraphs: [
          'After 2.e5 Nd5 3.d4 d6 4.Nf3 Black pins the knight with 4...Bg4. After 5.Be2 e6 6.O-O Be7 Black\'s position is solid and the centre is under pressure.',
        ],
        diagram: board(
          '1. e4 Nf6 2. e5 Nd5 3. d4 d6 4. Nf3 Bg4 5. Be2 e6 6. O-O Be7',
          'The modern line. Black attacks the pawn centre with pieces.',
        ),
      },
      {
        heading: 'Exchange line',
        paragraphs: [
          'With 4.c4 Nb6 5.exd6 White trades on d6. After 5...cxd6 6.Nc3 g6 Black puts the bishop on g7 and attacks the pawn on d4.',
        ],
        diagram: board(
          '1. e4 Nf6 2. e5 Nd5 3. d4 d6 4. c4 Nb6 5. exd6 cxd6 6. Nc3 g6',
          'The Exchange line. White has more space, Black has a solid pawn structure.',
        ),
      },
      {
        heading: 'Four Pawns Attack',
        paragraphs: [
          'With 5.f4 White builds a huge centre. After 5...dxe5 6.fxe5 Nc6 7.Be3 Bf5 8.Nc3 e6 Black attacks the pawns, which need careful defence.',
        ],
        diagram: board(
          '1. e4 Nf6 2. e5 Nd5 3. d4 d6 4. c4 Nb6 5. f4 dxe5 6. fxe5 Nc6 7. Be3 Bf5 8. Nc3 e6',
          'The Four Pawns Attack. White\'s centre is big, but every pawn must be defended.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'Black wants White\'s pawns to advance and become targets.',
          'Attack the centre with ...d6, ...c5 and the pieces.',
          'Do not let the knight get trapped: keep squares like b6 and d5 free for it.',
        ],
      },
    ],
    practice: practise(
      '1. e4 Nf6 2. e5 Nd5 3. d4 d6 4. Nf3 Bg4 5. Be2 e6 6. O-O Be7',
      'Step through the modern line of the Alekhine Defence in Board Analysis',
    ),
    related: ['scandinavian-defense', 'pirc-defense'],
  },
  {
    slug: 'slav-defense',
    title: 'The Slav Defence: Defend d5 With the c-Pawn',
    summary: 'Answer the Queen\'s Gambit with 2...c6, keep the centre and develop the light-squared bishop. Learn the main line, the Exchange and the Semi-Slav.',
    group: '1.d4 and flank openings',
    kind: 'Defence',
    intro: [
      'In the Slav Defence Black meets 1.d4 d5 2.c4 with 2...c6. The pawn on c6 supports d5, and unlike in the Queen\'s Gambit Declined, the bishop on c8 can still come out to f5 or g4.',
    ],
    sections: [
      {
        heading: 'Main line',
        paragraphs: [
          'After 3.Nf3 Nf6 4.Nc3 dxc4 Black takes the pawn on c4. White plays 5.a4 to stop ...b5, and after 5...Bf5 6.e3 e6 7.Bxc4 Bb4 both sides have developed well.',
        ],
        diagram: board(
          '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 5. a4 Bf5 6. e3 e6 7. Bxc4 Bb4',
          'The main line. Black\'s bishop is outside the pawn chain on f5.',
        ),
      },
      {
        heading: 'Exchange line',
        paragraphs: [
          'With 3.cxd5 cxd5 the structure is symmetrical. After 4.Nc3 Nf6 5.Bf4 Nc6 6.e3 Bf5 Black copies White\'s set-up and the game is equal.',
        ],
        diagram: board(
          '1. d4 d5 2. c4 c6 3. cxd5 cxd5 4. Nc3 Nf6 5. Bf4 Nc6 6. e3 Bf5',
          'The Exchange line. A symmetrical position where active pieces count.',
        ),
      },
      {
        heading: 'Semi-Slav',
        paragraphs: [
          'With 4...e6 Black builds a solid wall. After 5.e3 Nbd7 6.Bd3 dxc4 7.Bxc4 b5 8.Bd3 Black gains space on the queenside with tempo.',
        ],
        diagram: board(
          '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 e6 5. e3 Nbd7 6. Bd3 dxc4 7. Bxc4 b5 8. Bd3',
          'The Semi-Slav. Black expands on the queenside with ...b5.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'The c6 pawn holds d5 and keeps the c8 bishop free.',
          'In the main line, take on c4 only when you can keep the pawn or give it back on good terms.',
          'Develop the bishop to f5 or g4 before playing ...e6.',
        ],
      },
    ],
    practice: practise(
      '1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 5. a4 Bf5 6. e3 e6 7. Bxc4 Bb4',
      'Step through the main line of the Slav Defence in Board Analysis',
    ),
    related: ['queens-gambit', 'nimzo-indian-defense'],
  },
  {
    slug: 'grunfeld-defense',
    title: 'The Grünfeld Defence: Attack the Centre',
    summary: 'Black lets White build a big pawn centre and then attacks it with pieces and ...c5. Learn the Exchange line and two quieter systems.',
    group: '1.d4 and flank openings',
    kind: 'Defence',
    intro: [
      'The Grünfeld starts 1.d4 Nf6 2.c4 g6 3.Nc3 d5. Black allows White to build a big centre with e4 and then attacks it with the bishop on g7, the knights and the ...c5 break.',
    ],
    sections: [
      {
        heading: 'Exchange line',
        paragraphs: [
          'After 4.cxd5 Nxd5 5.e4 Nxc3 6.bxc3 Bg7 7.Nf3 c5 White has a strong centre, but the bishop on g7 and the c5 pawn put it under heavy pressure.',
        ],
        diagram: board(
          '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. cxd5 Nxd5 5. e4 Nxc3 6. bxc3 Bg7 7. Nf3 c5',
          'The Exchange line. The bishop on g7 and the c5 pawn attack d4.',
        ),
      },
      {
        heading: 'Quiet line',
        paragraphs: [
          'With 4.Nf3 Bg7 5.Bf4 White develops first and keeps the tension. After 5...O-O 6.e3 c5 Black hits the centre in the same way.',
        ],
        diagram: board(
          '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. Nf3 Bg7 5. Bf4 O-O 6. e3 c5',
          'The quiet line with Bf4. Black strikes at once with ...c5.',
        ),
      },
      {
        heading: 'Russian System',
        paragraphs: [
          'With 5.Qb3 White attacks d5. After 5...dxc4 6.Qxc4 O-O 7.e4 a6 Black gives up the centre for now and prepares ...b5 to hit the queen.',
        ],
        diagram: board(
          '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. Nf3 Bg7 5. Qb3 dxc4 6. Qxc4 O-O 7. e4 a6',
          'The Russian System. Black prepares ...b5 to chase the queen.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'Let White have the centre, then attack it with pieces.',
          'The bishop on g7 is the key piece: it aims straight at d4 and the queenside.',
          'The ...c5 break is Black\'s main way to fight for the centre.',
        ],
      },
    ],
    practice: practise(
      '1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. cxd5 Nxd5 5. e4 Nxc3 6. bxc3 Bg7 7. Nf3 c5',
      'Step through the Exchange line of the Grünfeld in Board Analysis',
    ),
    related: ['kings-indian-defense', 'queens-gambit'],
  },
  {
    slug: 'queens-indian-defense',
    title: 'The Queen\'s Indian: Control e4 With the Bishop',
    summary: 'After 3.Nf3 Black plays 3...b6 and puts the bishop on a6 or b7 to fight for the light squares. A solid, flexible defence.',
    group: '1.d4 and flank openings',
    kind: 'Defence',
    intro: [
      'The Queen\'s Indian starts 1.d4 Nf6 2.c4 e6 3.Nf3 b6. When White avoids the Nimzo-Indian with 3.Nf3, Black puts the queen\'s bishop on the long diagonal to control e4.',
    ],
    sections: [
      {
        heading: 'Main line',
        paragraphs: [
          'After 4.g3 Black plays 4...Ba6 to attack the pawn on c4. White defends with 5.b3, and after 5...Bb4+ 6.Bd2 Be7 Black has disturbed White\'s development.',
        ],
        diagram: board(
          '1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. g3 Ba6 5. b3 Bb4+ 6. Bd2 Be7',
          'The main line with 4...Ba6. The bishop puts pressure on c4.',
        ),
      },
      {
        heading: 'Classical line',
        paragraphs: [
          'With 4...Bb7 5.Bg2 Be7 6.O-O O-O 7.Nc3 Ne4 the two bishops fight for the long diagonal and the e4 square.',
        ],
        diagram: board(
          '1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. g3 Bb7 5. Bg2 Be7 6. O-O O-O 7. Nc3 Ne4',
          'The Classical line. The knight on e4 is supported by the bishop on b7.',
        ),
      },
      {
        heading: 'Petrosian line',
        paragraphs: [
          'With 4.a3 White stops ...Bb4. After 4...Bb7 5.Nc3 d5 6.cxd5 Nxd5 7.Qc2 White prepares e4 to take the centre.',
        ],
        diagram: board(
          '1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. a3 Bb7 5. Nc3 d5 6. cxd5 Nxd5 7. Qc2',
          'The Petrosian line. White wants to play e4.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'The e4 square is the centre of the fight.',
          'The bishop on b7 or a6 decides where the pressure goes.',
          'If White plays e4 without problems, Black has lost the battle for the centre.',
        ],
      },
    ],
    practice: practise(
      '1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. g3 Ba6 5. b3 Bb4+ 6. Bd2 Be7',
      'Step through the main line of the Queen\'s Indian in Board Analysis',
    ),
    related: ['nimzo-indian-defense', 'queens-gambit'],
  },
  {
    slug: 'dutch-defense',
    title: 'The Dutch Defence: Fight for e4 With 1...f5',
    summary: 'Answer 1.d4 with 1...f5 for an unbalanced game. Learn the Leningrad, the Stonewall and the Classical Dutch.',
    group: '1.d4 and flank openings',
    kind: 'Defence',
    intro: [
      'In the Dutch Defence Black answers 1.d4 with 1...f5. The f-pawn controls e4 and gives Black chances to attack on the kingside, but it also weakens the king a little.',
    ],
    sections: [
      {
        heading: 'Leningrad',
        paragraphs: [
          'With ...g6 and ...Bg7 Black combines the Dutch with a King\'s Indian set-up. After 2.g3 Nf6 3.Bg2 g6 4.Nf3 Bg7 5.O-O O-O 6.c4 d6 Black prepares ...e5.',
        ],
        diagram: board(
          '1. d4 f5 2. g3 Nf6 3. Bg2 g6 4. Nf3 Bg7 5. O-O O-O 6. c4 d6',
          'The Leningrad Dutch. Black plans ...e5 with the bishop on g7.',
        ),
      },
      {
        heading: 'Stonewall',
        paragraphs: [
          'With ...e6, ...d5 and ...c6 Black builds a wall of pawns on light squares. After 2.c4 Nf6 3.g3 e6 4.Bg2 d5 5.Nf3 c6 6.O-O Bd6 the e4 square is firmly under control.',
        ],
        diagram: board(
          '1. d4 f5 2. c4 Nf6 3. g3 e6 4. Bg2 d5 5. Nf3 c6 6. O-O Bd6',
          'The Stonewall. The pawns on c6, d5, e6 and f5 hold e4.',
        ),
      },
      {
        heading: 'Classical line',
        paragraphs: [
          'With 4...Be7 and ...d6 Black keeps a flexible centre. After 5.Nf3 O-O 6.O-O d6 7.Nc3 Qe8 the queen goes to h5 or g6 for a kingside attack.',
        ],
        diagram: board(
          '1. d4 f5 2. c4 Nf6 3. g3 e6 4. Bg2 Be7 5. Nf3 O-O 6. O-O d6 7. Nc3 Qe8',
          'The Classical Dutch. The queen heads for the kingside.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'The f5 pawn controls e4: that square is the heart of the Dutch.',
          'Watch the e8-h5 diagonal: Black\'s king can be weak after ...f5.',
          'Black\'s play is often on the kingside, with ...e5 or a queen attack.',
        ],
      },
    ],
    practice: practise(
      '1. d4 f5 2. g3 Nf6 3. Bg2 g6 4. Nf3 Bg7 5. O-O O-O 6. c4 d6',
      'Step through the Leningrad Dutch in Board Analysis',
    ),
    related: ['kings-indian-defense', 'london-system'],
  },
  {
    slug: 'catalan-opening',
    title: 'The Catalan: Queen\'s Gambit With a Fianchetto',
    summary: 'White combines d4 and c4 with g3 and Bg2. The bishop on g2 puts lasting pressure on the queenside. Learn the closed and open lines.',
    group: '1.d4 and flank openings',
    kind: 'Opening',
    intro: [
      'The Catalan starts 1.d4 Nf6 2.c4 e6 3.g3. White plays a Queen\'s Gambit with the bishop on g2, where it aims at the queenside along the long diagonal.',
    ],
    sections: [
      {
        heading: 'Closed Catalan',
        paragraphs: [
          'After 3...d5 4.Bg2 Be7 5.Nf3 O-O 6.O-O dxc4 7.Qc2 White wins the pawn back. After 7...a6 8.Qxc4 b5 9.Qc2 Bb7 Black has gained space, but the bishop on g2 still presses on the queenside.',
        ],
        diagram: board(
          '1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 Be7 5. Nf3 O-O 6. O-O dxc4 7. Qc2 a6 8. Qxc4 b5 9. Qc2 Bb7',
          'The closed Catalan. The two bishops face each other on the long diagonal.',
        ),
      },
      {
        heading: 'Open Catalan',
        paragraphs: [
          'With 4...dxc4 Black takes the pawn at once. After 5.Nf3 c5 6.O-O Nc6 7.Qa4 White pins the knight and wins the pawn back.',
        ],
        diagram: board(
          '1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 dxc4 5. Nf3 c5 6. O-O Nc6 7. Qa4',
          'The open Catalan. The queen on a4 attacks c4 and pins the knight.',
        ),
      },
      {
        heading: 'Early check',
        paragraphs: [
          'With 3...Bb4+ Black checks first and then retreats. After 4.Bd2 Be7 5.Bg2 d5 6.Nf3 O-O 7.O-O White has a normal Catalan.',
        ],
        diagram: board(
          '1. d4 Nf6 2. c4 e6 3. g3 Bb4+ 4. Bd2 Be7 5. Bg2 d5 6. Nf3 O-O 7. O-O',
          'The early check line. Both sides have castled and the fight is about c4.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'The bishop on g2 is White\'s best piece: keep the long diagonal open.',
          'If Black takes on c4, White can usually win the pawn back with Qc2 or Qa4.',
          'The pressure on the queenside often lasts into the endgame.',
        ],
      },
    ],
    practice: practise(
      '1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 Be7 5. Nf3 O-O 6. O-O dxc4 7. Qc2 a6 8. Qxc4 b5 9. Qc2 Bb7',
      'Step through the closed Catalan in Board Analysis',
    ),
    related: ['queens-gambit', 'english-opening'],
  },
  {
    slug: 'reti-opening',
    title: 'The Réti Opening: Hit the Centre From the Side',
    summary: 'Start with 1.Nf3 and attack Black\'s centre with c4 and a fianchetto. Learn the quiet line, the advance with ...d4 and the King\'s Indian Attack.',
    group: '1.d4 and flank openings',
    kind: 'Opening',
    intro: [
      'The Réti starts 1.Nf3 d5 2.c4. White does not occupy the centre with pawns at once. The knight, the c-pawn and the bishop on g2 attack it from the side.',
    ],
    sections: [
      {
        heading: 'Quiet line',
        paragraphs: [
          'After 2...e6 3.g3 Nf6 4.Bg2 Be7 5.O-O O-O 6.b3 c5 7.Bb2 Nc6 both of White\'s bishops are on the long diagonals and aim at the centre.',
        ],
        diagram: board(
          '1. Nf3 d5 2. c4 e6 3. g3 Nf6 4. Bg2 Be7 5. O-O O-O 6. b3 c5 7. Bb2 Nc6',
          'The quiet line. White\'s bishops on b2 and g2 control the long diagonals.',
        ),
      },
      {
        heading: 'Advance line',
        paragraphs: [
          'With 2...d4 Black takes space. After 3.e3 Nc6 4.exd4 Nxd4 5.Nxd4 Qxd4 6.Nc3 White develops and gains time against the queen.',
        ],
        diagram: board(
          '1. Nf3 d5 2. c4 d4 3. e3 Nc6 4. exd4 Nxd4 5. Nxd4 Qxd4 6. Nc3',
          'The advance line. White gains time by attacking the queen.',
        ),
      },
      {
        heading: 'King\'s Indian Attack',
        paragraphs: [
          'Without c4 White can set up with g3, Bg2, O-O, d3 and e4. After 2.g3 Nf6 3.Bg2 c6 4.O-O Bg4 5.d3 Nbd7 6.Nbd2 e5 7.e4 the same plan works against many defences.',
        ],
        diagram: board(
          '1. Nf3 d5 2. g3 Nf6 3. Bg2 c6 4. O-O Bg4 5. d3 Nbd7 6. Nbd2 e5 7. e4',
          'The King\'s Indian Attack. White uses the same set-up against almost anything.',
        ),
      },
      {
        heading: 'Ideas to remember',
        bullets: [
          'Attack the centre with pieces and the c-pawn instead of occupying it.',
          'The bishop on g2 is the backbone of White\'s position.',
          'Be ready to switch into a Queen\'s Gambit or an English structure.',
        ],
      },
    ],
    practice: practise(
      '1. Nf3 d5 2. c4 e6 3. g3 Nf6 4. Bg2 Be7 5. O-O O-O 6. b3 c5 7. Bb2 Nc6',
      'Step through the quiet line of the Réti in Board Analysis',
    ),
    related: ['english-opening', 'catalan-opening'],
  },
];

export function openingBySlug(slug: string): Lesson | undefined {
  return OPENING_LESSONS.find((lesson) => lesson.slug === slug);
}

export function openingPath(slug: string): string {
  return `${OPENINGS_BASE}/${slug}`;
}

/** The lesson shown at an address such as "/openings/italian-game" (undefined for the index and unknown paths). */
export function openingForPath(pathname: string): Lesson | undefined {
  const clean = pathname.replace(/\/+$/, '');
  if (!clean.startsWith(`${OPENINGS_BASE}/`)) return undefined;
  return openingBySlug(clean.slice(OPENINGS_BASE.length + 1));
}

export const OPENINGS: TheoryCollection = {
  base: OPENINGS_BASE,
  name: 'Opening theory',
  allLabel: 'All opening lessons',
  lessons: OPENING_LESSONS,
  groups: ['Open games: 1.e4 e5', 'Answers to 1.e4', '1.d4 and flank openings'],
  bySlug: openingBySlug,
  forPath: openingForPath,
  pathFor: openingPath,
  index: {
    title: 'Chess Opening Theory and Lessons',
    heading: 'Chess opening theory',
    intro:
      'Short lessons on the openings and ideas every player should know. Each one has diagrams, the plan in plain words and a button that opens the line in Board Analysis, so you can step through the moves and check them with the engine.',
  },
  practiceText: 'Openings stick when you play them. Open the line in Board Analysis, step through the moves and ask the engine what it thinks.',
  woodpecker: false,
};
