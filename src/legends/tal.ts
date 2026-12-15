// Mikhail Tal: his life in short and ten of his most beautiful games. The moves are the game scores as published
// (checked against more than one source); the notes are our own.

import type { Legend, LegendGame } from './types.ts';

const m = (moves: string): string[] => moves.split(' ');

const GAMES: LegendGame[] = [
  {
    slug: 'tal-vs-tolush-1957',
    white: 'Mikhail Tal',
    black: 'Alexander Tolush',
    place: 'Moscow 1957',
    year: 1957,
    event: 'USSR Championship, round 21',
    result: '1-0',
    opening: "King's Indian Defence, Sämisch Variation",
    headline: 'The attack that sealed his first Soviet title',
    description:
      'Tal vs Tolush, USSR Championship 1957: a King\'s Indian where Tal throws every pawn at the black king. Step through the game with notes.',
    intro: [
      'In 1957, aged twenty, Tal won the championship of the Soviet Union for the first time. This game from round 21 shows the style that got him there.',
      'Kings on opposite wings, pawns thrown forward without counting, and pieces that keep arriving on the kingside until the defence runs out of defenders.',
    ],
    moves: m(
      'c4 Nf6 Nc3 g6 e4 d6 d4 Bg7 f3 e5 Nge2 Nbd7 Bg5 c6 Qd2 O-O d5 c5 g4 a6 Ng3 Re8 h4 Qa5 Bh6 Nf8 h5 Qc7 Bd3 b5 O-O-O bxc4 Bb1 Bh8 Rdg1 Rb8 Nf5 N6d7 Bg5 Bg7 Nxg7 Kxg7 Bh6+ Kg8 f4 exf4 Qxf4 Qd8 hxg6 Nxg6 Qh2 Nde5 Bf4 Nf8 Qh6 Neg6 Bg5 f6 e5 Rxe5 Bxg6 Rb7 Ne4 fxg5 Rf1 Rxe4 Bxe4 Rg7 Rf6 Bxg4 Rhf1 Nd7 Rxd6 Qe7 Rxa6 Kh8 Bxh7 Nb8 Bf5+ Kg8 Be6+ Bxe6 Rxe6',
    ),
    notes: [
      { ply: 16, san: 'd5', text: '9.d5 closes the centre. With the middle locked, the game becomes a race on the wings.' },
      { ply: 30, san: 'O-O-O', text: '16.O-O-O: the kings now stand on opposite sides. Whoever breaks through first wins, so tempo matters more than pawns.' },
      { ply: 32, san: 'Bb1', text: '17.Bb1: Tal lets the c4-pawn go. The bishop stays on the long diagonal towards h7, aimed at the black king.' },
      { ply: 36, san: 'Nf5', key: true, text: '19.Nf5! The knight jumps into the heart of the kingside. Taking it with ...gxf5 would open the g-file against Black\'s own king, so it stays there.' },
      { ply: 40, san: 'Nxg7', text: '21.Nxg7: Tal trades his knight for Black\'s dark-squared bishop, the piece that guarded the squares around the king.' },
      { ply: 44, san: 'f4', text: '23.f4: one more pawn thrown in to open a file. After ...exf4 Qxf4 the queen joins the attack.' },
      { ply: 58, san: 'e5', key: true, text: '30.e5! A pawn sacrifice that clears the diagonal from b1 to g6 for the bishop.' },
      { ply: 60, san: 'Bxg6', text: '31.Bxg6: the bishop crashes in. Black\'s king loses its shield piece by piece.' },
      { ply: 76, san: 'Bxh7', key: true, text: '39.Bxh7! The last pawn in front of the king falls.' },
      { ply: 82, san: 'Rxe6', text: '42.Rxe6 and Tolush resigned: White is ahead in material and the attack on the king goes on.' },
    ],
    featuredPly: 58,
  },
  {
    slug: 'tal-vs-koblents-1957',
    white: 'Mikhail Tal',
    black: 'Alexander Koblents',
    place: 'Riga 1957',
    year: 1957,
    event: 'Training game',
    result: '1-0',
    opening: 'Sicilian Defence, Richter-Rauzer Attack',
    headline: 'Tal against his own trainer: pure chaos',
    description:
      'Tal vs Koblents, Riga 1957: a training game against his own coach, with pawns and pieces sacrificed on every move. Step through it with notes.',
    intro: [
      'Alexander Koblents coached Tal from 1949 and was his second in both world championship matches. In this training game the pupil gave the teacher no peace.',
      'It is one of the most "Tal" games of all: an attack with every pawn and piece, and positions where nobody, then or now, can calculate everything.',
    ],
    moves: m(
      'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6 Bg5 e6 Qd2 Be7 O-O-O O-O Nb3 Qb6 f3 a6 g4 Rd8 Be3 Qc7 h4 b5 g5 Nd7 g6 hxg6 h5 gxh5 Rxh5 Nf6 Rh1 d5 e5 Nxe5 Bf4 Bd6 Qh2 Kf8 Qh8+ Ng8 Rh7 f5 Bh6 Rd7 Bxb5 Rf7 Rg1 Ra7 Nd4 Ng4 fxg4 Be5 Nc6 Bxc3 Be3 d4 Rgh1 Rd7 Bg5 axb5 R1h6 d3 bxc3 d2+ Kd1 Qxc6 Rf6+ Rf7 Qxg7+',
    ),
    notes: [
      { ply: 28, san: 'g6', key: true, text: '15.g6! The g-pawn is thrown at the black king. Taking it opens the h-file.' },
      { ply: 32, san: 'Rxh5', text: '17.Rxh5: two pawns are gone, and the rook comes straight down the open file.' },
      { ply: 36, san: 'e5', text: '19.e5!? Yet another pawn. After ...Nxe5 the bishop comes to f4 and aims along the h2-b8 diagonal.' },
      { ply: 42, san: 'Qh8+', key: true, text: '22.Qh8+: the queen breaks in. Black has to block with ...Ng8, and the king on f8 is boxed in.' },
      { ply: 44, san: 'Rh7', text: '23.Rh7: queen and rook together on the h-file. Engines today find defences for Black around here, but at the board the attack was terrifying.' },
      { ply: 64, san: 'R1h6', key: true, text: '33.R1h6! The second rook joins the attack. It is on its way to f6.' },
      { ply: 70, san: 'Rf6+', text: '36.Rf6+: the rook arrives with check.' },
      { ply: 72, san: 'Qxg7+', text: '37.Qxg7+: the queen takes the last defender and the black king is caught in the open.' },
    ],
    featuredPly: 28,
  },
  {
    slug: 'bobotsov-vs-tal-1958',
    white: 'Milko Bobotsov',
    black: 'Mikhail Tal',
    place: 'Varna 1958',
    year: 1958,
    event: 'World Student Team Championship',
    result: '0-1',
    opening: "King's Indian Defence, Sämisch Variation",
    headline: 'A queen sacrifice in the King\'s Indian',
    description:
      'Bobotsov vs Tal, Varna 1958: Tal gives up his queen early in a King\'s Indian and wins with rooks and the g7 bishop. Step through it with notes.',
    intro: [
      'At the 1958 World Student Team Championship in Varna, Tal played first board for the Soviet team. Against the Bulgarian champion he gave up his queen on move 11.',
      'It is one of his soundest queen sacrifices: for the queen he got a rook, a bishop and a pawn, and his pieces were soon far more active than White\'s.',
    ],
    moves: m(
      'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Nge2 c5 Be3 Nbd7 Qd2 a6 O-O-O Qa5 Kb1 b5 Nd5 Nxd5 Qxa5 Nxe3 Rc1 Nxc4 Rxc4 bxc4 Nc1 Rb8 Bxc4 Nb6 Bb3 Bxd4 Qd2 Bg7 Ne2 c4 Bc2 c3 Qd3 cxb2 Nd4 Bd7 Rd1 Rfc8 Bb3 Na4 Bxa4 Bxa4 Nb3 Rc3 Qxa6 Bxb3 axb3 Rbc8 Qa3 Rc1+ Rxc1 Rxc1+',
    ),
    notes: [
      { ply: 20, san: 'Nd5', text: '11.Nd5: the knight leaves c3 and opens the line between the queens. White offers a quiet queen trade.' },
      { ply: 21, san: 'Nxd5', key: true, text: '11...Nxd5! Tal ignores the attack on his queen and takes the knight.' },
      { ply: 23, san: 'Nxe3', text: '12...Nxe3: the queen is gone, but the knights take a bishop and a pawn.' },
      { ply: 27, san: 'bxc4', text: '14...bxc4: count the material. For the queen Black has a rook, a bishop and a pawn, and the b-file is open.' },
      { ply: 33, san: 'Bxd4', text: '17...Bxd4: the King\'s Indian bishop wakes up and takes the centre pawn.' },
      { ply: 41, san: 'cxb2', key: true, text: '21...cxb2: the c-pawn has marched all the way to b2, right next to White\'s king.' },
      { ply: 57, san: 'Rc1+', text: '29...Rc1+! After 30.Rxc1 Rxc1+ the rook is protected by the b2-pawn, mate is near, and Bobotsov resigned.' },
    ],
    featuredPly: 21,
  },
  {
    slug: 'tal-vs-smyslov-1959',
    white: 'Mikhail Tal',
    black: 'Vasily Smyslov',
    place: 'Bled 1959',
    year: 1959,
    event: 'Candidates Tournament, round 8',
    result: '1-0',
    opening: 'Caro-Kann Defence',
    headline: 'The brilliancy prize against a former world champion',
    description:
      'Tal vs Smyslov, Candidates 1959: Tal leaves a bishop hanging, then sacrifices his queen on f7 to win the brilliancy prize. Step through it with notes.',
    intro: [
      'The 1959 Candidates Tournament in Yugoslavia decided who would challenge Botvinnik. Tal won it with 20 points out of 28, ahead of Keres.',
      'This round-8 game against the former world champion Vasily Smyslov won the brilliancy prize. Tal later called his sacrifices here pure improvisation.',
    ],
    moves: m(
      'e4 c6 d3 d5 Nd2 e5 Ngf3 Nd7 d4 dxe4 Nxe4 exd4 Qxd4 Ngf6 Bg5 Be7 O-O-O O-O Nd6 Qa5 Bc4 b5 Bd2 Qa6 Nf5 Bd8 Qh4 bxc4 Qg5 Nh5 Nh6+ Kh8 Qxh5 Qxa2 Bc3 Nf6 Qxf7 Qa1+ Kd2 Rxf7 Nxf7+ Kg8 Rxa1 Kxf7 Ne5+ Ke6 Nxc6 Ne4+ Ke3 Bb6+ Bd4',
    ),
    notes: [
      { ply: 2, san: 'd3', text: '2.d3: a quiet, unusual reply to the Caro-Kann. The fireworks come later.' },
      { ply: 20, san: 'Bc4', text: '11.Bc4: the bishop eyes f7. Smyslov answers with ...b5, attacking it.' },
      { ply: 22, san: 'Bd2', key: true, text: '12.Bd2!? Tal does not save the bishop on c4. He brings another piece into play instead.' },
      { ply: 27, san: 'bxc4', text: '14...bxc4: Smyslov takes it. White is a piece down, but every white piece is pointing at the black king.' },
      { ply: 32, san: 'Qxh5', text: '17.Qxh5: after Nh6+ the queen takes the knight on h5, and the material is level again.' },
      { ply: 33, san: 'Qxa2', text: '17...Qxa2: Black counterattacks against White\'s king.' },
      { ply: 35, san: 'Nf6', text: '18...Nf6? The decisive mistake. Now Tal has a stunning blow.' },
      { ply: 36, san: 'Qxf7', key: true, text: '19.Qxf7!! A queen sacrifice. After 19...Qa1+ 20.Kd2 Rxf7 21.Nxf7+ the knight checks, and 22.Rxa1 wins Black\'s queen back with interest.' },
      { ply: 50, san: 'Bd4', text: '26.Bd4 and Smyslov resigned: White is clearly ahead in material.' },
    ],
    featuredPly: 36,
  },
  {
    slug: 'tal-vs-botvinnik-1960-game-1',
    white: 'Mikhail Tal',
    black: 'Mikhail Botvinnik',
    place: 'Moscow 1960',
    year: 1960,
    event: 'World Championship, game 1',
    result: '1-0',
    opening: 'French Defence, Winawer Variation',
    headline: 'The first blow of the 1960 world championship',
    description:
      'Tal vs Botvinnik, game 1 of the 1960 World Championship: Tal grabs pawns against the French, walks his king, and wins in 32 moves. Notes included.',
    intro: [
      'The 1960 world championship match in Moscow was best of 24 games. Tal, 23, faced Mikhail Botvinnik, who had dominated chess for more than a decade.',
      'Botvinnik chose his trusted French Defence in game 1. Tal went straight for the black king and took the lead in the very first game.',
    ],
    moves: m(
      'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Qc7 Qg4 f5 Qg3 Ne7 Qxg7 Rg8 Qxh7 cxd4 Kd1 Bd7 Qh5+ Ng6 Ne2 d3 cxd3 Ba4+ Ke1 Qxe5 Bg5 Nc6 d4 Qc7 h4 e5 Rh3 Qf7 dxe5 Ncxe5 Re3 Kd7 Rb1 b6 Nf4 Rae8 Rb4 Bc6 Qd1 Nxf4 Rxf4 Ng6 Rd4 Rxe3+ fxe3 Kc7 c4 dxc4 Bxc4 Qg7 Bxg8 Qxg8 h5',
    ),
    notes: [
      { ply: 12, san: 'Qg4', text: '7.Qg4: the sharpest answer to the Winawer. The queen goes straight for g7.' },
      { ply: 18, san: 'Qxh7', text: '10.Qxh7: Tal has taken both kingside pawns. In return Black gets play in the centre.' },
      { ply: 20, san: 'Kd1', key: true, text: '11.Kd1: Tal walks his king aside instead of castling. Both kings stay in the middle, which suits the sharp position.' },
      { ply: 36, san: 'Rh3', text: '19.Rh3: the rook lifts along the third rank. Two moves later it is on e3, in the centre of the fight.' },
      { ply: 56, san: 'c4', key: true, text: '29.c4! Opening lines for the bishop.' },
      { ply: 60, san: 'Bxg8', text: '31.Bxg8: the bishop takes the rook on g8, and White is ahead in material.' },
      { ply: 62, san: 'h5', text: '32.h5 and Botvinnik resigned: the h-pawn is ready to run, and Black has nothing to stop it with.' },
    ],
    featuredPly: 20,
  },
  {
    slug: 'botvinnik-vs-tal-1960-game-6',
    white: 'Mikhail Botvinnik',
    black: 'Mikhail Tal',
    place: 'Moscow 1960',
    year: 1960,
    event: 'World Championship, game 6',
    result: '0-1',
    opening: "King's Indian Defence, Fianchetto Variation",
    headline: 'The knight sacrifice on f4 that stunned Moscow',
    description:
      'Botvinnik vs Tal, game 6 of the 1960 World Championship: Tal\'s famous knight sacrifice 21...Nf4 and the long win that followed. Notes included.',
    intro: [
      'Game 6 is the most famous game of the 1960 match. Playing Black in a King\'s Indian, Tal offered a knight on f4 and turned a quiet position upside down.',
      'Analysts have argued about the soundness of the sacrifice for decades. At the board, Botvinnik could not find his way through the complications.',
    ],
    moves: m(
      'c4 Nf6 Nf3 g6 g3 Bg7 Bg2 O-O d4 d6 Nc3 Nbd7 O-O e5 e4 c6 h3 Qb6 d5 cxd5 cxd5 Nc5 Ne1 Bd7 Nd3 Nxd3 Qxd3 Rfc8 Rb1 Nh5 Be3 Qb4 Qe2 Rc4 Rfc1 Rac8 Kh2 f5 exf5 Bxf5 Ra1 Nf4 gxf4 exf4 Bd2 Qxb2 Rab1 f3 Rxb2 fxe2 Rb3 Rd4 Be1 Be5+ Kg1 Bf4 Nxe2 Rxc1 Nxd4 Rxe1+ Bf1 Be4 Ne2 Be5 f4 Bf6 Rxb7 Bxd5 Rc7 Bxa2 Rxa7 Bc4 Ra8+ Kf7 Ra7+ Ke6 Ra3 d5 Kf2 Bh4+ Kg2 Kd6 Ng3 Bxg3 Bxc4 dxc4 Kxg3 Kd5 Ra7 c3 Rc7 Kd4 Rd7+',
    ),
    notes: [
      { ply: 29, san: 'Nh5', text: '15...Nh5: the knight heads for f4.' },
      { ply: 37, san: 'f5', text: '19...f5: Tal opens the f-file and the diagonal of his light-squared bishop.' },
      { ply: 41, san: 'Nf4', key: true, text: '21...Nf4!? The famous sacrifice. After gxf4 exf4 the bishop on g7 wakes up on the long diagonal, and the e5-square is free for Black\'s pieces.' },
      { ply: 47, san: 'f3', key: true, text: '24...f3! The pawn attacks White\'s queen, and Tal lets his own queen go: after 25.Rxb2 fxe2 the pawn on e2 is a monster.' },
      { ply: 59, san: 'Rxe1+', text: '30...Rxe1+: the smoke clears. Black has won the material back, is a pawn up and has two strong bishops.' },
      { ply: 92, san: 'Rd7+', text: '47.Rd7+ and Botvinnik resigned: Black\'s king and c-pawn are too fast.' },
    ],
    featuredPly: 41,
  },
  {
    slug: 'tal-vs-hecht-1962',
    white: 'Mikhail Tal',
    black: 'Hans-Joachim Hecht',
    place: 'Varna 1962',
    year: 1962,
    event: 'Chess Olympiad',
    result: '1-0',
    opening: 'Nimzo-Indian / Queen\'s Indian Defence',
    headline: 'He left his queen hanging and took a knight',
    description:
      'Tal vs Hecht, Varna Olympiad 1962: attacked on a4, Tal leaves his queen and takes a knight instead. One of his most famous games, with notes.',
    intro: [
      'By the 1962 Olympiad in Varna, Tal was only just recovering from a serious kidney operation. He still played some of the most beautiful games of the event.',
      'Against the German player Hans-Joachim Hecht he let his queen be taken on a4, and got it back a few moves later with a better position.',
    ],
    moves: m(
      'd4 Nf6 c4 e6 Nf3 b6 Nc3 Bb4 Bg5 Bb7 e3 h6 Bh4 Bxc3+ bxc3 d6 Nd2 e5 f3 Qe7 e4 Nbd7 Bd3 Nf8 c5 dxc5 dxe5 Qxe5 Qa4+ c6 O-O Ng6 Nc4 Qe6 e5 b5 exf6 bxa4 fxg7 Rg8 Bf5 Nxh4 Bxe6 Ba6 Nd6+ Ke7 Bc4 Rxg7 g3 Kxd6 Bxa6 Nf5 Rab1 f6 Rfd1+ Ke7 Re1+ Kd6 Kf2 c4 g4 Ne7 Rb7 Rag8 Bxc4 Nd5 Bxd5 cxd5 Rb4 Rc8 Rxa4 Rxc3 Ra6+ Kc5 Rxf6 h5 h3 hxg4 hxg4 Rh7 g5 Rh5 Rf5 Rc2+ Kg3 Kc4 Ree5 d4 g6 Rh1 Rc5+ Kd3 Rxc2 Kxc2 Kf4 Rg1 Rg5',
    ),
    notes: [
      { ply: 30, san: 'O-O', text: '16.O-O: Tal leaves the c3-pawn hanging and castles. Nc4 is coming.' },
      { ply: 35, san: 'b5', text: '18...b5 attacks the queen on a4. Any normal player moves the queen.' },
      { ply: 36, san: 'exf6', key: true, text: '19.exf6!! Tal does not move his queen. He takes the knight and lets Black take the queen.' },
      { ply: 40, san: 'Bf5', key: true, text: '21.Bf5! The point: the bishop attacks Black\'s queen on e6, which has no safe square. Hecht later wrote that this was where he knew he had lost.' },
      { ply: 42, san: 'Bxe6', text: '22.Bxe6: the queens are both gone, and White\'s pieces are much more active.' },
      { ply: 44, san: 'Nd6+', text: '23.Nd6+: material is roughly level, but the black king has to walk.' },
      { ply: 96, san: 'Rg5', text: '49.Rg5 and Black resigned: if the rooks come off, White\'s g-pawn queens first.' },
    ],
    featuredPly: 36,
  },
  {
    slug: 'tal-vs-portisch-1965',
    white: 'Mikhail Tal',
    black: 'Lajos Portisch',
    place: 'Bled 1965',
    year: 1965,
    event: 'Candidates Quarterfinal, game 2',
    result: '1-0',
    opening: 'Caro-Kann Defence, Two Knights Variation',
    headline: 'A whole rook for an attack on the king',
    description:
      'Tal vs Portisch, Candidates 1965: instead of saving his bishop, Tal gives a rook on e6 and traps the black queen. Step through it with notes.',
    intro: [
      'In 1965 the Candidates were played as knock-out matches for the first time. Tal beat Lajos Portisch 5½-2½ in the quarterfinal at Bled.',
      'In game 2 Portisch surprised him with the Caro-Kann. When a black knight attacked his bishop, Tal gave up a whole rook instead.',
    ],
    moves: m(
      'e4 c6 Nc3 d5 Nf3 dxe4 Nxe4 Bg4 h3 Bxf3 Qxf3 Nd7 d4 Ngf6 Bd3 Nxe4 Qxe4 e6 O-O Be7 c3 Nf6 Qh4 Nd5 Qg4 Bf6 Re1 Qb6 c4 Nb4 Rxe6+ fxe6 Qxe6+ Kf8 Bf4 Rd8 c5 Nxd3 cxb6 Nxf4 Qg4 Nd5 bxa7 Ke7 b4 Ra8 Re1+ Kd6 b5 Rxa7 Re6+ Kc7 Rxf6',
    ),
    notes: [
      { ply: 29, san: 'Nb4', text: '15...Nb4 attacks the bishop on d3. Most players would simply move it.' },
      { ply: 30, san: 'Rxe6+', key: true, text: '16.Rxe6+! Tal gives his rook for a pawn and drags the black king into the open.' },
      { ply: 36, san: 'c5', key: true, text: '19.c5! The pawn attacks the queen on b6, and it has nowhere safe to go. Portisch has to give it up.' },
      { ply: 38, san: 'cxb6', text: '20.cxb6: material is about level now, but Black\'s king is stuck in the centre and the pawn on b6 is heading for a7.' },
      { ply: 44, san: 'b4', text: '23.b4! The b-pawn runs to b5 to break open the queenside.' },
      { ply: 52, san: 'Rxf6', text: '27.Rxf6 and Portisch resigned.' },
    ],
    featuredPly: 30,
  },
  {
    slug: 'tal-vs-stean-1975',
    white: 'Mikhail Tal',
    black: 'Michael Stean',
    place: 'Moscow 1975',
    year: 1975,
    event: 'Alekhine Memorial',
    result: '1-0',
    opening: 'English / Tarrasch Defence',
    headline: 'A knight thrown at the king, Tal at his most direct',
    description:
      'Tal vs Stean, Alekhine Memorial 1975: Tal opens the a2-g8 diagonal and throws a knight on h6. A short, sharp attack with notes.',
    intro: [
      'By the 1970s Tal\'s health was poor, but he could still produce attacks like this one, played at the Alekhine Memorial in Moscow in 1975.',
      'Against the young English player Michael Stean, a few quiet moves suddenly turn into a direct assault on the king.',
    ],
    moves: m(
      'Nf3 Nf6 c4 c5 Nc3 e6 g3 d5 cxd5 exd5 d4 Nc6 Bg2 Be7 O-O O-O Bg5 cxd4 Nxd4 h6 Be3 Re8 Qb3 Na5 Qc2 Bg4 h3 Bd7 Rad1 Rc8 Nf5 Bf8 Bxd5 Re5 Nxh6+ gxh6 Qg6+ Kh8 Bxf7 Rc6 Rd5 Qe7 Bd4 Nc4 f4 Bg7 Bxe5 Nxe5 Rxe5 Qf8 Bb3 Ng4 Qd3 Nxe5 fxe5 Qc5+ Kh2 Be8 e6 Rd6 Qe4',
    ),
    notes: [
      { ply: 32, san: 'Bxd5', text: '17.Bxd5: the bishop takes a pawn and now looks down the a2-g8 diagonal at f7 and the black king.' },
      { ply: 34, san: 'Nxh6+', key: true, text: '18.Nxh6+! A knight sacrifice. After ...gxh6 the queen comes to g6, and the bishop on d5 pins the f7-pawn.' },
      { ply: 36, san: 'Qg6+', text: '19.Qg6+: the queen is in, right next to the black king.' },
      { ply: 38, san: 'Bxf7', text: '20.Bxf7: two pawns for the knight, and the king has no shelter left.' },
      { ply: 46, san: 'Bxe5', text: '24.Bxe5: White wins the exchange.' },
      { ply: 60, san: 'Qe4', text: '31.Qe4 and Stean resigned.' },
    ],
    featuredPly: 34,
  },
  {
    slug: 'tal-vs-hjartarson-1987',
    white: 'Mikhail Tal',
    black: 'Johann Hjartarson',
    place: 'Reykjavik 1987',
    year: 1987,
    event: 'Reykjavik, round 2',
    result: '1-0',
    opening: 'Ruy Lopez, Chigorin Defence',
    headline: 'One knight, twelve moves, from b1 to g8',
    description:
      'Tal vs Hjartarson, Reykjavik 1987: a quiet Ruy Lopez where one white knight travels from b1 to g8 and decides the game. Step through it with notes.',
    intro: [
      'Tal was fifty when he played this game in Reykjavik, and the Icelandic grandmaster Johann Hjartarson was one of the rising stars of the time.',
      'It starts as a slow, classical Ruy Lopez. The hero of the game is a single white knight that makes twelve moves and ends on g8.',
    ],
    moves: m(
      'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3 d6 h3 Na5 Bc2 c5 d4 Qc7 Nbd2 Bd7 Nf1 cxd4 cxd4 Rac8 Ne3 Nc6 d5 Nb4 Bb1 a5 a3 Na6 b4 g6 Bd2 axb4 axb4 Qb7 Bd3 Nc7 Nc2 Nh5 Be3 Ra8 Qd2 Rxa1 Nxa1 f5 Bh6 Ng7 Nb3 f4 Na5 Qb6 Rc1 Ra8 Qc2 Nce8 Qb3 Bf6 Nc6 Nh5 Qb2 Bg7 Bxg7 Kxg7 Rc5 Qa6 Rxb5 Nc7 Rb8 Qxd3 Ncxe5 Qd1+ Kh2 Ra1 Ng4+ Kf7 Nh6+ Ke7 Ng8+',
    ),
    notes: [
      { ply: 22, san: 'Nbd2', text: '12.Nbd2: the hero sets off. Follow this knight: b1, d2, f1, e3, c2, a1, b3, a5, c6, e5, g4, h6 and finally g8.' },
      { ply: 36, san: 'b4', key: true, text: '19.b4! Tal fixes the queenside and keeps the black knight on a6 out of play.' },
      { ply: 50, san: 'Nxa1', text: '26.Nxa1: an odd square for a knight, but from here it goes b3, a5 and c6.' },
      { ply: 64, san: 'Nc6', text: '33.Nc6: the knight has reached a dream square, deep in Black\'s camp.' },
      { ply: 72, san: 'Rxb5', text: '37.Rxb5: the bishop on d3 is left hanging. Hjartarson declines it with ...Nc7.' },
      { ply: 74, san: 'Rb8', text: '38.Rb8: now Black takes the bishop, but White\'s pieces are all aimed at his king.' },
      { ply: 76, san: 'Ncxe5', key: true, text: '39.Ncxe5! The knight crashes in on e5, blocking the queen\'s diagonal to g7 for now.' },
      { ply: 80, san: 'Ng4+', text: '41.Ng4+: a discovered check from the queen on b2.' },
      { ply: 84, san: 'Ng8+', text: '43.Ng8+ and Black resigned: after 43...Kf7, 44.Ng5 is mate. The knight\'s long journey ends on g8.' },
    ],
    featuredPly: 76,
  },
];

export const TAL: Legend = {
  slug: 'mikhail-tal',
  name: 'Mikhail Tal',
  born: '1936',
  died: '1992',
  birthDate: '1936-11-09',
  deathDate: '1992-06-28',
  nickname: 'The Magician from Riga',
  // Tal at his match against Timman, 21 December 1988. Rob C. Croes for Anefo, Dutch National Archives (Nationaal
  // Archief, 2.24.01.05, 934-3784), dedicated to the public domain (CC0) on Wikimedia Commons.
  photo: { src: '/assets/legends/mikhail-tal.webp', credit: 'Photo: Rob C. Croes / Anefo, Nationaal Archief (CC0), 1988' },
  summary:
    'The eighth world champion and one of the greatest attacking players ever: sacrifices, complications and games that still look like magic.',
  description:
    'Mikhail Tal, the Magician from Riga: his life, his world title at 23, and his 10 most beautiful games with a board and notes.',
  reign: [[1960, 1961]],
  facts: [
    { label: 'Born', value: '9 November 1936, Riga' },
    { label: 'Died', value: '28 June 1992, Moscow' },
    { label: 'World champion', value: '1960-1961' },
    { label: 'USSR champion', value: '6 times' },
    { label: 'Peak rating', value: '2705 (1980)' },
    { label: 'Nickname', value: 'The Magician from Riga' },
  ],
  sections: [
    {
      heading: 'The Magician from Riga',
      paragraphs: [
        'Mikhail Tal was born in Riga, Latvia, on 9 November 1936. He became the eighth world champion and one of the most loved players in the history of the game.',
        'His chess was built on the initiative. He gave up pawns, pieces and even his queen to open lines against the enemy king, and he trusted that the complications would be harder for his opponent than for him. Many of his sacrifices could not be calculated to the end, and some were not even correct, but at the board they were almost impossible to meet.',
      ],
    },
    {
      heading: 'Early years',
      paragraphs: [
        'Tal learned the game at the chess club of the Riga Palace of Young Pioneers. From 1949 he was coached by Alexander Koblents, who stayed at his side for years and was his second in both world championship matches.',
        'He won his first Latvian title in 1953. Away from the board he studied literature at the University of Latvia and taught at a school in Riga for a while.',
      ],
    },
    {
      heading: 'A meteoric rise',
      paragraphs: [
        'In 1957, aged twenty, Tal won the championship of the Soviet Union, then one of the strongest tournaments in the world, and he won it again in 1958.',
        'Then came one tournament win after another: the Portorož Interzonal in 1958, Zurich in 1959 and the 1959 Candidates Tournament in Yugoslavia, where he scored 20 points out of 28, ahead of Paul Keres, Tigran Petrosian, Vasily Smyslov and the sixteen-year-old Bobby Fischer.',
      ],
    },
    {
      heading: 'World champion at 23',
      paragraphs: [
        'In 1960 Tal played Mikhail Botvinnik for the world title in Moscow and won 12½-8½, with six wins, two losses and thirteen draws. At 23 he was the youngest world champion in history, a record that stood until Garry Kasparov.',
        'Botvinnik had the right to a return match. In 1961 he prepared carefully, kept the games slow and positional, and won 13-8. Tal was often ill with chronic kidney problems, which troubled him for the rest of his life.',
      ],
    },
    {
      heading: 'Decades at the top',
      paragraphs: [
        'Tal never won the title back, but he stayed among the best players in the world for thirty years. He reached the Candidates final in 1965, beating Portisch and Larsen before losing to Spassky, and won the Soviet championship six times in all (1957, 1958, 1967, 1972, 1974 and 1978).',
        'In 1973-74 he went 95 tournament games without a loss, a record that stood until Ding Liren broke it in 2018. He won the Riga Interzonal of 1979 without losing a game, shared first place with Karpov at Montreal 1979, reached a peak rating of 2705 in 1980 and won the World Blitz Championship in 1988, ahead of Kasparov and Karpov.',
        'He played in eight Soviet Olympiad teams, and all eight won gold.',
      ],
    },
    {
      heading: 'Writer and legend',
      paragraphs: [
        'Tal was also one of the best chess writers. His book The Life and Games of Mikhail Tal is still read as one of the great chess books, and it is full of humour.',
        'He died in Moscow on 28 June 1992, aged 55. The Tal Memorial tournament has been held in Moscow in his honour since 2006, and his games are still the first ones many players study to learn how to attack.',
      ],
    },
  ],
  games: GAMES,
};
