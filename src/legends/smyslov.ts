// Generated from verified game scores (src/legends: each score checked against a second database); notes are our own.
import type { Legend, LegendGame } from './types.ts';

const m = (moves: string): string[] => moves.split(' ');

const GAMES: LegendGame[] = [
  {
    slug: "smyslov-vs-botvinnik-1957",
    white: "Vasily Smyslov",
    black: "Mikhail Botvinnik",
    place: "Moscow 1957",
    year: 1957,
    event: "World Championship",
    result: "1-0",
    opening: "Grünfeld Defence",
    headline: "An exchange given for a passed pawn",
    description: "Smyslov vs Botvinnik, Moscow 1957: an exchange sacrifice that gives White a passed pawn and a better ending. A game from the title match. With notes.",
    intro: [
      "In 1957 Smyslov finally beat Botvinnik in a match and became world champion. This game from that match shows his clear style.",
      "He gave material at the right moment, and the passed pawn on the queenside did the rest.",
    ],
    moves: m("d4 Nf6 c4 g6 Nc3 d5 Nf3 Bg7 Qb3 dxc4 Qxc4 O-O e4 Bg4 Be3 Nfd7 O-O-O Nc6 h3 Bxf3 gxf3 Nb6 Qc5 f5 Ne2 Qd6 e5 Qxc5+ dxc5 Nc4 f4 Rfd8 Bg2 Nxe3 fxe3 Nb4 Bxb7 Rab8 c6 Kf7 Nd4 e6 Nb5 Nd5 Rxd5 exd5 Nxc7 Rdc8 Bxc8 Rxc8 Nxd5 Rxc6+ Kd2 Ke6 Nc3"),
    notes: [
      { ply: 16, san: "O-O-O", text: "9.O-O-O: White castles on the queenside and gets ready to push in the centre." },
      { ply: 26, san: "e5", text: "14.e5: White gains space, and the queens come off." },
      { ply: 38, san: "c6", text: "20.c6: a passed pawn appears deep in Black's camp." },
      { ply: 44, san: "Rxd5", key: true, text: "23.Rxd5! An exchange sacrifice that keeps the passed pawn alive." },
      { ply: 48, san: "Bxc8", text: "25.Bxc8: White wins back more than he gave." },
      { ply: 54, san: "Nc3", text: "28.Nc3 and Botvinnik resigned: White is ahead in material, and the ending is hopeless for Black." },
    ],
    featuredPly: 44,
  },
  {
    slug: "botvinnik-vs-smyslov-1957",
    white: "Mikhail Botvinnik",
    black: "Vasily Smyslov",
    place: "Moscow 1957",
    year: 1957,
    event: "World Championship, game 1",
    result: "0-1",
    opening: "English Opening",
    headline: "A winning start to the match",
    description: "Botvinnik vs Smyslov, Moscow 1957, game 1: Smyslov wins the first game of the match with Black, using his queenside pawns. With notes.",
    intro: [
      "The first game of a match sets the tone. Smyslov won it with Black.",
      "He took the open file on the queenside, traded the right pieces and let his pawns do the work.",
    ],
    moves: m("c4 Nf6 Nc3 g6 g3 Bg7 Bg2 O-O e4 c5 Nge2 Nc6 O-O d6 a3 Bd7 h3 Ne8 d3 Nc7 Rb1 Rb8 Be3 b5 cxb5 Nxb5 Nxb5 Rxb5 d4 Qc8 dxc5 dxc5 Kh2 Rd8 Qc1 Nd4 Nc3 Rb7 f4 Bc6 Rf2 a5 Qf1 Nb5 e5 Nxc3 bxc3 Bxg2 Rxg2 Rxb1 Qxb1 Qc6 Rd2 Rxd2+ Bxd2 c4 Be3 f6 Bd4 Kf7 Qd1 a4 Qe2 Qd5 Kg1 Bf8 f5 fxe5 fxg6+ hxg6 Bxe5 e6 Qf2+ Ke8 Qf6 Bxa3 Qxg6+ Kd7 Qh7+ Be7 Bf6"),
    notes: [
      { ply: 23, san: "b5", text: "12...b5: Black opens the queenside, where he is stronger." },
      { ply: 49, san: "Rxb1", text: "25...Rxb1: the exchanges leave Black with the better pawns." },
      { ply: 55, san: "c4", text: "28...c4: Black fixes the white pawn on c3 and gains space." },
      { ply: 67, san: "fxe5", text: "34...fxe5: Black wins a pawn in the centre." },
      { ply: 75, san: "Bxa3", key: true, text: "38...Bxa3! Black takes the a-pawn, and his own a-pawn is now free to run." },
      { ply: 80, san: "Bf6", text: "41.Bf6: White's checks are over, Black's passed pawns are too strong, and Botvinnik resigned." },
    ],
    featuredPly: 75,
  },
  {
    slug: "smyslov-vs-botvinnik-1954",
    white: "Vasily Smyslov",
    black: "Mikhail Botvinnik",
    place: "Moscow 1954",
    year: 1954,
    event: "World Championship, game 9",
    result: "1-0",
    opening: "French Defence, Winawer",
    headline: "The queen given for a rook",
    description: "Smyslov vs Botvinnik, Moscow 1954, game 9: a sharp French where Smyslov gives his queen for a rook and wins with his h-pawn. With notes.",
    intro: [
      "In their first match Smyslov met Botvinnik's favourite French Defence head on.",
      "The game became wild: both sides took pawns, and Smyslov gave his queen to break into Black's position.",
    ],
    moves: m("e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Ba5 b4 cxd4 Qg4 Ne7 bxa5 dxc3 Qxg7 Rg8 Qxh7 Nd7 Nf3 Nf8 Qd3 Qxa5 h4 Bd7 Bg5 Rc8 Nd4 Nf5 Rb1 Rc4 Nxf5 exf5 Rxb7 Re4+ Qxe4 dxe4 Rb8+ Bc8 Bb5+ Qxb5 Rxb5 Ne6 Bf6 Rxg2 h5 Ba6 h6"),
    notes: [
      { ply: 16, san: "Qxg7", text: "9.Qxg7: the queen grabs the kingside pawns." },
      { ply: 34, san: "Rxb7", text: "18.Rxb7: the rook goes to the seventh rank." },
      { ply: 36, san: "Qxe4", key: true, text: "19.Qxe4! White gives the queen for a rook, and the black queen has to come back for it." },
      { ply: 40, san: "Bb5+", text: "21.Bb5+! The bishop check pulls the black queen away, and the rook takes it." },
      { ply: 48, san: "h6", text: "25.h6 and Botvinnik resigned: the h-pawn can not be stopped." },
    ],
    featuredPly: 36,
  },
];

export const SMYSLOV: Legend = {
  slug: "vasily-smyslov",
  name: "Vasily Smyslov",
  born: "1921",
  died: "2010",
  birthDate: "1921-03-24",
  deathDate: "2010-03-27",
  nickname: "The hand of harmony",
  photo: { src: "/assets/legends/vasily-smyslov.webp", credit: "Photo: Koen Suyk / Anefo, Nationaal Archief (CC0), 1977" },
  summary: "The seventh world champion, known for simple, harmonious moves and great endgames. He also sang opera, and played in a title qualifier at 63.",
  description: "Vasily Smyslov: the seventh world champion, a master of harmony and endgames who also sang opera. His life story and 3 best games with notes.",
  reign: [[1957, 1958]],
  facts: [
    { label: "Born", value: "24 March 1921, Moscow" },
    { label: "World champion", value: "1957-1958" },
    { label: "Matches with Botvinnik", value: "Three" },
    { label: "Candidates final", value: "1984, at 63" },
    { label: "Other talent", value: "Opera singer" },
    { label: "Died", value: "27 March 2010, Moscow" },
  ],
  sections: [
    {
      heading: "A Moscow childhood",
      paragraphs: [
        "Vasily Smyslov was born on 24 March 1921 in Moscow. His father taught him chess and left him a library of chess books.",
        "He was among the best players in the Soviet Union while still young, and he finished second in the 1948 world championship tournament.",
      ],
    },
    {
      heading: "Three matches with Botvinnik",
      paragraphs: [
        "Smyslov played Mikhail Botvinnik for the title three years in a row. In 1954 the match was drawn, and Botvinnik kept the title.",
        "In 1957 Smyslov won and became world champion. A year later Botvinnik won the return match.",
      ],
    },
    {
      heading: "Chess and music",
      paragraphs: [
        "Smyslov had a fine baritone voice and once tried out for the Bolshoi Theatre. He liked to say that chess and music both need harmony.",
        "His style was clear and natural. He put his pieces on good squares and was one of the best endgame players ever.",
      ],
    },
    {
      heading: "A long career",
      paragraphs: [
        "Smyslov kept playing at the top for decades. In 1984, at 63, he reached the final of the Candidates and lost only to the young Garry Kasparov.",
        "He died on 27 March 2010 in Moscow.",
      ],
    },
  ],
  games: GAMES,
};
