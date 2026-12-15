// Generated from verified game scores (src/legends: each score checked against a second database); notes are our own.
import type { Legend, LegendGame } from './types.ts';

const m = (moves: string): string[] => moves.split(' ');

const GAMES: LegendGame[] = [
  {
    slug: "petrosian-vs-spassky-1966",
    white: "Tigran Petrosian",
    black: "Boris Spassky",
    place: "Moscow 1966",
    year: 1966,
    event: "World Championship, game 10",
    result: "1-0",
    opening: "King's Indian Defence",
    headline: "Two exchange sacrifices and a queen",
    description: "Petrosian vs Spassky, Moscow 1966, game 10: an exchange sacrifice, a bishop check and a queen sacrifice that ends the game. With notes.",
    intro: [
      "Petrosian was known as a defender, but in this game from his title defence he attacked.",
      "He gave a rook for a knight, then a whole queen, and Spassky could not escape.",
    ],
    moves: m("Nf3 Nf6 g3 g6 c4 Bg7 Bg2 O-O O-O Nc6 Nc3 d6 d4 a6 d5 Na5 Nd2 c5 Qc2 e5 b3 Ng4 e4 f5 exf5 gxf5 Nd1 b5 f3 e4 Bb2 exf3 Bxf3 Bxb2 Qxb2 Ne5 Be2 f4 gxf4 Bh3 Ne3 Bxf1 Rxf1 Ng6 Bg4 Nxf4 Rxf4 Rxf4 Be6+ Rf7 Ne4 Qh4 Nxd6 Qg5+ Kh1 Ra7 Bxf7+ Rxf7 Qh8+"),
    notes: [
      { ply: 38, san: "gxf4", text: "20.gxf4: White accepts the pawn, and lines open on both sides." },
      { ply: 46, san: "Rxf4", key: true, text: "24.Rxf4! The exchange sacrifice. The white bishop gets the diagonal to the king." },
      { ply: 48, san: "Be6+", text: "25.Be6+: the bishop comes in with check." },
      { ply: 52, san: "Nxd6", text: "27.Nxd6: the knight joins the attack." },
      { ply: 58, san: "Qh8+", key: true, text: "30.Qh8+! A queen sacrifice: after ...Kxh8 the knight checks and wins everything. Spassky resigned." },
    ],
    featuredPly: 46,
  },
  {
    slug: "petrosian-vs-pachman-1961",
    white: "Tigran Petrosian",
    black: "Luděk Pachman",
    place: "Bled 1961",
    year: 1961,
    event: "Bled tournament",
    result: "1-0",
    opening: "King's Indian Attack",
    headline: "A queen sacrifice and a quiet bishop move",
    description: "Petrosian vs Pachman, Bled 1961: a queen sacrifice draws the king forward, and a quiet bishop move leaves no escape. With notes.",
    intro: [
      "Petrosian rarely played brilliant combinations, but when he did, they were perfect.",
      "In this short game he gave up his queen to pull the black king out, and then a quiet move ended it.",
    ],
    moves: m("Nf3 c5 g3 Nc6 Bg2 g6 O-O Bg7 d3 e6 e4 Nge7 Re1 O-O e5 d6 exd6 Qxd6 Nbd2 Qc7 Nb3 Nd4 Bf4 Qb6 Ne5 Nxb3 Nc4 Qb5 axb3 a5 Bd6 Bf6 Qf3 Kg7 Re4 Rd8 Qxf6+ Kxf6 Be5+ Kg5 Bg7"),
    notes: [
      { ply: 14, san: "e5", text: "8.e5: White grabs space in the centre." },
      { ply: 24, san: "Ne5", text: "13.Ne5: the knight lands on a strong square." },
      { ply: 36, san: "Qxf6+", key: true, text: "19.Qxf6+!! The queen sacrifice. The king has to take it." },
      { ply: 38, san: "Be5+", text: "20.Be5+: the king is driven forward." },
      { ply: 40, san: "Bg7", key: true, text: "21.Bg7! A quiet move, and mate can not be stopped. Pachman resigned." },
    ],
    featuredPly: 36,
  },
  {
    slug: "botvinnik-vs-petrosian-1963",
    white: "Mikhail Botvinnik",
    black: "Tigran Petrosian",
    place: "Moscow 1963",
    year: 1963,
    event: "World Championship",
    result: "0-1",
    opening: "Queen's Gambit Declined",
    headline: "A long ending that turned the match",
    description: "Botvinnik vs Petrosian, Moscow 1963: Petrosian squeezes the world champion in a long ending with two knights. A game from the title match.",
    intro: [
      "In 1963 Petrosian took the title from Botvinnik. This game shows how he did it: slowly, without risk.",
      "The queens came off early, and Petrosian outplayed the champion in a long ending.",
    ],
    moves: m("d4 d5 c4 e6 Nc3 Be7 cxd5 exd5 Bf4 c6 e3 Bf5 g4 Be6 h3 Nf6 Nf3 Nbd7 Bd3 Nb6 Qc2 Nc4 Kf1 Nd6 Nd2 Qc8 Kg2 Nd7 f3 g6 Rac1 Nb6 b3 Qd7 Ne2 Ndc8 a4 a5 Bg3 Bd6 Nf4 Ne7 Nf1 h5 Be2 h4 Bh2 g5 Nd3 Qc7 Qd2 Nd7 Bg1 Ng6 Bh2 Ne7 Bd1 b6 Kg1 f6 e4 Bxh2+ Qxh2 Qxh2+ Rxh2 Rd8 Kf2 Kf7 Ke3 Rhe8 Rd2 Kg7 Kf2 dxe4 fxe4 Nf8 Ne1 Nfg6 Ng2 Rd7 Bc2 Bf7 Nfe3 c5 d5 Ne5 Rf1 Bg6 Ke1 Nc8 Rdf2 Rf7 Kd2 Nd6 Nf5+ Bxf5 exf5 c4 Rb1 b5 b4 c3+ Kxc3 Rc7+ Kd2 Nec4+ Kd1 Na3 Rb2 Ndc4 Ra2 axb4 axb5 Nxb5 Ra6 Nc3+ Kc1 Nxd5 Ba4 Rec8 Ne1 Nf4"),
    notes: [
      { ply: 61, san: "Bxh2+", text: "31...Bxh2+: the bishops come off, and soon the queens too." },
      { ply: 73, san: "dxe4", text: "37...dxe4: Black opens the position for his pieces." },
      { ply: 97, san: "c4", text: "49...c4: the black pawn moves forward on the queenside." },
      { ply: 101, san: "c3+", key: true, text: "51...c3+! A pawn sacrifice that lets the knights into White's camp." },
      { ply: 117, san: "Nxd5", text: "59...Nxd5: the knights win the d-pawn." },
      { ply: 121, san: "Nf4", text: "61...Nf4 and Botvinnik resigned." },
    ],
    featuredPly: 101,
  },
];

export const PETROSIAN: Legend = {
  slug: "tigran-petrosian",
  name: "Tigran Petrosian",
  born: "1929",
  died: "1984",
  birthDate: "1929-06-17",
  deathDate: "1984-08-13",
  nickname: "Iron Tigran",
  photo: { src: "/assets/legends/tigran-petrosian.webp", credit: "Photo: unknown author (public domain), 1975" },
  summary: "The ninth world champion, the hardest player in history to beat. He stopped danger before it came and was a master of the exchange sacrifice.",
  description: "Tigran Petrosian: the ninth world champion, the master of defence and the exchange sacrifice. His life story and 3 best games with notes.",
  reign: [[1963, 1969]],
  facts: [
    { label: "Born", value: "17 June 1929, Tbilisi" },
    { label: "World champion", value: "1963-1969" },
    { label: "Nickname", value: "Iron Tigran" },
    { label: "Known for", value: "Prophylaxis" },
    { label: "Title matches", value: "Three" },
    { label: "Died", value: "13 August 1984, Moscow" },
  ],
  sections: [
    {
      heading: "A hard childhood",
      paragraphs: [
        "Tigran Petrosian was born on 17 June 1929 in Tbilisi, Georgia, to an Armenian family. He lost both parents young and worked as a street sweeper to live.",
        "Chess gave him a way out. He studied the books of Aron Nimzowitsch, which shaped his whole style.",
      ],
    },
    {
      heading: "Danger stopped early",
      paragraphs: [
        "Petrosian saw the threats of his opponent long before they came. He stopped them in advance, a method called prophylaxis.",
        "He often gave a rook for a minor piece to get safe squares for his pieces. His exchange sacrifices became famous.",
      ],
    },
    {
      heading: "World champion",
      paragraphs: [
        "In 1963 he beat Mikhail Botvinnik and became world champion. In 1966 he defended the title against Boris Spassky, the first champion to win a title match since Alekhine.",
        "In 1969 Spassky came back and won the return match.",
      ],
    },
    {
      heading: "Later years",
      paragraphs: [
        "Petrosian stayed among the best players in the world and played in the Candidates many more times.",
        "He died on 13 August 1984 in Moscow.",
      ],
    },
  ],
  games: GAMES,
};
