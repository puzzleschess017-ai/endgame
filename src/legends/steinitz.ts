// Generated from verified game scores (src/legends: each score checked against a second database); notes are our own.
import type { Legend, LegendGame } from './types.ts';

const m = (moves: string): string[] => moves.split(' ');

const GAMES: LegendGame[] = [
  {
    slug: "steinitz-vs-von-bardeleben-1895",
    white: "Wilhelm Steinitz",
    black: "Curt von Bardeleben",
    place: "Hastings 1895",
    year: 1895,
    event: "Hastings tournament",
    result: "1-0",
    opening: "Italian Game",
    headline: "The rook that could not be taken",
    description: "Steinitz vs von Bardeleben, Hastings 1895: a rook stays on the seventh rank with check after check, and the opponent leaves the hall. With notes.",
    intro: [
      "This is the most famous game Steinitz ever played, from the great tournament of Hastings 1895.",
      "Von Bardeleben did not resign. When he saw the end coming, he simply left the playing hall and never came back, and Steinitz showed the audience the mate.",
    ],
    moves: m("e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Nc3 d5 exd5 Nxd5 O-O Be6 Bg5 Be7 Bxd5 Bxd5 Nxd5 Qxd5 Bxe7 Nxe7 Re1 f6 Qe2 Qd7 Rac1 c6 d5 cxd5 Nd4 Kf7 Ne6 Rhc8 Qg4 g6 Ng5+ Ke8 Rxe7+ Kf8 Rf7+ Kg8 Rg7+ Kh8 Rxh7+"),
    notes: [
      { ply: 32, san: "d5", text: "17.d5: Steinitz gives a pawn to open the e-file and the diagonal towards the black king." },
      { ply: 36, san: "Ne6", text: "19.Ne6: the knight lands deep in Black's camp." },
      { ply: 40, san: "Ng5+", text: "21.Ng5+: White brings every piece closer to the king." },
      { ply: 42, san: "Rxe7+", key: true, text: "22.Rxe7+!! The famous rook. It can not be taken: after ...Qxe7 White wins with Rxc8+, and ...Kxe7 runs into Re1+." },
      { ply: 44, san: "Rf7+", text: "23.Rf7+: the rook keeps checking, and it still can not be taken." },
      { ply: 48, san: "Rxh7+", text: "25.Rxh7+ and von Bardeleben left the hall. Steinitz then showed a mate in ten moves." },
    ],
    featuredPly: 42,
  },
  {
    slug: "steinitz-vs-chigorin-1892",
    white: "Wilhelm Steinitz",
    black: "Mikhail Chigorin",
    place: "Havana 1892",
    year: 1892,
    event: "World Championship",
    result: "1-0",
    opening: "Ruy Lopez, Berlin Defence",
    headline: "The h-pawn opens the door",
    description: "Steinitz vs Chigorin, Havana 1892: a slow build-up, a march of the h-pawn and two rook sacrifices against the black king. With notes.",
    intro: [
      "Steinitz and Chigorin played two matches for the title. Chigorin loved open, attacking chess, while Steinitz liked to build up slowly.",
      "In this game Steinitz showed that he could attack too, once the position was ready.",
    ],
    moves: m("e4 e5 Nf3 Nc6 Bb5 Nf6 d3 d6 c3 g6 Nbd2 Bg7 Nf1 O-O Ba4 Nd7 Ne3 Nc5 Bc2 Ne6 h4 Ne7 h5 d5 hxg6 fxg6 exd5 Nxd5 Nxd5 Qxd5 Bb3 Qc6 Qe2 Bd7 Be3 Kh8 O-O-O Rae8 Qf1 a5 d4 exd4 Nxd4 Bxd4 Rxd4 Nxd4 Rxh7+ Kxh7 Qh1+ Kg7 Bh6+ Kf6 Qh4+ Ke5 Qxd4+"),
    notes: [
      { ply: 20, san: "h4", text: "11.h4: with the centre closed, Steinitz pushes the h-pawn against the castled king." },
      { ply: 24, san: "hxg6", text: "13.hxg6: the h-file is opened for the rook." },
      { ply: 36, san: "O-O-O", text: "19.O-O-O: the white king goes to the other side, and the rook on h1 stays aimed at h7." },
      { ply: 44, san: "Rxd4", text: "23.Rxd4: the first rook is given away, to pull the black knight from the defence." },
      { ply: 46, san: "Rxh7+", key: true, text: "24.Rxh7+!! The second rook. The black king is pulled into the open." },
      { ply: 54, san: "Qxd4+", text: "28.Qxd4+ and Chigorin resigned: White wins the material back, and mate follows." },
    ],
    featuredPly: 46,
  },
  {
    slug: "steinitz-vs-zukertort-1886",
    white: "Wilhelm Steinitz",
    black: "Johannes Zukertort",
    place: "New Orleans 1886",
    year: 1886,
    event: "World Championship, game 20",
    result: "1-0",
    opening: "Vienna Game, Steinitz Gambit",
    headline: "The last game of the first title match",
    description: "Steinitz vs Zukertort, 1886: the last game of the first world championship match. The white king walks, and a rook sacrifice wins the queen.",
    intro: [
      "This was the last game of the first official world championship match. Steinitz already led, and with this win he became world champion.",
      "He played his own gambit, in which the white king walks out on the second move of the attack. Only Steinitz believed it was safe.",
    ],
    moves: m("e4 e5 Nc3 Nc6 f4 exf4 d4 d5 exd5 Qh4+ Ke2 Qe7+ Kf2 Qh4+ g3 fxg3+ Kg2 Nxd4 hxg3 Qg4 Qe1+ Be7 Bd3 Nf5 Nf3 Bd7 Bf4 f6 Ne4 Ngh6 Bxh6 Nxh6 Rxh6 gxh6 Nxf6+ Kf7 Nxg4"),
    notes: [
      { ply: 6, san: "d4", text: "4.d4: the Steinitz Gambit. White lets Black check the king, to build a big centre." },
      { ply: 10, san: "Ke2", text: "6.Ke2: the king steps forward. Steinitz said the king could defend itself." },
      { ply: 28, san: "Ne4", text: "15.Ne4: the knight heads for f6, next to the black king." },
      { ply: 32, san: "Rxh6", key: true, text: "17.Rxh6! A rook sacrifice that opens the way for the knight." },
      { ply: 36, san: "Nxg4", text: "19.Nxg4 and White has won the queen. Zukertort resigned, and Steinitz was world champion." },
    ],
    featuredPly: 32,
  },
];

export const STEINITZ: Legend = {
  slug: "wilhelm-steinitz",
  name: "Wilhelm Steinitz",
  born: "1836",
  died: "1900",
  birthDate: "1836-05-14",
  deathDate: "1900-08-12",
  nickname: "The first world champion",
  photo: { src: "/assets/legends/wilhelm-steinitz.webp", credit: "Photo: unknown author (public domain)" },
  summary: "The first official world champion. He turned chess from a game of wild attacks into a game of plans, and taught that an attack must be prepared.",
  description: "Wilhelm Steinitz: the first official world champion and the father of positional chess. His life story and 3 best games with notes.",
  reign: [[1886, 1894]],
  facts: [
    { label: "Born", value: "14 May 1836, Prague" },
    { label: "World champion", value: "1886-1894" },
    { label: "Title matches", value: "Six" },
    { label: "Known for", value: "Positional chess" },
    { label: "Lived in", value: "Vienna, London, New York" },
    { label: "Died", value: "12 August 1900, New York" },
  ],
  sections: [
    {
      heading: "From Prague to London",
      paragraphs: [
        "Wilhelm Steinitz was born on 14 May 1836 in Prague. He went to Vienna to study, but chess soon took over his life.",
        "In 1862 he moved to London, and in 1866 he beat Adolf Anderssen in a match. From then on he was seen as the strongest player in the world.",
      ],
    },
    {
      heading: "A new way to play",
      paragraphs: [
        "In his youth Steinitz attacked like everybody else. Later he changed his style completely.",
        "He taught that small advantages add up: a weak square, a bad bishop, a pawn that cannot move. A player should attack only when the position is ready for it. These ideas are still the base of chess today.",
      ],
    },
    {
      heading: "The first world champion",
      paragraphs: [
        "In 1886 he played Johannes Zukertort in the first match officially called the world championship. Steinitz won 10 games to 5.",
        "He defended the title against Mikhail Chigorin twice and against Isidor Gunsberg. In 1894 he lost it to the young Emanuel Lasker, and he also lost the return match in 1896-97.",
      ],
    },
    {
      heading: "The last years",
      paragraphs: [
        "Steinitz lived in New York from 1883 and became an American citizen. He wrote about chess all his life and kept playing into old age.",
        "He died poor on 12 August 1900 in New York.",
      ],
    },
  ],
  games: GAMES,
};
