// Generated from verified game scores (src/legends: each score checked against a second database); notes are our own.
import type { Legend, LegendGame } from './types.ts';

const m = (moves: string): string[] => moves.split(' ');

const GAMES: LegendGame[] = [
  {
    slug: "nepomniachtchi-vs-ding-2023-tiebreak",
    white: "Ian Nepomniachtchi",
    black: "Ding Liren",
    place: "Astana 2023",
    year: 2023,
    event: "World Championship, rapid tiebreak game 4",
    result: "0-1",
    opening: "Ruy Lopez",
    headline: "The game that won the title",
    description: "Nepomniachtchi vs Ding, Astana 2023, rapid game 4: Ding plays for a win with Black and becomes the first Chinese world champion. With notes.",
    intro: [
      "After 14 classical games the score was level, and the match went to rapid games. Three were drawn, and everything came down to the last one.",
      "Ding had Black, but he chose to play for a win, and his passed pawns brought him the title.",
    ],
    moves: m("e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 d3 b5 Bb3 d6 a4 Bd7 h3 O-O Be3 Na5 Ba2 bxa4 Nc3 Rb8 Bb1 Qe8 b3 c5 Nxa4 Nc6 Nc3 a5 Nd2 Be6 Nc4 d5 exd5 Nxd5 Bd2 Nxc3 Bxc3 Bxc4 bxc4 Bd8 Bd2 Bc7 c3 f5 Re1 Rd8 Ra2 Qg6 Qe2 Qd6 g3 Rde8 Qf3 e4 dxe4 Ne5 Qg2 Nd3 Bxd3 Qxd3 exf5 Rxe1+ Bxe1 Qxc4 Ra1 Rxf5 Bd2 h6 Qc6 Rf7 Re1 Kh7 Be3 Be5 Qe8 Bxc3 Rc1 Rf6 Qd7 Qe2 Qd5 Bb4 Qe4+ Kg8 Qd5+ Kh7 Qe4+ Rg6 Qf5 c4 h4 Qd3 Qf3 Rf6 Qg4 c3 Rd1 Qg6 Qc8 Rc6 Qa8 Rd6 Rxd6 Qxd6 Qe4+ Qg6 Qc4 Qb1+ Kh2 a4 Bd4 a3 Qc7 Qg6 Qc4 c2 Be3 Bd6 Kg2 h5 Kf1 Be5 g4 hxg4 h5 Qf5 Qd5 g3 f4 a2 Qxa2 Bxf4"),
    notes: [
      { ply: 57, san: "e4", text: "29...e4: Black gives a pawn to free his pieces." },
      { ply: 61, san: "Nd3", text: "31...Nd3: the knight jumps into White's camp." },
      { ply: 93, san: "c4", text: "47...c4: the c-pawn starts to run." },
      { ply: 119, san: "c2", text: "60...c2: the pawn reaches the second rank." },
      { ply: 127, san: "hxg4", key: true, text: "64...hxg4! Black opens the white king. The pawns and the queen decide." },
      { ply: 135, san: "Bxf4", text: "68...Bxf4 and Nepomniachtchi resigned. Ding was world champion." },
    ],
    featuredPly: 127,
  },
  {
    slug: "ding-vs-nepomniachtchi-2023-game-12",
    white: "Ding Liren",
    black: "Ian Nepomniachtchi",
    place: "Astana 2023",
    year: 2023,
    event: "World Championship, game 12",
    result: "1-0",
    opening: "Queen's Pawn Game",
    headline: "A win that levelled the match",
    description: "Ding vs Nepomniachtchi, Astana 2023, game 12: a slow game turns wild, and Ding strikes when Black makes a mistake. With notes.",
    intro: [
      "Ding was one point behind with three games to go. He had to win.",
      "The game was slow at first, then very sharp, and Ding took his chance when it came.",
    ],
    moves: m("d4 Nf6 Nf3 d5 e3 c5 Nbd2 cxd4 exd4 Qc7 c3 Bd7 Bd3 Nc6 O-O Bg4 Re1 e6 Nf1 Bd6 Bg5 O-O Bxf6 gxf6 Ng3 f5 h3 Bxf3 Qxf3 Ne7 Nh5 Kh8 g4 Rg8 Kh1 Ng6 Bc2 Nh4 Qe3 Rg6 Rg1 f4 Qd3 Qe7 Rae1 Qg5 c4 dxc4 Qc3 b5 a4 b4 Qxc4 Rag8 Qc6 Bb8 Qb7 Rh6 Be4 Rf8 Qxb4 Qd8 Qc3 Ng6 Bg2 Qh4 Re2 f5 Rxe6 Rxh5 gxh5 Qxh5 d5+ Kg8 d6"),
    notes: [
      { ply: 22, san: "Bxf6", text: "12.Bxf6: White breaks up the black pawns around the king." },
      { ply: 32, san: "g4", text: "17.g4: both sides now play against the kings." },
      { ply: 68, san: "Rxe6", key: true, text: "35.Rxe6! The rook goes in. Black has to give material." },
      { ply: 72, san: "d5+", text: "37.d5+: the pawn joins with check." },
      { ply: 74, san: "d6", text: "38.d6 and Nepomniachtchi resigned." },
    ],
    featuredPly: 68,
  },
  {
    slug: "ding-vs-nepomniachtchi-2023-game-6",
    white: "Ding Liren",
    black: "Ian Nepomniachtchi",
    place: "Astana 2023",
    year: 2023,
    event: "World Championship, game 6",
    result: "1-0",
    opening: "London System",
    headline: "A quiet opening, a fierce attack",
    description: "Ding vs Nepomniachtchi, Astana 2023, game 6: the London System turns into an attack on the king, and the d-pawn finishes it. With notes.",
    intro: [
      "Ding usually plays sharp openings, but here he chose the quiet London System.",
      "Out of a calm position he built a strong attack on the black king.",
    ],
    moves: m("d4 Nf6 Nf3 d5 Bf4 c5 e3 Nc6 Nbd2 cxd4 exd4 Bf5 c3 e6 Bb5 Bd6 Bxd6 Qxd6 O-O O-O Re1 h6 Ne5 Ne7 a4 a6 Bf1 Nd7 Nxd7 Qxd7 a5 Qc7 Qf3 Rfc8 Ra3 Bg6 Nb3 Nc6 Qg3 Qe7 h4 Re8 Nc5 e5 Rb3 Nxa5 Rxe5 Qf6 Ra3 Nc4 Bxc4 dxc4 h5 Bc2 Nxb7 Qb6 Nd6 Rxe5 Qxe5 Qxb2 Ra5 Kh7 Rc5 Qc1+ Kh2 f6 Qg3 a5 Nxc4 a4 Ne3 Bb1 Rc7 Rg8 Nd5 Kh8 Ra7 a3 Ne7 Rf8 d5 a2 Qc7 Kh7 Ng6 Rg8 Qf7"),
    notes: [
      { ply: 40, san: "h4", text: "21.h4: the h-pawn goes forward against the black king." },
      { ply: 46, san: "Rxe5", text: "24.Rxe5: White wins back the pawn with active rooks." },
      { ply: 54, san: "Nxb7", text: "28.Nxb7: the knight takes a pawn and heads for d6." },
      { ply: 80, san: "d5", key: true, text: "41.d5! The d-pawn opens the way for the queen." },
      { ply: 86, san: "Qf7", text: "44.Qf7 and Nepomniachtchi resigned: mate is coming." },
    ],
    featuredPly: 80,
  },
];

export const DING: Legend = {
  slug: "ding-liren",
  name: "Ding Liren",
  born: "1992",
  birthDate: "1992-10-24",
  nickname: "The first Chinese champion",
  photo: { src: "/assets/legends/ding-liren.webp", credit: "Photo: Stefan64 (CC BY-SA 3.0), 2024" },
  summary: "The seventeenth world champion and the first from China. He won the title in 2023 in a rapid tiebreak after a tense match.",
  description: "Ding Liren: the seventeenth world champion and the first from China, who won the title in a rapid tiebreak. His life story and 3 best games.",
  reign: [[2023, 2024]],
  facts: [
    { label: "Born", value: "24 October 1992, Wenzhou" },
    { label: "World champion", value: "2023-2024" },
    { label: "Peak rating", value: "2816 (2018)" },
    { label: "Unbeaten streak", value: "100 games" },
    { label: "Chinese champion", value: "Three times" },
    { label: "Lost the title to", value: "Gukesh, 2024" },
  ],
  sections: [
    {
      heading: "From Wenzhou",
      paragraphs: [
        "Ding Liren was born on 24 October 1992 in Wenzhou, China. At 16 he became the youngest Chinese champion and a grandmaster.",
        "He was the first Chinese player to reach a rating of 2800 and to play in the Candidates tournament.",
      ],
    },
    {
      heading: "Hard to beat",
      paragraphs: [
        "In 2017 and 2018 he played 100 classical games in a row without a loss.",
        "His style is calm and deep. He is strong in every phase of the game, but especially in long, complex middlegames.",
      ],
    },
    {
      heading: "World champion",
      paragraphs: [
        "In 2023 Magnus Carlsen gave up his title. Ding played Ian Nepomniachtchi in Astana, and the classical games ended level.",
        "He won the rapid tiebreak and became the seventeenth world champion, the first from China.",
      ],
    },
    {
      heading: "After the title",
      paragraphs: [
        "In 2024 he defended the title against the 18-year-old Gukesh in Singapore. The match was close to the end, but Ding lost the final game.",
      ],
    },
  ],
  games: GAMES,
};
