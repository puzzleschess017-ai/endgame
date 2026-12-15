// Generated from verified game scores (src/legends: each score checked against a second database); notes are our own.
import type { Legend, LegendGame } from './types.ts';

const m = (moves: string): string[] => moves.split(' ');

const GAMES: LegendGame[] = [
  {
    slug: "spassky-vs-bronstein-1960",
    white: "Boris Spassky",
    black: "David Bronstein",
    place: "Leningrad 1960",
    year: 1960,
    event: "USSR Championship",
    result: "1-0",
    opening: "King's Gambit",
    headline: "The King's Gambit from the cinema",
    description: "Spassky vs Bronstein, Leningrad 1960: a King's Gambit where Spassky lets Black promote with check and still wins. It later appeared in a film.",
    intro: [
      "This game was so beautiful that a version of it appeared in the James Bond film From Russia with Love.",
      "Spassky played the old King's Gambit, let Black make a new queen, and still won the attack.",
    ],
    moves: m("e4 e5 f4 exf4 Nf3 d5 exd5 Bd6 Nc3 Ne7 d4 O-O Bd3 Nd7 O-O h6 Ne4 Nxd5 c4 Ne3 Bxe3 fxe3 c5 Be7 Bc2 Re8 Qd3 e2 Nd6 Nf8 Nxf7 exf1=Q+ Rxf1 Bf5 Qxf5 Qd7 Qf4 Bf6 N3e5 Qe7 Bb3 Bxe5 Nxe5+ Kh7 Qe4+"),
    notes: [
      { ply: 16, san: "Ne4", text: "9.Ne4: the knight heads for the kingside." },
      { ply: 28, san: "Nd6", key: true, text: "15.Nd6!! White ignores the pawn on e2 and attacks." },
      { ply: 30, san: "Nxf7", text: "16.Nxf7: the knight takes on f7 next to the black king." },
      { ply: 32, san: "Rxf1", text: "17.Rxf1: Black has a new queen for a moment, but White takes it back at once." },
      { ply: 34, san: "Qxf5", text: "18.Qxf5: the queen joins the attack." },
      { ply: 44, san: "Qe4+", text: "23.Qe4+ and Bronstein resigned." },
    ],
    featuredPly: 28,
  },
  {
    slug: "spassky-vs-petrosian-1969",
    white: "Boris Spassky",
    black: "Tigran Petrosian",
    place: "Moscow 1969",
    year: 1969,
    event: "World Championship, game 19",
    result: "1-0",
    opening: "Sicilian Defence, Najdorf",
    headline: "Attack against the great defender",
    description: "Spassky vs Petrosian, Moscow 1969, game 19: a pawn sacrifice and a queen move into the attack beat the best defender of all. With notes.",
    intro: [
      "Petrosian was almost impossible to beat, but in 1969 Spassky found a way: attack.",
      "In this game he gave a pawn to open the g-file, and the black king had no defence left.",
    ],
    moves: m("e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 Nbd7 Bc4 Qa5 Qd2 h6 Bxf6 Nxf6 O-O-O e6 Rhe1 Be7 f4 O-O Bb3 Re8 Kb1 Bf8 g4 Nxg4 Qg2 Nf6 Rg1 Bd7 f5 Kh8 Rdf1 Qd8 fxe6 fxe6 e5 dxe5 Ne4 Nh5 Qg6 exd4 Ng5"),
    notes: [
      { ply: 28, san: "g4", text: "15.g4: a pawn sacrifice to open the g-file against the black king." },
      { ply: 38, san: "fxe6", text: "20.fxe6: the f-file opens too." },
      { ply: 42, san: "Ne4", text: "22.Ne4: the knight joins the attack." },
      { ply: 44, san: "Qg6", key: true, text: "23.Qg6!! The queen goes right next to the black king." },
      { ply: 46, san: "Ng5", text: "24.Ng5 and Petrosian resigned: mate on h7 can not be stopped." },
    ],
    featuredPly: 44,
  },
  {
    slug: "spassky-vs-fischer-1972",
    white: "Boris Spassky",
    black: "Bobby Fischer",
    place: "Reykjavik 1972",
    year: 1972,
    event: "World Championship, game 11",
    result: "1-0",
    opening: "Sicilian Defence, Najdorf (Poisoned Pawn)",
    headline: "The queen in the trap",
    description: "Spassky vs Fischer, Reykjavik 1972, game 11: Fischer takes the poisoned pawn, and Spassky traps the black queen. His best game of the match.",
    intro: [
      "In the match of the century Spassky won only three games. This was the best of them.",
      "Fischer loved to grab a pawn with his queen in this opening. This time Spassky had prepared a surprise, and the queen was caught.",
    ],
    moves: m("e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Qb6 Qd2 Qxb2 Nb3 Qa3 Bxf6 gxf6 Be2 h5 O-O Nc6 Kh1 Bd7 Nb1 Qb4 Qe3 d5 exd5 Ne7 c4 Nf5 Qd3 h4 Bg4 Nd6 N1d2 f5 a3 Qb6 c5 Qb5 Qc3 fxg4 a4 h3 axb5 hxg2+ Kxg2 Rh3 Qf6 Nf5 c6 Bc8 dxe6 fxe6 Rfe1 Be7 Rxe6"),
    notes: [
      { ply: 15, san: "Qxb2", text: "8...Qxb2: the poisoned pawn. The queen goes hunting deep in White's camp." },
      { ply: 26, san: "Nb1", key: true, text: "14.Nb1! The knight goes back to trap the black queen." },
      { ply: 42, san: "c5", text: "22.c5: the pawns close in on the queen." },
      { ply: 48, san: "axb5", text: "25.axb5: White wins the queen." },
      { ply: 60, san: "Rxe6", text: "31.Rxe6 and Fischer resigned." },
    ],
    featuredPly: 26,
  },
];

export const SPASSKY: Legend = {
  slug: "boris-spassky",
  name: "Boris Spassky",
  born: "1937",
  died: "2025",
  birthDate: "1937-01-30",
  deathDate: "2025-02-27",
  nickname: "The universal player",
  photo: { src: "/assets/legends/boris-spassky.webp", credit: "Photo: Rob Bogaerts / Anefo, Nationaal Archief (CC0), 1983" },
  summary: "The tenth world champion, at home in every kind of position. He lost his title to Bobby Fischer in Reykjavik in the most famous match ever.",
  description: "Boris Spassky: the tenth world champion, a universal player who faced Fischer in the match of the century. His life story and 3 best games.",
  reign: [[1969, 1972]],
  facts: [
    { label: "Born", value: "30 January 1937, Leningrad" },
    { label: "World champion", value: "1969-1972" },
    { label: "World junior champion", value: "1955" },
    { label: "Lost the title to", value: "Bobby Fischer, 1972" },
    { label: "Later lived in", value: "France" },
    { label: "Died", value: "27 February 2025, Moscow" },
  ],
  sections: [
    {
      heading: "A wartime child",
      paragraphs: [
        "Boris Spassky was born on 30 January 1937 in Leningrad. He learned chess at five, during the war, and studied at the city's Pioneer Palace.",
        "He became world junior champion in 1955 and a grandmaster the same year, at 18.",
      ],
    },
    {
      heading: "A player for every position",
      paragraphs: [
        "Spassky had no single style. He could attack, defend, play sharp openings or quiet endings, and he chose what the position needed.",
        "This is why he is often called the most universal of the world champions.",
      ],
    },
    {
      heading: "World champion",
      paragraphs: [
        "He lost a title match to Tigran Petrosian in 1966, but came back and beat him in 1969 to become world champion.",
        "In 1972 he played Bobby Fischer in Reykjavik. The match, at the height of the Cold War, was followed around the world. Fischer won, and Spassky lost the title.",
      ],
    },
    {
      heading: "Later years",
      paragraphs: [
        "Spassky moved to France in 1976 and played for the French team. He stayed friends with Fischer and played him again in 1992.",
        "He died on 27 February 2025 in Moscow.",
      ],
    },
  ],
  games: GAMES,
};
