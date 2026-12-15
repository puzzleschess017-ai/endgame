// Generated from verified game scores (src/legends: each score checked against a second database); notes are our own.
import type { Legend, LegendGame } from './types.ts';

const m = (moves: string): string[] => moves.split(' ');

const GAMES: LegendGame[] = [
  {
    slug: "euwe-vs-alekhine-1935",
    white: "Max Euwe",
    black: "Alexander Alekhine",
    place: "Zandvoort 1935",
    year: 1935,
    event: "World Championship, game 26",
    result: "1-0",
    opening: "Dutch Defence",
    headline: "The Pearl of Zandvoort",
    description: "Euwe vs Alekhine, Zandvoort 1935, game 26: a knight sacrifice and a wall of pawns that rolls to the seventh rank. With notes.",
    intro: [
      "The match was close, and the 26th game was played in the seaside town of Zandvoort.",
      "Euwe gave up a knight for three pawns, and those pawns decided the game. It is still called the Pearl of Zandvoort.",
    ],
    moves: m("d4 e6 c4 f5 g3 Bb4+ Bd2 Be7 Bg2 Nf6 Nc3 O-O Nf3 Ne4 O-O b6 Qc2 Bb7 Ne5 Nxc3 Bxc3 Bxg2 Kxg2 Qc8 d5 d6 Nd3 e5 Kh1 c6 Qb3 Kh8 f4 e4 Nb4 c5 Nc2 Nd7 Ne3 Bf6 Nxf5 Bxc3 Nxd6 Qb8 Nxe4 Bf6 Nd2 g5 e4 gxf4 gxf4 Bd4 e5 Qe8 e6 Rg8 Nf3 Qg6 Rg1 Bxg1 Rxg1 Qf6 Ng5 Rg7 exd7 Rxd7 Qe3 Re7 Ne6 Rf8 Qe5 Qxe5 fxe5 Rf5 Re1 h6 Nd8 Rf2 e6 Rd2 Nc6 Re8 e7 b5 Nd8 Kg7 Nb7 Kf6 Re6+ Kg5 Nd6 Rxe7 Ne4+"),
    notes: [
      { ply: 24, san: "d5", text: "13.d5: White takes space in the centre." },
      { ply: 40, san: "Nxf5", key: true, text: "21.Nxf5! A knight sacrifice. White will get three pawns for it." },
      { ply: 44, san: "Nxe4", text: "23.Nxe4: the knight has taken three pawns and comes back to safety." },
      { ply: 52, san: "e5", text: "27.e5: the centre pawns start to roll." },
      { ply: 58, san: "Rg1", text: "30.Rg1: White gives the exchange to keep the attack and the passed pawns." },
      { ply: 82, san: "e7", text: "42.e7: the pawn reaches the seventh rank." },
      { ply: 92, san: "Ne4+", text: "47.Ne4+ and Alekhine resigned." },
    ],
    featuredPly: 40,
  },
  {
    slug: "euwe-vs-alekhine-1935-game-20",
    white: "Max Euwe",
    black: "Alexander Alekhine",
    place: "Netherlands 1935",
    year: 1935,
    event: "World Championship, game 20",
    result: "1-0",
    opening: "Slav Defence",
    headline: "A combination that leaves a better ending",
    description: "Euwe vs Alekhine, 1935, game 20: a knight sacrifice leads to an ending with a strong bishop, which Euwe plays like a teacher. With notes.",
    intro: [
      "Euwe was famous for his clear, logical style. Here he calculates a combination that does not mate, but leaves a better ending.",
      "The rest is a lesson in using a bishop against a bishop of the other colour.",
    ],
    moves: m("d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 Ne5 Nbd7 Nxc4 Qc7 g3 e5 dxe5 Nxe5 Bf4 Nfd7 Bg2 f6 O-O Rd8 Qc1 Qb8 Ne4 Be7 Qc3 O-O Rad1 Be6 Nxe5 Nxe5 Ng5 fxg5 Bxe5 Bf6 Bxb8 Bxc3 Bd6 Rf7 bxc3 Rfd7 Rb1 Rxd6 Rxb7 R8d7 Rxd7 Bxd7 Be4 c5 c4 Bxa4 Bd5+ Kf8 Ra1 Ra6 Ra2 Ke7 f4 gxf4 gxf4 Kf6 e4 g5 f5 h5 h4 gxh4 Kh2 Kg5 Kh3 Ra5 Bb7 Kf6 Bd5 Kg5 Bb7 Kf6 Bc8"),
    notes: [
      { ply: 32, san: "Nxe5", text: "17.Nxe5: White starts the exchanges." },
      { ply: 34, san: "Ng5", key: true, text: "18.Ng5! The knight offers itself to open the diagonal of the bishop." },
      { ply: 38, san: "Bxb8", text: "20.Bxb8: after the exchanges, Euwe comes out with the more active pieces." },
      { ply: 46, san: "Rxb7", text: "24.Rxb7: the rook takes a pawn on the seventh rank." },
      { ply: 66, san: "f5", text: "34.f5: the passed pawns on the kingside start to move." },
      { ply: 80, san: "Bc8", text: "41.Bc8 and Alekhine resigned." },
    ],
    featuredPly: 34,
  },
  {
    slug: "euwe-vs-alekhine-1935-game-10",
    white: "Max Euwe",
    black: "Alexander Alekhine",
    place: "Netherlands 1935",
    year: 1935,
    event: "World Championship, game 10",
    result: "1-0",
    opening: "Semi-Slav Defence",
    headline: "Space on the queenside, a breakthrough in the centre",
    description: "Euwe vs Alekhine, 1935, game 10: Euwe takes space on the queenside, survives the attack and breaks through in the centre. With notes.",
    intro: [
      "Alekhine was famous for his attacks, and in this game he went straight for the white king.",
      "Euwe defended calmly, kept his space on the queenside and broke through at the right moment.",
    ],
    moves: m("d4 d5 c4 c6 Nf3 Nf6 e3 e6 Nc3 a6 c5 Nbd7 b4 a5 b5 Ne4 Nxe4 dxe4 Nd2 f5 f3 Qh4+ g3 Qh6 Qe2 Be7 Bg2 O-O O-O Nf6 Nc4 Bd8 fxe4 fxe4 Nd6 Qg6 b6 Be7 Nc4 Qg5 Bd2 e5 Nxe5 Be6 Rf4 Qh6 a3 g5 Rf2 Qg7 Raf1 h5 Kh1 Qh7 Bc3 h4 gxh4 Qxh4 Ng6 Qh7 Nxf8 Rxf8 d5 Nxd5 Rxf8+ Bxf8 Bd4 Be7 Qf2 Qh4 Qxh4 gxh4 Bxe4 Bd8 Bf5 Bxf5 Rxf5 Ne7 Rf6 Nc8 Rxc6"),
    notes: [
      { ply: 10, san: "c5", text: "6.c5: White takes space on the queenside." },
      { ply: 21, san: "Qh4+", text: "11...Qh4+: Alekhine goes for the king." },
      { ply: 34, san: "Nd6", text: "18.Nd6: the knight lands on a strong square in Black's camp." },
      { ply: 60, san: "Nxf8", text: "31.Nxf8: White wins the exchange." },
      { ply: 62, san: "d5", key: true, text: "32.d5! The breakthrough in the centre." },
      { ply: 80, san: "Rxc6", text: "41.Rxc6 and Alekhine resigned." },
    ],
    featuredPly: 62,
  },
];

export const EUWE: Legend = {
  slug: "max-euwe",
  name: "Max Euwe",
  born: "1901",
  died: "1981",
  birthDate: "1901-05-20",
  deathDate: "1981-11-26",
  nickname: "The teacher who beat Alekhine",
  photo: { src: "/assets/legends/max-euwe.webp", credit: "Photo: Hans van Dijk / Anefo, Nationaal Archief (CC0), 1979" },
  summary: "The fifth world champion, a mathematics teacher who beat Alekhine in 1935. Later, as FIDE president, he led world chess for eight years.",
  description: "Max Euwe: the fifth world champion, a mathematics teacher who beat Alekhine and later led FIDE. His life story and 3 best games with notes.",
  reign: [[1935, 1937]],
  facts: [
    { label: "Born", value: "20 May 1901, Amsterdam" },
    { label: "World champion", value: "1935-1937" },
    { label: "Profession", value: "Mathematics teacher" },
    { label: "Amateur world champion", value: "1928" },
    { label: "FIDE president", value: "1970-1978" },
    { label: "Died", value: "26 November 1981, Amsterdam" },
  ],
  sections: [
    {
      heading: "A Dutch amateur",
      paragraphs: [
        "Max Euwe was born on 20 May 1901 near Amsterdam. He won the Dutch championship many times and became amateur world champion in 1928.",
        "He never lived from chess alone. He studied mathematics, earned a doctorate and taught at a girls' school in Amsterdam.",
      ],
    },
    {
      heading: "The match of 1935",
      paragraphs: [
        "In 1935 Euwe challenged Alexander Alekhine. Few people gave him a chance, but he won the match 15½ to 14½ and became world champion.",
        "The 26th game, won with a knight sacrifice, became known as the Pearl of Zandvoort.",
      ],
    },
    {
      heading: "Losing the title",
      paragraphs: [
        "Euwe gave Alekhine a return match in 1937 and lost it clearly. He remained one of the best players in the world for years.",
        "He wrote many books on chess, and his clear, scientific style made him a great teacher.",
      ],
    },
    {
      heading: "President of FIDE",
      paragraphs: [
        "From 1970 to 1978 Euwe was president of FIDE. He helped the 1972 match between Fischer and Spassky to take place.",
        "He died on 26 November 1981 in Amsterdam.",
      ],
    },
  ],
  games: GAMES,
};
