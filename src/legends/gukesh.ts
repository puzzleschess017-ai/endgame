// Generated from verified game scores (src/legends: each score checked against a second database); notes are our own.
import type { Legend, LegendGame } from './types.ts';

const m = (moves: string): string[] => moves.split(' ');

const GAMES: LegendGame[] = [
  {
    slug: "ding-vs-gukesh-2024-game-14",
    white: "Ding Liren",
    black: "Gukesh Dommaraju",
    place: "Singapore 2024",
    year: 2024,
    event: "World Championship, game 14",
    result: "0-1",
    opening: "Réti Opening",
    headline: "The last game, the youngest champion",
    description: "Ding vs Gukesh, Singapore 2024, game 14: a drawn ending, one mistake, and Gukesh becomes world champion at 18. With notes.",
    intro: [
      "Before the last game the match was level. A draw would have sent it to a tiebreak.",
      "Gukesh kept pressing in an ending that looked drawn. Near the end, Ding made a mistake, and Gukesh became the youngest world champion.",
    ],
    moves: m("Nf3 d5 g3 c5 Bg2 Nc6 d4 e6 O-O cxd4 Nxd4 Nge7 c4 Nxd4 Qxd4 Nc6 Qd1 d4 e3 Bc5 exd4 Bxd4 Nc3 O-O Nb5 Bb6 b3 a6 Nc3 Bd4 Bb2 e5 Qd2 Be6 Nd5 b5 cxb5 axb5 Nf4 exf4 Bxc6 Bxb2 Qxb2 Rb8 Rfd1 Qb6 Bf3 fxg3 hxg3 b4 a4 bxa3 Rxa3 g6 Qd4 Qb5 b4 Qxb4 Qxb4 Rxb4 Ra8 Rxa8 Bxa8 g5 Bd5 Bf5 Rc1 Kg7 Rc7 Bg6 Rc4 Rb1+ Kg2 Re1 Rb4 h5 Ra4 Re5 Bf3 Kh6 Kg1 Re6 Rc4 g4 Bd5 Rd6 Bb7 Kg5 f3 f5 fxg4 hxg4 Rb4 Bf7 Kf2 Rd2+ Kg1 Kf6 Rb6+ Kg5 Rb4 Be6 Ra4 Rb2 Ba8 Kf6 Rf4 Ke5 Rf2 Rxf2 Kxf2 Bd5 Bxd5 Kxd5 Ke3 Ke5"),
    notes: [
      { ply: 38, san: "Nf4", text: "20.Nf4: White gives a knight and wins a piece back at once on c6." },
      { ply: 56, san: "b4", text: "29.b4: the queens come off, and an ending with rook and bishop on each side is left." },
      { ply: 83, san: "g4", text: "42...g4: Black keeps pushing in an ending that should be a draw." },
      { ply: 108, san: "Rf2", text: "55.Rf2? The mistake. After the rooks come off, the pawn ending is lost." },
      { ply: 111, san: "Bd5", key: true, text: "56...Bd5! The bishops come off too, and the black king walks in." },
      { ply: 115, san: "Ke5", text: "58...Ke5 and Ding resigned. Gukesh was world champion at 18." },
    ],
    featuredPly: 111,
  },
  {
    slug: "gukesh-vs-ding-2024-game-3",
    white: "Gukesh Dommaraju",
    black: "Ding Liren",
    place: "Singapore 2024",
    year: 2024,
    event: "World Championship, game 3",
    result: "1-0",
    opening: "Queen's Gambit Declined",
    headline: "The first win of the match",
    description: "Gukesh vs Ding, Singapore 2024, game 3: an early queen trade, a pawn storm and Gukesh's first win in a title match. With notes.",
    intro: [
      "Gukesh lost the first game of the match. In the third, he hit back.",
      "The queens came off early, but Gukesh found a way to play for a win with his kingside pawns.",
    ],
    moves: m("d4 Nf6 Nf3 d5 c4 e6 cxd5 exd5 Nc3 c6 Qc2 g6 h3 Bf5 Qb3 Qb6 g4 Qxb3 axb3 Bc2 Bf4 h5 Rg1 hxg4 hxg4 Nbd7 Nd2 Rg8 g5 Nh5 Bh2 Rh8 f3 Ng7 Bg3 Rh5 e4 dxe4 fxe4 Ne6 Rc1 Nxd4 Bf2 Bg7 Ne2 Nxb3 Rxc2 Nxd2 Kxd2 Ne5 Nd4 Rd8 Ke2 Rh2 Bg2 a6 b3 Rd7 Rcc1 Ke7 Rcd1 Ke8 Bg3 Rh5 Nf3 Nxf3 Kxf3 Bd4 Rh1 Rxg5 Bh3 f5 Bf4 Rh5"),
    notes: [
      { ply: 16, san: "g4", text: "9.g4: White pushes the kingside pawns even without queens." },
      { ply: 28, san: "g5", text: "15.g5: the pawn drives the black knight back." },
      { ply: 41, san: "Nxd4", text: "21...Nxd4: Black grabs a pawn, but his pieces get loose." },
      { ply: 42, san: "Bf2", key: true, text: "22.Bf2! A calm regrouping: the black knight is short of squares, and the white pieces come to life." },
      { ply: 66, san: "Kxf3", text: "34.Kxf3: White is ahead, and the black pawns are weak. Ding resigned a few moves later." },
    ],
    featuredPly: 42,
  },
  {
    slug: "gukesh-vs-ding-2024-game-11",
    white: "Gukesh Dommaraju",
    black: "Ding Liren",
    place: "Singapore 2024",
    year: 2024,
    event: "World Championship, game 11",
    result: "1-0",
    opening: "Réti Opening",
    headline: "Pressure that paid off",
    description: "Gukesh vs Ding, Singapore 2024, game 11: long pressure on the queenside, one slip, and Gukesh takes the lead in the match. With notes.",
    intro: [
      "After ten games the match was level. Gukesh kept up the pressure with White.",
      "Ding was short of time, and one mistake cost him a piece.",
    ],
    moves: m("Nf3 d5 c4 d4 b4 c5 e3 Nf6 a3 Bg4 exd4 cxd4 h3 Bxf3 Qxf3 Qc7 d3 a5 b5 Nbd7 g3 Nc5 Bg2 Nfd7 O-O Ne5 Qf4 Rd8 Rd1 g6 a4 h5 b6 Qd6 Ba3 Bh6 Bxc5 Qxc5 Qe4 Nc6 Na3 Rd7 Nc2 Qxb6 Rab1 Qc7 Rb5 O-O Na1 Rb8 Nb3 e6 Nc5 Re7 Rdb1 Qc8 Qxc6"),
    notes: [
      { ply: 4, san: "b4", text: "3.b4: White takes space on the queenside." },
      { ply: 32, san: "b6", text: "17.b6: the pawn goes deep into Black's camp." },
      { ply: 46, san: "Rb5", text: "24.Rb5: the rook joins the pressure on the b-file." },
      { ply: 55, san: "Qc8", text: "28...Qc8? The mistake: the knight on c6 is left without defence." },
      { ply: 56, san: "Qxc6", key: true, text: "29.Qxc6! White wins a piece, and Ding resigned." },
    ],
    featuredPly: 56,
  },
];

export const GUKESH: Legend = {
  slug: "gukesh-dommaraju",
  name: "Gukesh Dommaraju",
  born: "2006",
  birthDate: "2006-05-29",
  nickname: "The youngest champion",
  photo: { src: "/assets/legends/gukesh-dommaraju.webp", credit: "Photo: Frans Peeters (CC BY-SA 2.0), 2023" },
  summary: "The eighteenth world champion, who won the title at 18, the youngest ever. He beat Ding Liren in Singapore in the last game of the match.",
  description: "Gukesh Dommaraju: the eighteenth world champion, who won the title at 18, the youngest in history. His life story and 3 best games with notes.",
  reign: [[2024, 2026]],
  facts: [
    { label: "Born", value: "29 May 2006, Chennai" },
    { label: "World champion", value: "2024-2026" },
    { label: "Grandmaster at", value: "12" },
    { label: "Candidates winner", value: "2024, at 17" },
    { label: "Champion at", value: "18, the youngest ever" },
    { label: "Lost the title to", value: "Sindarov, 2026" },
  ],
  sections: [
    {
      heading: "A boy from Chennai",
      paragraphs: [
        "Gukesh Dommaraju was born on 29 May 2006 in Chennai, India, the city of Viswanathan Anand. His father is a surgeon and his mother a microbiologist.",
        "He became a grandmaster at 12, one of the youngest in history.",
      ],
    },
    {
      heading: "The fastest rise",
      paragraphs: [
        "In 2023 he became India's number one, ending Anand's 37 years at the top. In 2024, at 17, he won the Candidates tournament in Toronto.",
      ],
    },
    {
      heading: "The youngest world champion",
      paragraphs: [
        "In Singapore in 2024 he played Ding Liren for the title. The match was level before the last game, and Ding made a mistake in a drawn ending.",
        "Gukesh won and became world champion at 18, the youngest in history.",
      ],
    },
    {
      heading: "The match of 2026",
      paragraphs: [
        "In 2026 he defended the title against Javokhir Sindarov in Geneva, the youngest title match ever. Sindarov won, and Gukesh lost the title.",
      ],
    },
  ],
  games: GAMES,
};
