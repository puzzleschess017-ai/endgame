// Generated from verified game scores (src/legends: each score checked against a second database); notes are our own.
import type { Legend, LegendGame } from './types.ts';

const m = (moves: string): string[] => moves.split(' ');

const GAMES: LegendGame[] = [
  {
    slug: "gukesh-vs-sindarov-2026-game-12",
    white: "Gukesh Dommaraju",
    black: "Javokhir Sindarov",
    place: "Geneva 2026",
    year: 2026,
    event: "World Championship, game 12",
    result: "0-1",
    opening: "Petroff Defence",
    headline: "The queen sacrifice that decided the match",
    description: "Gukesh vs Sindarov, Geneva 2026, game 12: a queen sacrifice with check gives Sindarov a two-point lead with two games to go. With notes.",
    intro: [
      "With three games left, Sindarov led by one point. In game 12 he had Black.",
      "Both kings castled on the queenside, the pieces gathered in the centre, and Sindarov finished the game with a queen sacrifice.",
    ],
    moves: m("e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 Nc3 Nxc3 dxc3 Nc6 Be3 Bf5 Qd5 Qd7 O-O-O Be7 h4 a6 Kb1 h6 Re1 Be6 Qd2 O-O-O Nd4 Nxd4 Bxd4 Rhg8 c4 h5 b3 g6 f3 Rde8 Qf2 Kb8 Be2 Qd8 g4 Bf6 Bd3 Bd7 Reg1 Bc6 Rh3 Qe7 Kc1 Qe6 Kd2 Be5 c3 Bf4+ Kc2 Re7 Rhh1 Rge8 gxh5 gxh5 Rg7 Bd7 Qg2 c5 Bf2 Qe2+"),
    notes: [
      { ply: 25, san: "O-O-O", text: "13...O-O-O: both kings are on the queenside." },
      { ply: 40, san: "g4", text: "21.g4: White starts a pawn storm on the kingside." },
      { ply: 53, san: "Bf4+", text: "27...Bf4+: the bishop drives the white king." },
      { ply: 63, san: "c5", text: "32...c5: the bishop on d4 is pushed away." },
      { ply: 65, san: "Qe2+", key: true, text: "33...Qe2+!! The queen sacrifice. After the bishop takes it, the rook takes back with check and wins. Gukesh resigned." },
    ],
    featuredPly: 65,
  },
  {
    slug: "sindarov-vs-gukesh-2026-game-5",
    white: "Javokhir Sindarov",
    black: "Gukesh Dommaraju",
    place: "Geneva 2026",
    year: 2026,
    event: "World Championship, game 5",
    result: "1-0",
    opening: "Réti Opening",
    headline: "The pawn breakthrough",
    description: "Sindarov vs Gukesh, Geneva 2026, game 5: a calm opening and a rook ending, decided by a pawn breakthrough on the kingside. With notes.",
    intro: [
      "This was the first decisive game of the 2026 match.",
      "Sindarov turned a small advantage into a rook ending, and his kingside pawns broke through.",
    ],
    moves: m("Nf3 d5 g3 Nf6 Bg2 c5 O-O g6 d3 Bg7 Nbd2 O-O e4 Nc6 c3 dxe4 dxe4 Qc7 Qe2 Rd8 Nc4 b5 Bf4 Qb7 e5 Nd5 Ne3 Be6 Rfd1 Nxf4 gxf4 Bh6 Ng5 Bxg5 fxg5 Qb6 h4 c4 Nd5 Bxd5 Bxd5 e6 Bg2 Qc5 h5 Rac8 Bxc6 Qxc6 h6 Kf8 Kh2 Ke8 Qe3 a6 Kg3 Rd5 Rxd5 Qxd5 a4 Rd8 f3 Qd2 Qxd2 Rxd2 axb5 axb5 Ra8+ Ke7 Rh8 Rd8 Rxh7 Rb8 f4 Rd8 Rg7 Kf8 f5 gxf5 g6 fxg6 Rxg6 Kf7 Rf6+ Kg8 Rxe6 Rd2 Re7 Rxb2 e6 Re2 Rg7+ Kh8 e7"),
    notes: [
      { ply: 24, san: "e5", text: "13.e5: White takes space in the centre." },
      { ply: 48, san: "h6", text: "25.h6: the h-pawn is a thorn near the black king." },
      { ply: 70, san: "Rxh7", text: "36.Rxh7: the rook takes a pawn on the seventh rank." },
      { ply: 78, san: "g6", key: true, text: "40.g6! The breakthrough: one pawn will reach the end of the board." },
      { ply: 92, san: "e7", text: "47.e7 and Gukesh resigned: the pawn becomes a queen." },
    ],
    featuredPly: 78,
  },
  {
    slug: "sindarov-vs-caruana-2026",
    white: "Javokhir Sindarov",
    black: "Fabiano Caruana",
    place: "Cyprus 2026",
    year: 2026,
    event: "FIDE Candidates Tournament, round 4",
    result: "1-0",
    opening: "Queen's Gambit Accepted",
    headline: "Beating the favourite",
    description: "Sindarov vs Caruana, Candidates 2026: the young Uzbek beats one of the favourites with an open attack in the centre. With notes.",
    intro: [
      "At the 2026 Candidates, Fabiano Caruana was one of the favourites. Sindarov beat him in round four.",
      "The game opened up early, and the white pieces were faster.",
    ],
    moves: m("d4 d5 c4 e6 Nf3 dxc4 e3 Nf6 Bxc4 c5 O-O Nc6 Qe2 a6 Nc3 b5 Bd3 Bb7 a4 b4 Ne4 Na5 Nxf6+ gxf6 dxc5 Nb3 c6 Bxc6 Nd4 Nxd4 exd4 Rg8 g3 f5 Bc4 Rg4 Be3 Bd5 Rac1 Be7 Bxa6 Kf8 Bb5 Bf6 Rfd1 Kg7 Bc6 Ra5 Bxd5 Rxd5 Rc5 Rd7 d5 exd5 Qf3 Bxb2 Rcxd5 Rxd5 Rxd5 Qe8 Rxf5 Rg6 h4 Bc3 h5 Ra6 Qg4+ Kh8 Bd4+ f6 Rc5"),
    notes: [
      { ply: 24, san: "dxc5", text: "13.dxc5: White opens the centre while the black king is still there." },
      { ply: 40, san: "Bxa6", text: "21.Bxa6: the bishop takes a pawn, and the black king has to run." },
      { ply: 52, san: "d5", key: true, text: "27.d5! The pawn breaks open the centre." },
      { ply: 60, san: "Rxf5", text: "31.Rxf5: the rook takes a pawn near the black king." },
      { ply: 70, san: "Rc5", text: "36.Rc5 and Caruana resigned." },
    ],
    featuredPly: 52,
  },
];

export const SINDAROV: Legend = {
  slug: "javokhir-sindarov",
  name: "Javokhir Sindarov",
  born: "2005",
  birthDate: "2005-12-08",
  nickname: "The champion from Uzbekistan",
  photo: { src: "/assets/legends/javokhir-sindarov.webp", credit: "Photo: MiroJP (CC BY-SA 4.0), 2024" },
  summary: "The nineteenth world champion, the first from Uzbekistan. In 2026 he won the Candidates and then the title match against Gukesh, at 21.",
  description: "Javokhir Sindarov: the nineteenth world champion and the first from Uzbekistan, who won the title at 21. His life story and 3 best games with notes.",
  reign: [[2026, 2026]],
  facts: [
    { label: "Born", value: "8 December 2005, Tashkent" },
    { label: "World champion", value: "Since 2026" },
    { label: "Grandmaster at", value: "12" },
    { label: "World Cup winner", value: "2025" },
    { label: "Candidates winner", value: "2026" },
    { label: "Title won", value: "10 December 2026, Geneva" },
  ],
  sections: [
    {
      heading: "A prodigy from Tashkent",
      paragraphs: [
        "Javokhir Sindarov was born on 8 December 2005 in Tashkent, Uzbekistan. His grandfather taught him chess when he was four.",
        "He became a grandmaster in 2018, at 12, one of the youngest in history.",
      ],
    },
    {
      heading: "Olympiad gold and the World Cup",
      paragraphs: [
        "In 2022 he won the Chess Olympiad with the team of Uzbekistan. In 2025 he won the World Cup in Goa, the youngest winner of the event.",
      ],
    },
    {
      heading: "An unforgettable year",
      paragraphs: [
        "In 2026 he won the Candidates tournament in Cyprus with a round to spare and earned a match against Gukesh.",
        "The match in Geneva was the youngest title match ever. Sindarov won 7½ to 5½ with a game to spare and became the nineteenth world champion on 10 December 2026, days after his 21st birthday.",
        "He is the first undisputed world champion from Uzbekistan.",
      ],
    },
  ],
  games: GAMES,
};
