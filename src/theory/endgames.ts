// The endgame theory lessons. The first six lessons were checked against the Lichess endgame tablebase; the
// positions of the later ones (rule of the square, queen against a pawn, the two bishop mates) were checked
// with chess.js and Stockfish. The eight from "triangulation" on were checked with the tablebase, the breakthrough (8 pieces)
// with Stockfish. Edit the text here; the pages, the index and the "practise this" buttons are
// built from it. A lesson also needs an entry in server/seo.ts (a test checks that).

import type { Lesson, TheoryCollection } from './types.ts';

export type { Diagram, Lesson, Section } from './types.ts';

export const THEORY_BASE = '/endgames';

export const LESSONS: Lesson[] = [
  {
    slug: 'king-and-pawn-opposition',
    title: 'Opposition and Key Squares in Pawn Endings',
    summary: 'Why one tempo decides pawn endgames: the opposition, key squares and the same position won or drawn.',
    group: 'Pawn endings',
    kind: 'Technique',
    intro: [
      'Almost every pawn ending comes down to one question: can the pawn reach the eighth rank? The kings decide it, and their main tool is the opposition.',
    ],
    sections: [
      {
        heading: 'What is the opposition?',
        paragraphs: [
          'Two kings are in opposition when they stand on the same file (or rank) with exactly one empty square between them. The player who has to move must step aside and give up ground, so the side that does not have the move has the opposition.',
          'In these endings the right to move is often a disadvantage. That is why the same position can be a win with one side to move and a draw with the other.',
        ],
      },
      {
        heading: 'Key squares',
        paragraphs: [
          'A key square is a square that wins the game for the attacker as soon as the king stands on it, whatever the defender does. For a pawn on its second, third or fourth rank, the key squares are the three squares two ranks in front of it. With a white pawn on d4 they are c6, d6 and e6.',
          'So the attacker tries to reach a key square, and the defender tries to stop him. The rook pawn (the a- and h-file) is the exception: the defender can often hold a draw by reaching the corner.',
        ],
      },
      {
        heading: 'Black to move: White wins',
        paragraphs: [
          'White has the opposition, because it is Black who must move. Whatever he plays, White steps onto a key square: after 1...Ke7 comes 2.Kc6, after 1...Kc7 comes 2.Ke6. From there the pawn walks to the eighth rank.',
        ],
        diagram: {
          fen: '8/3k4/8/3K4/3P4/8/8/8 b - - 0 1',
          caption: 'Black to move. Every black move allows White to reach c6, d6 or e6, and White wins.',
        },
      },
      {
        heading: 'White to move: a draw',
        paragraphs: [
          'Now it is White who has to give way, and the result changes. After 1.Kc5 Black replies 1...Kc7, taking the opposition again, and the white king can never get past. The pawn alone cannot make progress, so the game is drawn.',
        ],
        diagram: {
          fen: '8/3k4/8/3K4/3P4/8/8/8 w - - 0 1',
          caption: 'The same position with White to move is only a draw.',
        },
      },
      {
        heading: 'Common mistakes',
        bullets: [
          'Pushing the pawn too early. The pawn can only block your own king; bring the king up first.',
          'Counting moves instead of looking at who is to move. Ask "who has the opposition?" before every king move.',
          'Forgetting stalemate when the pawn reaches the seventh rank with the king in front of it.',
        ],
      },
    ],
    practice: { fen: '8/3k4/8/3K4/3P4/8/8/8 b - - 0 1', label: 'Check the opposition position in Board Analysis' },
    trainer: 'direct-opposition',
    related: ['wrong-colored-bishop', 'lucena-position'],
  },
  {
    slug: 'king-and-rook-vs-king',
    title: 'King and Rook vs King: The Box Method',
    summary: 'Checkmate with a rook in at most 16 moves: cut the king off, shrink the box and mate on the edge.',
    group: 'Basic checkmates',
    kind: 'Technique',
    intro: [
      'A king and rook can always checkmate a lone king, as long as you do not stalemate it and do not leave the rook where it can be captured. The standard method has four steps and needs at most 16 moves, even against the best defence.',
    ],
    sections: [
      {
        heading: 'The method, step by step',
        bullets: [
          'Cut the king off. Place the rook on a rank or file far from the enemy king, so it cannot cross that line. The king is now confined to a part of the board.',
          'Bring your own king up, close to the enemy king.',
          'When the kings stand in opposition, with one square between them, check with the rook from a distance. The black king must step back towards the edge.',
          'Repeat, so the box gets smaller each time, until the black king is on the edge of the board and the rook gives mate.',
        ],
      },
      {
        heading: 'Step one: cut the king off',
        paragraphs: [
          'With the black king in the middle of the board, 1.Ra4 stops it from crossing the fourth rank. It can no longer go down, and it will be driven to the top edge. Keep the rook far enough away that the king can never attack it.',
        ],
        diagram: {
          fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1',
          caption: 'White to move. 1.Ra4 confines the black king to the top half of the board.',
          arrows: [['a1', 'a4']],
        },
      },
      {
        heading: 'The last move: mate on the edge',
        paragraphs: [
          'At the end the black king stands on the edge, the white king covers the squares in front of it, and the rook gives check along the edge. Here the king on g6 takes away g7 and h7, so the rook mates on the back rank. The same pattern works on every edge of the board.',
        ],
        diagram: {
          fen: '7k/8/6K1/8/8/8/8/R7 w - - 0 1',
          caption: 'White to move. 1.Ra8 is checkmate.',
          arrows: [['a1', 'a8']],
        },
      },
      {
        heading: 'Watch out for',
        bullets: [
          'Never put the rook next to the enemy king unless your own king protects it. Check from far away.',
          'Before every move, make sure the black king still has a legal move. If it has none and it is not in check, the game is a stalemate.',
          'Do not hurry. A quiet move that keeps the box small is better than a check that lets the king out.',
        ],
      },
    ],
    practice: { fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', label: 'Check the rook mate in Board Analysis' },
    trainer: 'rook-mate',
    related: ['king-and-queen-vs-king', 'lucena-position'],
  },
  {
    slug: 'king-and-queen-vs-king',
    title: 'King and Queen vs King: Mate Without Stalemate',
    summary: 'Mate in at most 10 moves with a queen, and the stalemate trap that costs half a point.',
    group: 'Basic checkmates',
    kind: 'Technique',
    intro: [
      'A queen and king win faster than a rook and king, in at most 10 moves. The danger is the opposite one: the queen is so strong that it is easy to take away every square and give a stalemate by accident.',
    ],
    sections: [
      {
        heading: 'The method',
        bullets: [
          'Use the queen to confine the king. Place it a knight\'s move away from the enemy king, not next to it, so it cannot be captured and the king has very little room.',
          'Make the box smaller with each queen move, always leaving the black king at least one legal move.',
          'Bring your own king up. The queen alone cannot mate; she needs her king to protect her.',
          'Give mate on the edge, with the queen next to the king and protected by the white king.',
        ],
      },
      {
        heading: 'The last move',
        paragraphs: [
          'The black king is in the corner and the white king stands on g6. The queen goes to g7 with check. The king protects her, so she cannot be captured, and every flight square is covered.',
        ],
        diagram: {
          fen: '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1',
          caption: 'White to move. 1.Qg7 is checkmate.',
          arrows: [['f7', 'g7']],
        },
      },
      {
        heading: 'The stalemate trap',
        paragraphs: [
          'Now look at the same position with Black to move. The black king is not in check and has no legal move: g8, g7 and h7 are all covered. That is a stalemate, and the game is a draw.',
          'Before every queen move, count the legal replies of the black king. If the answer would be zero and there is no check, choose another move.',
        ],
        diagram: {
          fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1',
          caption: 'The same pieces with Black to move: stalemate, a draw.',
        },
      },
    ],
    practice: { fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', label: 'Check the queen mate in Board Analysis' },
    trainer: 'queen-mate',
    related: ['king-and-rook-vs-king', 'king-and-pawn-opposition'],
  },
  {
    slug: 'lucena-position',
    title: 'The Lucena Position: How to Win a Rook Endgame',
    summary: 'The key winning position in rook endgames, and the "bridge" that takes your king out of the checks.',
    group: 'Rook endings',
    kind: 'Win',
    intro: [
      'The Lucena position is the most important winning position in rook endgames. It is how one extra pawn becomes a win, and it is named after the Spanish writer Luis Ramírez de Lucena, who published it in 1497.',
    ],
    sections: [
      {
        heading: 'What it looks like',
        bullets: [
          'The pawn is on the seventh rank, and the attacker\'s king stands on the queening square in front of it.',
          'The defending king is cut off from the pawn by at least one file. Here the white rook on e1 keeps the black king on the f-file or beyond.',
          'Both sides have a rook, and the defender\'s rook is ready to give checks.',
          'It works with any pawn except a rook pawn (a or h), where the result is usually only a draw.',
        ],
      },
      {
        heading: 'The problem',
        paragraphs: [
          'White\'s king cannot leave d8 because Black\'s rook would check it again and again. White needs a shelter from those checks, and the rook will provide one. The idea is called building a bridge.',
        ],
        diagram: {
          fen: '3K4/3P1k2/8/8/8/8/r7/4R3 w - - 0 1',
          caption: 'White to move and win. First 1.Rf1+, to push the black king away.',
          arrows: [['e1', 'f1']],
        },
      },
      {
        heading: 'Building the bridge',
        paragraphs: [
          'After 1.Rf1+ Kg7 White plays 2.Rf4. The rook now stands on the fourth rank, ready to block a check from the side. If Black plays 1...Ke6 instead, 2.Ke8 also wins.',
        ],
        diagram: {
          fen: '3K4/3P2k1/8/8/5R2/8/r7/8 b - - 3 2',
          caption: 'The bridge: the rook on the fourth rank. Black to move cannot stop the plan.',
          arrows: [['f1', 'f4']],
        },
      },
      {
        heading: 'Walking out and blocking',
        paragraphs: [
          'Black checks from behind and from the side, and the white king steps away from each check: 2...Ra1 3.Kc7 Rc1+ 4.Kb6 Rb1+ 5.Kc6 Rc1+ 6.Kb5 Rb1+. Now the rook comes across with 7.Rb4, and the king is protected.',
          'If Black takes the rook with 7...Rxb4+, then 8.Kxb4 leaves White with a pawn on the seventh rank and Black\'s king too far away, so the pawn promotes.',
        ],
        diagram: {
          fen: '8/3P2k1/8/1K6/5R2/8/8/1r6 w - - 12 7',
          caption: 'After 6...Rb1+ White plays 7.Rb4, and the checks are over.',
          arrows: [['f4', 'b4']],
        },
      },
    ],
    practice: { fen: '3K4/3P1k2/8/8/8/8/r7/4R3 w - - 0 1', label: 'Check the Lucena position in Board Analysis' },
    trainer: 'lucena',
    related: ['philidor-position', 'king-and-rook-vs-king'],
  },
  {
    slug: 'philidor-position',
    title: 'The Philidor Position: Draw a Rook Endgame',
    summary: 'The standard defence with a rook against a pawn: keep the rook on the sixth rank, then check from behind.',
    group: 'Rook endings',
    kind: 'Draw',
    intro: [
      'The Philidor position is the Lucena\'s opposite: the standard way to hold a draw when you are a pawn down in a rook endgame. It is named after the 18th-century master François-André Danican Philidor.',
    ],
    sections: [
      {
        heading: 'The defender\'s setup',
        bullets: [
          'The defending king stays in front of the pawn, on the back rank.',
          'The defending rook stands on the sixth rank (counted from the attacker\'s side). It stops the attacking king from stepping up to that rank.',
          'The attacker cannot make progress with the king, and pushing the pawn changes nothing.',
        ],
        diagram: {
          fen: '4k3/8/r7/3KP3/8/8/7R/8 w - - 0 1',
          caption: 'White to move. The rook on a6 keeps the white king off the sixth rank, and the position is a draw.',
          arrows: [['a6', 'e6']],
        },
      },
      {
        heading: 'When the pawn advances',
        paragraphs: [
          'The moment the pawn moves to the sixth rank, the rook has done its job on that rank, so it drops to the back rank and checks from behind. The white king has no shelter from these checks, because the pawn and the black king are in the way of his own rook.',
        ],
        diagram: {
          fen: '4k3/8/4P3/3K4/8/8/7R/r7 w - - 0 2',
          caption: 'After 1.e6 Ra1 the rook checks from behind. White cannot make progress, and the game is a draw.',
          arrows: [['a6', 'a1']],
        },
      },
      {
        heading: 'Common mistakes',
        bullets: [
          'Moving the rook off the sixth rank too early. Then the white king walks up to the sixth rank and the position is lost.',
          'Forgetting to go behind the pawn once it reaches the sixth rank. The checks from behind are the whole defence.',
          'Letting the black king leave the pawn\'s file. The king must stay near the queening square.',
        ],
      },
    ],
    practice: { fen: '4k3/8/r7/3KP3/8/8/7R/8 w - - 0 1', label: 'Check the Philidor position in Board Analysis' },
    trainer: 'philidor',
    related: ['lucena-position', 'king-and-pawn-opposition'],
  },
  {
    slug: 'wrong-colored-bishop',
    title: 'Wrong-Colored Bishop: A Draw With an Extra Piece',
    summary: 'Bishop and rook pawn against a lone king: why the colour of the bishop decides between a win and a draw.',
    group: 'Drawing resources',
    kind: 'Draw',
    intro: [
      'A bishop and a rook pawn (an a- or h-pawn) should win against a lone king, but not always. If the bishop is the wrong colour, the defending king hides in the corner, and the game is a draw.',
    ],
    sections: [
      {
        heading: 'Why the colour matters',
        paragraphs: [
          'A rook pawn on the h-file always promotes on h8, and h8 is a dark square. A bishop that moves on dark squares can control h8 and drive the king out of the corner. A light-squared bishop never can, so it is the "wrong" bishop for this pawn. For an a-pawn it is the other way round, because a8 is a light square.',
        ],
      },
      {
        heading: 'The draw',
        paragraphs: [
          'Here White has a light-squared bishop on f1. Black\'s king goes to h8 or g8 and stays there. White cannot force it out of the corner, because the bishop cannot attack h8, and if the pawn reaches h7 White has to take care not to give a stalemate. The result is a draw.',
        ],
        diagram: {
          fen: '7k/8/5K1P/8/8/8/8/5B2 w - - 0 1',
          caption: 'White to move. With the wrong bishop (light-squared) the game is a draw.',
        },
      },
      {
        heading: 'The win with the right bishop',
        paragraphs: [
          'Give White a dark-squared bishop instead, and the same position is a win. The bishop controls h8, so the black king has no safe corner, and the pawn promotes.',
        ],
        diagram: {
          fen: '7k/8/5K1P/8/8/8/8/4B3 w - - 0 1',
          caption: 'The same position with the right bishop (dark-squared): White wins.',
        },
      },
      {
        heading: 'What to remember',
        bullets: [
          'It only works when the defending king can reach the corner (or a square next to it) in time. If it is far away, even the wrong bishop wins.',
          'Look at the bishop and the promotion square before you trade into this ending. One light square or one dark square decides the result.',
          'If you are the defender, head for the corner and never let the king be cut off from it.',
        ],
      },
    ],
    practice: { fen: '7k/8/5K1P/8/8/8/8/5B2 w - - 0 1', label: 'Check the wrong-colored bishop in Board Analysis' },
    trainer: 'wrong-bishop',
    related: ['king-and-pawn-opposition', 'philidor-position'],
  },
  {
    slug: 'rule-of-the-square',
    title: 'The Rule of the Square in Pawn Endings',
    summary: 'See at a glance whether a king can catch a passed pawn: draw the square and remember who is to move.',
    group: 'Pawn endings',
    kind: 'Technique',
    intro: [
      'A passed pawn racing to the eighth rank while the enemy king is far away decides many endgames. You do not have to count move by move: the rule of the square gives you the answer in one look.',
    ],
    sections: [
      {
        heading: 'Draw the square',
        paragraphs: [
          'Count how many moves the pawn needs to reach its queening square. That number is the length of the side of the square. Draw the square from the pawn towards the side where the defending king stands. A white pawn on a4 needs four moves to reach a8, so the square is a4, a8, e8 and e4.',
          'If the defending king can step into the square, he catches the pawn. If he cannot, the pawn queens.',
        ],
      },
      {
        heading: 'The king is inside the square: a draw',
        paragraphs: [
          'The black king on e6 is on the edge of the square. After 1.a5 Kd7 2.a6 Kc7 3.a7 Kb7 the king reaches the pawn in time: the pawn can only queen by being captured on the next move. The white king is too far away to help.',
        ],
        diagram: {
          fen: '8/8/4k3/8/P7/8/8/7K w - - 0 1',
          caption: 'White to move. The king on e6 is inside the square, so the pawn is caught. The game is a draw.',
          arrows: [['a4', 'a8'], ['e6', 'b7']],
        },
      },
      {
        heading: 'The king is outside the square: the pawn queens',
        paragraphs: [
          'Move the king one file away, to f6, and it is outside the square. Now 1.a5 cannot be stopped: the king never gets close enough and the pawn promotes.',
        ],
        diagram: {
          fen: '8/8/5k2/8/P7/8/8/7K w - - 0 1',
          caption: 'White to move. The king on f6 is one file too far from the pawn, and White wins.',
          arrows: [['a4', 'a8']],
        },
      },
      {
        heading: 'Who is to move?',
        paragraphs: [
          'The square is drawn for the side that is to move. When the defender is on move he gains one step. The same position with Black to move is a draw, because 1...Ke6 puts the king inside the square.',
        ],
        diagram: {
          fen: '8/8/5k2/8/P7/8/8/7K b - - 0 1',
          caption: 'Black to move. 1...Ke6 steps into the square, and the pawn is caught. A draw.',
          arrows: [['f6', 'e6']],
        },
      },
      {
        heading: 'Two things to remember',
        bullets: [
          'A pawn on its starting rank can move two squares, so count it as if it stood on the third rank.',
          'The rule ignores the attacker\'s king. If your own king is close enough to help the pawn, the square does not matter any more.',
          'Use it before you start a king walk or a pawn push: a few seconds of counting saves you from running into a lost race.',
        ],
      },
    ],
    practice: { fen: '8/8/5k2/8/P7/8/8/7K w - - 0 1', label: 'Check the pawn race in Board Analysis' },
    trainer: 'square',
    related: ['king-and-pawn-opposition', 'queen-vs-pawn-on-the-seventh'],
  },
  {
    slug: 'queen-vs-pawn-on-the-seventh',
    title: 'Queen vs Pawn on the Seventh Rank',
    summary: 'A queen usually beats a pawn, but a bishop pawn or a rook pawn on the seventh rank can draw by stalemate.',
    group: 'Queen endings',
    kind: 'Draw',
    intro: [
      'A queen against a pawn looks like an easy win, and it is, until the pawn reaches the seventh rank with its king beside it. Then the stalemate tricks begin. This is one of the most useful endgames to know, because the result depends on which pawn it is.',
    ],
    sections: [
      {
        heading: 'The stalemate trick',
        paragraphs: [
          'Here Black has a pawn on c2 and a king on a1. If White takes the pawn with 1.Qxc2, the black king has no move and is not in check: stalemate. Nothing else wins for White either, because the king and the pawn protect each other.',
        ],
        diagram: {
          fen: '8/8/7K/8/8/1Q6/2p5/k7 w - - 0 1',
          caption: 'White to move. 1.Qxc2 is stalemate, and the queen cannot make progress. A draw.',
          arrows: [['b3', 'c2']],
        },
      },
      {
        heading: 'Bishop pawn and rook pawn: a draw',
        paragraphs: [
          'With a pawn on the c-file or the f-file (the bishop pawns), or on the a-file or the h-file (the rook pawns), the defender always has these stalemate tricks. Each time the queen checks, the king steps into the corner and the queen has to be careful not to stalemate him. If the attacking king is far away, the game is drawn.',
        ],
        diagram: {
          fen: '8/8/7K/3Q4/8/8/2p5/1k6 w - - 0 1',
          caption: 'White to move. The bishop pawn on c2 is supported by its king, and the white king is too far away. The game is a draw.',
        },
      },
      {
        heading: 'Knight pawn and central pawns: the queen wins',
        paragraphs: [
          'With a pawn on the b-, d-, e- or g-file the stalemate tricks do not work, and the queen wins. The queen forces the king in front of the pawn with a few checks, which costs the defender time and blocks his own pawn. The white king then walks up and the queen delivers mate.',
          'In the diagram White plays 1.Qc4+ Kb2 2.Qd3 Kc1 3.Qc3+ Kd1, and the king now stands in front of its pawn. White brings the king closer and wins.',
        ],
        diagram: {
          fen: '8/8/7K/3Q4/8/8/2kp4/8 w - - 0 1',
          caption: 'White to move and win. The d-pawn gives the defender no stalemate trick.',
          arrows: [['d5', 'c4']],
        },
      },
      {
        heading: 'If the attacking king is close',
        bullets: [
          'When the white king is near the pawn, the queen wins even against a bishop pawn or a rook pawn: the king takes away the squares the defender needs.',
          'If you have the pawn, keep your king next to it and avoid trading into this ending when the enemy king is nearby.',
          'If you have the queen, bring your king closer before you go for the win.',
        ],
      },
    ],
    practice: { fen: '8/8/7K/3Q4/8/8/2p5/1k6 w - - 0 1', label: 'Check the queen against the c-pawn in Board Analysis' },
    trainer: 'queen-pawn',
    related: ['king-and-queen-vs-king', 'rule-of-the-square'],
  },
  {
    slug: 'bishop-and-knight-mate',
    title: 'Checkmate With Bishop and Knight',
    summary: "The hardest basic mate: drive the king to a corner of your bishop's colour and use the knight to close the net.",
    group: 'Basic checkmates',
    kind: 'Technique',
    intro: [
      'A king, a bishop and a knight against a lone king is a forced win, but it needs a precise method and can take up to 33 moves. Most players learn it once, so it is worth knowing the plan before you need it.',
    ],
    sections: [
      {
        heading: 'Know the right corner',
        paragraphs: [
          "A bishop and a knight can only give mate in a corner that has the colour of the bishop. With a light-squared bishop that is a8 or h1, with a dark-squared bishop it is a1 or h8. In the other two corners the king is safe, so you have to drive it across the board.",
        ],
        diagram: {
          fen: '7k/5K2/8/8/8/8/4B3/6N1 b - - 0 1',
          caption: 'Black to move. The bishop is light-squared, so h8 is the wrong corner. White must push the king towards a8 or h1.',
        },
      },
      {
        heading: 'The plan',
        bullets: [
          'Drive the king to the edge, with your king and both pieces working together as a net.',
          'Steer it along the edge to the corner of the bishop\'s colour. If it runs into the wrong corner, push it out again.',
          'Bring the knight along a zig-zag route shaped like a W, so that each jump takes away a square the king needs. The details are easier to learn by playing the ending against the engine than from a diagram.',
          'Finish with a check from the bishop or the knight, while your king covers the squares next to the corner.',
        ],
      },
      {
        heading: 'The final mate',
        paragraphs: [
          'This is the pattern you are aiming for. The white king covers a7 and b7, the knight covers b8, and the bishop checks along the long diagonal.',
        ],
        diagram: {
          fen: 'k7/3N4/1K6/8/8/3B4/8/8 w - - 0 1',
          caption: 'White to move. 1.Be4 is checkmate.',
          arrows: [['d3', 'e4']],
        },
      },
      {
        heading: 'Watch out for',
        bullets: [
          'Stalemate. When the king is on the edge, always check that it still has a legal move before you play a quiet move.',
          'Keep the bishop and the knight protected by your king or by each other.',
          'Count the moves. The fifty-move rule applies, and with a good method you have plenty of time.',
        ],
      },
    ],
    practice: { fen: '7k/5K2/8/8/8/8/4B3/6N1 b - - 0 1', label: 'Check the bishop and knight mate in Board Analysis' },
    trainer: 'bishop-knight',
    related: ['two-bishops-mate', 'king-and-rook-vs-king'],
  },
  {
    slug: 'two-bishops-mate',
    title: 'Checkmate With Two Bishops',
    summary: 'Two bishops of opposite colours can mate with the help of the king: build a wall and push the king to the edge.',
    group: 'Basic checkmates',
    kind: 'Technique',
    intro: [
      'A king and two bishops can force checkmate against a lone king, but only when the bishops are of opposite colours, one light-squared and one dark-squared. Two bishops of the same colour cannot do it, because they never control squares of the other colour. The mate takes at most 19 moves.',
    ],
    sections: [
      {
        heading: 'Build a wall',
        paragraphs: [
          'Place the bishops on neighbouring diagonals, side by side, so that together they form a barrier the king cannot cross. Then push the barrier forward one step at a time and bring your own king up behind it. The black king is forced back to the edge.',
        ],
      },
      {
        heading: 'Mate in the corner',
        paragraphs: [
          'At the end the black king stands in a corner, your king takes away the squares next to it and the bishops cover the rest. Unlike the bishop and knight mate, you can mate in any corner of the board.',
          'Here the bishop on e6 covers g8, the king on g6 covers g7 and h7, and the bishop on g5 gives the last check from f6.',
        ],
        diagram: {
          fen: '7k/8/4B1K1/6B1/8/8/8/8 w - - 0 1',
          caption: 'White to move. 1.Bf6 is checkmate.',
          arrows: [['g5', 'f6']],
        },
      },
      {
        heading: 'Watch out for',
        bullets: [
          'Stalemate. When the king is on the edge or in the corner, make sure it can still move before you play a quiet move.',
          'Keep your bishops protected, or at least out of the reach of the enemy king.',
          'Do not hurry. A move that keeps the wall closed is better than a check that lets the king break out.',
        ],
      },
    ],
    practice: { fen: '7k/8/4B1K1/6B1/8/8/8/8 w - - 0 1', label: 'Check the two bishops mate in Board Analysis' },
    trainer: 'two-bishops',
    related: ['bishop-and-knight-mate', 'king-and-queen-vs-king'],
  },
  {
    slug: 'two-knights-vs-king',
    title: 'Is Two Knights vs King a Draw? Yes. Here Is Why',
    summary: 'Two knights cannot force checkmate against a lone king. Know the one mate that only works when the defender errs.',
    group: 'Drawing resources',
    kind: 'Draw',
    intro: [
      'A king and two knights against a lone king looks like plenty of material, but there is no forced checkmate. A defender who plays carefully always escapes. It is useful to know this, so that you do not waste your time trying to win it, or give up when you are the defender.',
    ],
    sections: [
      {
        heading: 'A mate exists, but it cannot be forced',
        paragraphs: [
          'Checkmate with two knights is possible, but only when the defending king walks into it. In the diagram the black king stands in the corner. The king on g6 covers g7 and h7, the knight on e7 covers g8, and 1.Nf7 gives the final check.',
          'Black would never allow this position. A king that stays in the middle of the board is never forced into the corner.',
        ],
        diagram: {
          fen: '7k/4N3/6K1/6N1/8/8/8/8 w - - 0 1',
          caption: 'White to move. 1.Nf7 is checkmate, but Black has to walk into the corner first.',
          arrows: [['g5', 'f7']],
        },
      },
      {
        heading: 'Why the defender holds',
        paragraphs: [
          'The knights and the king cannot build a net that also loses a move. Whatever setup White tries, the lone king finds a free square or a stalemate. Endgame tablebases confirm that the ending is a draw with correct defence.',
        ],
      },
      {
        heading: 'With a pawn it can change',
        paragraphs: [
          'If the defender also has a pawn, two knights can win in some positions, because the defender has to move the pawn or his king and may run out of safe moves. This is a difficult ending, and the result depends on how far the pawn has advanced.',
        ],
      },
      {
        heading: 'In practice',
        bullets: [
          'As the stronger side, do not go for the win with two knights alone: the fifty-move rule will end the game.',
          'As the defender, keep your king in the centre, away from the edge and the corners, and take your time.',
          'If you are choosing which pieces to keep in an endgame, a bishop and a knight win against a lone king, but two knights do not.',
        ],
      },
    ],
    practice: { fen: '7k/4N3/6K1/6N1/8/8/8/8 w - - 0 1', label: 'Check the two knights in Board Analysis' },
    related: ['bishop-and-knight-mate', 'stalemate-tricks'],
  },
  {
    slug: 'stalemate-tricks',
    title: 'Stalemate: Avoid It, or Use It to Draw',
    summary: 'Three typical stalemate patterns with a queen, a rook and a pawn, and how to see them one move early.',
    group: 'Drawing resources',
    kind: 'Draw',
    intro: [
      'Stalemate is a draw: the side to move has no legal move and is not in check. It saves lost games and spoils won ones. The pattern is nearly always the same: the lone king is on the edge, and a natural move takes away its last square without giving check.',
    ],
    sections: [
      {
        heading: 'The queen too close',
        paragraphs: [
          'A queen a knight\'s move from the king takes away all its squares. Here 1.Qf7 is stalemate. The queen on d8 gives check and mates.',
        ],
        diagram: {
          fen: '7k/8/6K1/3Q4/8/8/8/8 w - - 0 1',
          caption: 'White to move. 1.Qf7 is stalemate, 1.Qd8 is checkmate.',
          arrows: [['d5', 'd8']],
        },
      },
      {
        heading: 'The rook on the seventh rank',
        paragraphs: [
          'The same mistake happens with a rook. 1.Rb7 takes the last squares but gives no check. 1.Rh8 gives check along the eighth rank, and the king on b6 covers a7 and b7.',
        ],
        diagram: {
          fen: 'k7/7R/1K6/8/8/8/8/8 w - - 0 1',
          caption: 'White to move. 1.Rb7 is stalemate, 1.Rh8 is checkmate.',
          arrows: [['h7', 'h8']],
        },
      },
      {
        heading: 'The pawn that goes too fast',
        paragraphs: [
          'A pawn can stalemate too. With the pawn on g6 and the king on f7 the black king on h8 has no move. Pushing the pawn to g6 before the king is in front of it can throw the win away.',
        ],
        diagram: {
          fen: '7k/5K2/6P1/8/8/8/8/8 b - - 0 1',
          caption: 'Black to move. Stalemate: the pawn on g6 covers h7, and the king covers g7 and g8.',
        },
      },
      {
        heading: 'The same position, done right',
        paragraphs: [
          'With the pawn still on g5, White wins. The king goes first: 1.Kg6 Kg8 2.Kh6 Kf7 3.g6+ and the pawn promotes.',
        ],
        diagram: {
          fen: '7k/5K2/8/6P1/8/8/8/8 w - - 0 1',
          caption: 'White to move and win. The king leads and the pawn follows.',
          arrows: [['f7', 'g6']],
        },
      },
      {
        heading: 'How to use this',
        bullets: [
          'When you are winning: before every quiet move, count the squares the enemy king still has. If the answer is none, check that your move gives check.',
          'When you are losing: head for the edge or the corner with your king, and look for a move that leaves your opponent only stalemate or a draw by repetition.',
          'In an endgame with a queen against a pawn on the seventh rank, stalemate is the defender\'s main hope.',
        ],
      },
    ],
    practice: { fen: '7k/8/6K1/3Q4/8/8/8/8 w - - 0 1', label: 'Check the stalemate trap in Board Analysis' },
    trainer: 'rook-stalemate',
    related: ['queen-vs-pawn-on-the-seventh', 'king-and-queen-vs-king'],
  },
  {
    slug: 'triangulation',
    title: 'Triangulation in Chess: How to Lose a Move',
    summary: 'Walk a triangle with your king, come back to the same position, and now it is your opponent who has to move.',
    group: 'Pawn endings',
    kind: 'Technique',
    intro: [
      'Sometimes you would win if only it were your opponent\'s turn. You cannot pass in chess, but a king with more room can take three moves to come back to the same square, while the other king has no way to do it. That is triangulation.',
    ],
    sections: [
      {
        heading: 'The position to know',
        paragraphs: [
          'White is a pawn up, but his king cannot get in directly. After 1.Kc5 Kc7 the black king keeps it out, and after 1.Kd6 Kd8 it does the same. If it were Black\'s turn here, White would win easily.',
        ],
        diagram: {
          fen: '2k5/8/p1P5/P2K4/8/8/8/8 w - - 0 1',
          caption: 'White to move. He has to pass the move to Black.',
          arrows: [['d5', 'c4'], ['c4', 'd4'], ['d4', 'd5']],
        },
      },
      {
        heading: 'The triangle',
        paragraphs: [
          '1.Kc4 Kd8 2.Kd4 Kc8 3.Kd5. The white king has walked from d5 to c4, d4 and back to d5. The position is the same as at the start, only now it is Black\'s turn.',
          'Black cannot answer with a triangle of his own. He has to meet Kd5 with Kc8 and Kc5 with Kc7, and that leaves him no room to lose a move.',
        ],
      },
      {
        heading: 'With Black to move White wins',
        paragraphs: [
          'After 3...Kc7 comes 4.Kc5 and next 5.Kb6, which wins the a-pawn. After 3...Kd8 White plays 4.Kd6 Kc8 5.c7 Kb7 6.Kd7 and the pawn promotes.',
        ],
        diagram: {
          fen: '2k5/8/p1P5/P2K4/8/8/8/8 b - - 0 1',
          caption: 'The same position with Black to move. White wins.',
        },
      },
      {
        heading: 'The trap',
        paragraphs: [
          'Do not hurry with the pawn. After 1.Kd6 Kd8 2.c7+ Kc8 3.Kc6 Black has no move left and the game is a stalemate.',
        ],
      },
      {
        heading: 'When to look for it',
        bullets: [
          'The position would be won if your opponent had to move.',
          'Nobody has a spare pawn move, so only the kings can change whose turn it is.',
          'Your king has more free squares than the enemy king.',
        ],
      },
    ],
    practice: { fen: '2k5/8/p1P5/P2K4/8/8/8/8 w - - 0 1', label: 'Check this position in Board Analysis' },
    trainer: 'triangulation',
    related: ['king-and-pawn-opposition', 'reti-endgame'],
  },
  {
    slug: 'reti-endgame',
    title: 'The Réti Endgame: One King, Two Goals',
    summary: 'The white king looks hopelessly late and still saves the game: the most famous draw in pawn endings.',
    group: 'Pawn endings',
    kind: 'Draw',
    intro: [
      'Richard Réti published this study in 1921. White\'s king is two moves too late to catch the black pawn, and his own pawn looks lost. He draws all the same, because on the diagonal his king comes closer to both pawns at once.',
    ],
    sections: [
      {
        heading: 'Only one move draws',
        paragraphs: [
          'Running straight down the h-file is too slow, and so is going straight to the c-pawn. The answer is 1.Kg7: the king goes after the h-pawn and towards the c-pawn with the same moves.',
        ],
        diagram: {
          fen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1',
          caption: 'White to move. Only 1.Kg7 draws.',
          arrows: [['h8', 'g7'], ['g7', 'f6'], ['f6', 'e5']],
        },
      },
      {
        heading: 'If Black runs',
        paragraphs: [
          '1...h4 2.Kf6 h3 3.Ke7 h2 4.c7 Kb7 5.Kd7, and both sides get a queen. The game is a draw.',
        ],
        diagram: {
          fen: '8/8/k1P2K2/8/7p/8/8/8 b - - 0 1',
          caption: 'After 2.Kf6 the king can still help the c-pawn, and it is closer to the h-pawn too.',
        },
      },
      {
        heading: 'If Black stops the pawn',
        paragraphs: [
          '1...h4 2.Kf6 Kb6 3.Ke5. Now White threatens 4.Kd6 to help his pawn, and also 4.Kf4 to catch the other one. After 3...Kxc6 4.Kf4 the king is in the square of the h-pawn and takes it.',
        ],
      },
      {
        heading: 'What to take from it',
        bullets: [
          'A king on the diagonal gets down the board just as fast as a king on a file.',
          'When one goal is out of reach, look for a second one. Two threats together are worth the missing moves.',
          'Do not resign a pawn race before you have looked at the diagonal.',
        ],
      },
    ],
    practice: { fen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1', label: 'Check this position in Board Analysis' },
    trainer: 'reti',
    related: ['rule-of-the-square', 'triangulation'],
  },
  {
    slug: 'pawn-breakthrough',
    title: 'Pawn Breakthrough: Three Against Three',
    summary: 'Two pawns are given away and the third one becomes a queen. Learn the pattern once and you will find it in your own games.',
    group: 'Pawn endings',
    kind: 'Win',
    intro: [
      'Both sides have three pawns, nobody has a passed pawn, and still White wins by force. A breakthrough gives up pawns to clear the way for the last one.',
    ],
    sections: [
      {
        heading: 'Start in the middle',
        paragraphs: [
          'White begins with the middle pawn: 1.b6. If Black takes with the a-pawn, the c-pawn goes forward. If Black takes with the c-pawn, the a-pawn goes forward.',
        ],
        diagram: {
          fen: '8/ppp5/8/PPP5/6k1/8/8/6K1 w - - 0 1',
          caption: 'White to move wins with 1.b6.',
          arrows: [['b5', 'b6']],
        },
      },
      {
        heading: 'The moves',
        paragraphs: [
          '1.b6 axb6 2.c6 bxc6 3.a6, and nobody can stop the a-pawn. Or 1.b6 cxb6 2.a6 bxa6 3.c6, and the c-pawn runs through.',
        ],
        diagram: {
          fen: '8/2p5/Ppp5/8/6k1/8/8/6K1 b - - 0 1',
          caption: 'After 3.a6 Black has two extra pawns and cannot stop the last white one.',
        },
      },
      {
        heading: 'When it works',
        bullets: [
          'Your pawns stand on the fifth rank and the enemy pawns are still on the seventh.',
          'The enemy king is too far away. Here White wins with the black king on g7, but no longer with the king on f7.',
          'It is your move. If it is Black\'s turn, 1...b6 ends the danger.',
        ],
      },
      {
        heading: 'If you are the defender',
        paragraphs: [
          'Do not wait. Push the middle pawn yourself or bring your king closer before your opponent gets to play b6.',
        ],
      },
    ],
    practice: { fen: '8/ppp5/8/PPP5/6k1/8/8/6K1 w - - 0 1', label: 'Check this position in Board Analysis' },
    trainer: 'breakthrough',
    related: ['rule-of-the-square', 'reti-endgame'],
  },
  {
    slug: 'vancura-position',
    title: 'The Vancura Position: Draw From the Side',
    summary: 'A rook pawn down and still a draw: attack the pawn from the side and give checks when the king comes.',
    group: 'Rook endings',
    kind: 'Draw',
    intro: [
      'White has a rook pawn on the sixth rank, and his rook stands in front of it. If the black rook only waits behind the pawn, White often wins. If it attacks the pawn from the side, the game is a draw. The defence is named after the Czech player Josef Vancura, whose analysis was published in 1924.',
    ],
    sections: [
      {
        heading: 'The setup',
        paragraphs: [
          'The black rook on f6 attacks the pawn along the rank, so the white rook has to stay on a8 and guard it. The black king waits on g7, far away from the pawn.',
        ],
        diagram: {
          fen: 'R7/6k1/P4r2/8/2K5/8/8/8 w - - 0 1',
          caption: 'White to move. He cannot make progress: it is a draw.',
          arrows: [['f6', 'a6']],
        },
      },
      {
        heading: 'When the white king comes',
        paragraphs: [
          'On b5 the king guards the pawn, and the rook on a8 would be free to leave. So Black checks at once: 1.Kb5 Rf5+ 2.Kb6 Rf6+ 3.Kb7 Rf7+. There is no shelter from checks along the ranks, and when the king walks away, the rook attacks the pawn again.',
        ],
        diagram: {
          fen: 'R7/6k1/P4r2/1K6/8/8/8/8 b - - 0 1',
          caption: 'Black to move. Only 1...Rf5+ holds the draw.',
          arrows: [['f6', 'f5']],
        },
      },
      {
        heading: 'When the pawn goes to a7',
        paragraphs: [
          'After 1.a7 the rook goes behind the pawn with 1...Ra6. The white king can no longer hide in front of its pawn, so when it comes to b6, Black gives checks from behind. In between, the black king moves from g7 to h7 and back.',
        ],
      },
      {
        heading: 'The king belongs on g7 or h7',
        paragraphs: [
          'With the king on f7 the same position is lost. White plays 1.a7 Ra6 2.Rh8, and after 2...Rxa7 3.Rh7+ he wins the rook.',
        ],
        diagram: {
          fen: 'R7/5k2/P4r2/8/2K5/8/8/8 w - - 0 1',
          caption: 'White to move wins with 1.a7, because the black king stands on f7.',
          arrows: [['a6', 'a7']],
        },
      },
      {
        heading: 'What to remember',
        bullets: [
          'Bring the rook to the side of the pawn early, while the white king is still far away.',
          'Attack the pawn, so the white rook is tied to it.',
          'Give checks only when the king comes to guard the pawn.',
        ],
      },
    ],
    practice: { fen: 'R7/6k1/P4r2/1K6/8/8/8/8 b - - 0 1', label: 'Check this position in Board Analysis' },
    trainer: 'vancura',
    related: ['philidor-position', 'lucena-position'],
  },
  {
    slug: 'rook-vs-bishop',
    title: 'Rook vs Bishop Endgame: Find the Safe Corner',
    summary: 'A rook against a bishop without pawns is normally a draw. The defender only has to know which corner is safe.',
    group: 'Rook endings',
    kind: 'Draw',
    intro: [
      'A rook is worth more than a bishop, but without pawns that is usually not enough to win. The defender is in danger only at the edge of the board, and there everything depends on the corner.',
    ],
    sections: [
      {
        heading: 'The safe corner',
        paragraphs: [
          'The safe corner is the one that does not have the colour of your bishop. Here the bishop moves on light squares and the corner h8 is dark. Black plays 1...Bg8, and if White attacks the pinned bishop with 2.Rb8, Black has no move left: stalemate.',
        ],
        diagram: {
          fen: '7k/1R6/6K1/8/2b5/8/8/8 b - - 0 1',
          caption: 'Black to move. After 1...Bg8 2.Rb8 it is stalemate.',
          arrows: [['c4', 'g8']],
        },
      },
      {
        heading: 'The dangerous corner',
        paragraphs: [
          'Now the bishop moves on dark squares, and the corner is dark too. The bishop can never stand on g8, White threatens mate on b8, and Black cannot hold out for long.',
        ],
        diagram: {
          fen: '7k/1R6/6K1/8/3b4/8/8/8 b - - 0 1',
          caption: 'Black to move. The corner has the colour of the bishop, and Black is lost.',
        },
      },
      {
        heading: 'How to defend',
        bullets: [
          'Keep your king in the middle of the board as long as you can.',
          'If it is driven to the edge, run to the corner that does not have the colour of your bishop.',
          'When the rook threatens mate on the last rank, put the bishop in between.',
        ],
      },
      {
        heading: 'How to try to win',
        paragraphs: [
          'Drive the king to the edge and keep it away from the safe corner. You have fifty moves for it, and a defender who does not know the right corner often goes wrong.',
        ],
      },
    ],
    practice: { fen: '7k/1R6/6K1/8/2b5/8/8/8 b - - 0 1', label: 'Check this position in Board Analysis' },
    trainer: 'rook-bishop',
    related: ['rook-and-bishop-vs-rook', 'stalemate-tricks'],
  },
  {
    slug: 'rook-and-bishop-vs-rook',
    title: 'Rook and Bishop vs Rook: Draw or Win?',
    summary: 'A draw with the best defence, and one of the hardest endings to hold. Two setups save you, and one position is lost.',
    group: 'Rook endings',
    kind: 'Draw',
    intro: [
      'This ending comes up even between grandmasters, and the stronger side often wins it. With the best defence most positions are a draw, but you need to know what you are aiming for.',
    ],
    sections: [
      {
        heading: 'The Cochrane defence',
        paragraphs: [
          'The black rook pins the bishop to its king from behind, and the black king stands on the other side. When the white king steps out of the pin, the black king goes the opposite way: 1.Kd5 Kf6 or 1.Kf5 Kd6.',
        ],
        diagram: {
          fen: '8/4k3/8/4K3/4B3/8/R7/4r3 w - - 0 1',
          caption: 'White to move. The bishop is pinned and the black king is free: a draw.',
          arrows: [['e1', 'e4']],
        },
      },
      {
        heading: 'The second rank defence',
        paragraphs: [
          'King and rook stand side by side, one rank away from the edge. The rook guards the whole rank, so White cannot give a check there, and the black king is not pushed to the edge.',
        ],
        diagram: {
          fen: '8/3rk3/8/3BK3/8/8/8/R7 w - - 0 1',
          caption: 'White to move. With the right answer every white move is a draw.',
        },
      },
      {
        heading: 'The position that loses',
        paragraphs: [
          'The black king is on the edge, the white king stands right opposite, and the bishop shields it from checks. This is the Philidor position with a bishop, and its win has been known since the 18th century. It begins with 1.Rf8+ Re8 2.Rf7 and takes about twenty moves.',
        ],
        diagram: {
          fen: '3k4/4r3/3K4/3B4/8/8/8/5R2 w - - 0 1',
          caption: 'White to move wins, but only with 1.Rf8+.',
          arrows: [['f1', 'f8']],
        },
      },
      {
        heading: 'How to hold it',
        bullets: [
          'Keep your king away from the edge.',
          'Take up one of the two defences early, before the white king comes close.',
          'Count the moves. After fifty moves without a capture you can claim a draw.',
        ],
      },
    ],
    practice: { fen: '8/4k3/8/4K3/4B3/8/R7/4r3 w - - 0 1', label: 'Check this position in Board Analysis' },
    trainer: 'rook-bishop-rook',
    related: ['rook-vs-bishop', 'philidor-position'],
  },
  {
    slug: 'queen-vs-rook',
    title: 'Queen vs Rook: How to Win It',
    summary: 'The queen wins, but not on her own. The key is one position in which the rook has to leave its king.',
    group: 'Queen endings',
    kind: 'Win',
    intro: [
      'Queen against rook without pawns is a win, and a hard one: with the best defence it can take more than thirty moves. The plan is always the same. Drive the king to the edge and reach the position below.',
    ],
    sections: [
      {
        heading: 'The key position',
        paragraphs: [
          'The black king and rook stand side by side at the edge of the board. If it is Black\'s turn, he is in zugzwang: the rook has to leave the king, and then a few checks win it.',
        ],
        diagram: {
          fen: '1k6/1r6/2K5/Q7/8/8/8/8 b - - 0 1',
          caption: 'Black to move. Every move loses.',
        },
      },
      {
        heading: 'How the rook is won',
        paragraphs: [
          'Look for a check that attacks the rook at the same time. After 1...Rb1 comes 2.Qe5+ Ka7 3.Qd4+ Kb8 4.Qh8+ Ka7 5.Qh7+ and the rook on b1 falls. After 1...Rf7 comes 2.Qb4+ Ka7 3.Qa3+ Kb8 4.Qb3+ and the rook on f7 falls.',
        ],
      },
      {
        heading: 'If it is White\'s turn',
        paragraphs: [
          'Then White has to lose a move, and the queen does it with a triangle: 1.Qe5+ Ka8 2.Qa1+ Kb8 3.Qa5. The position is the same, but now it is Black\'s turn.',
        ],
        diagram: {
          fen: '1k6/1r6/2K5/Q7/8/8/8/8 w - - 0 1',
          caption: 'White to move. The queen walks a triangle and passes the move to Black.',
          arrows: [['a5', 'e5'], ['e5', 'a1'], ['a1', 'a5']],
        },
      },
      {
        heading: 'Watch out for stalemate',
        paragraphs: [
          'With his king in the corner Black may give up the rook on purpose. Here he plays 1...Rg6+, and 2.Kxg6 is stalemate. After 2.Kf7 White still wins.',
        ],
        diagram: {
          fen: '7k/6r1/5K2/8/2Q5/8/8/8 b - - 0 1',
          caption: 'Black to move. 1...Rg6+ is a trap: taking the rook is stalemate.',
          arrows: [['g7', 'g6']],
        },
      },
      {
        heading: 'What to remember',
        bullets: [
          'Bring your king. The queen cannot win this without help.',
          'Before every king move, look where the rook can give a check.',
          'As the defender, keep the rook close to your king and make White prove the win.',
        ],
      },
    ],
    practice: { fen: '1k6/1r6/2K5/Q7/8/8/8/8 w - - 0 1', label: 'Check this position in Board Analysis' },
    trainer: 'queen-rook',
    related: ['queen-vs-pawn-on-the-seventh', 'triangulation'],
  },
  {
    slug: 'opposite-colored-bishops',
    title: 'Opposite-Colored Bishops: Why So Often a Draw',
    summary: 'One bishop can never chase the other away. That is why even two extra pawns are often not enough.',
    group: 'Drawing resources',
    kind: 'Draw',
    intro: [
      'The two bishops move on squares of different colours and never meet. The defender picks squares that the enemy bishop cannot touch and builds a wall there.',
    ],
    sections: [
      {
        heading: 'One extra pawn',
        paragraphs: [
          'Black plays 1...Bc6 and guards the square in front of the pawn. The white bishop cannot attack it there. If the pawn goes to d7 all the same, Black takes it, and a bishop alone cannot give mate.',
        ],
        diagram: {
          fen: '8/1k6/3PK3/8/8/4B3/8/7b b - - 0 1',
          caption: 'Black to move. After 1...Bc6 the pawn cannot get past d7.',
          arrows: [['h1', 'c6']],
        },
      },
      {
        heading: 'Two connected pawns',
        paragraphs: [
          'The pawns on d5 and e5 look unstoppable, but Black holds with 1...Bg8. After 2.d6+ Ke6 his king and bishop control the light squares, and the pawns are stuck. After 2.Kd4 Kd7 3.e6+ Bxe6 he gives the bishop for the last two pawns.',
        ],
        diagram: {
          fen: '8/4kb2/8/3PP3/4KB2/8/8/8 b - - 0 1',
          caption: 'Black to move. White has two extra pawns, and it is still a draw.',
          arrows: [['f7', 'g8']],
        },
      },
      {
        heading: 'Two pawns far apart',
        paragraphs: [
          'Here three files lie between the pawns. The king stops one of them, the bishop has to stop the other, and the white king goes where it is needed. White wins. With the pawns on d5 and f5 the same position is a draw.',
        ],
        diagram: {
          fen: '8/3k4/3b4/1P3P2/4K3/8/6B1/8 w - - 0 1',
          caption: 'White to move wins: the pawns are too far apart.',
        },
      },
      {
        heading: 'What to remember',
        bullets: [
          'If you are a pawn down, an ending with bishops of opposite colours is often your best chance.',
          'If you are a pawn up, make a second passed pawn far away from the first.',
          'With queens or rooks on the board it is the other way round: the attacker has an extra piece on his colour, because the other bishop cannot defend there.',
        ],
      },
    ],
    practice: { fen: '8/4kb2/8/3PP3/4KB2/8/8/8 b - - 0 1', label: 'Check this position in Board Analysis' },
    trainer: 'opposite-bishops',
    related: ['wrong-colored-bishop', 'two-knights-vs-king'],
  },
];

export function lessonBySlug(slug: string): Lesson | undefined {
  return LESSONS.find((lesson) => lesson.slug === slug);
}

export function lessonPath(slug: string): string {
  return `${THEORY_BASE}/${slug}`;
}

/** The lesson shown at an address such as "/endgames/lucena-position" (undefined for the index and unknown paths). */
export function lessonForPath(pathname: string): Lesson | undefined {
  const clean = pathname.replace(/\/+$/, '');
  if (!clean.startsWith(`${THEORY_BASE}/`)) return undefined;
  return lessonBySlug(clean.slice(THEORY_BASE.length + 1));
}

/** Address of Board Analysis with the lesson's position (or line of moves) loaded. */
export function practiceHref(lesson: Pick<Lesson, 'practice'>): string {
  const { pgn, fen } = lesson.practice;
  return pgn ? `/analysis?pgn=${encodeURIComponent(pgn)}` : `/analysis?fen=${encodeURIComponent(fen)}`;
}

export const ENDGAMES: TheoryCollection = {
  base: THEORY_BASE,
  name: 'Endgame theory',
  allLabel: 'All endgame lessons',
  lessons: LESSONS,
  groups: ['Pawn endings', 'Basic checkmates', 'Rook endings', 'Queen endings', 'Drawing resources'],
  bySlug: lessonBySlug,
  forPath: lessonForPath,
  pathFor: lessonPath,
  index: {
    title: 'Chess Endgame Theory and Lessons',
    heading: 'Chess endgame theory',
    intro:
      'Short lessons on the endgames every player should know. Each one has diagrams, the key idea in plain words and a button that opens the position in Board Analysis, so you can play it out and check it with the engine.',
  },
  practiceText:
    'Theory sticks when you play it. Open the position in Board Analysis and check it with the engine, or train endgames from real games with the Woodpecker method.',
  woodpecker: true,
};
