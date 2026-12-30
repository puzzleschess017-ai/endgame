// The positions of Chess Eval: from rated games of strong players in the open Lichess database (CC0), each analysed twice by Stockfish.
// One line each: the game, the position, the evaluation from White's side in hundredths of a pawn (or "#7": White mates in 7), the best line.
import type { EvalPosition } from './chessEval.ts';

const ROWS = `
1CC1F22s|4n1k1/1pR3p1/p3N1pp/3p4/1P6/r3P2P/5PP1/6K1 w - - 1 29|111|c7b7 a3b3 b7b8 g8f7 e6d8
1fu9qS35|5k2/1R6/4B3/7p/1p4p1/4P1P1/2r4P/5K2 w - - 0 38|403|h2h4 g4h3 e6h3 c2b2 h3f5
3MoNduIs|8/6p1/2k4p/R4P2/K1p5/8/PrP5/1n6 w - - 3 51|-545|a5e5 b1c3 a4a3 b2b7 f5f6
5MKl3dZ5|r2qk2r/1bp2ppp/p1n1pn2/bp4B1/3P4/2NBPN2/1P3PPP/R2Q1RK1 b kq - 3 11|-9|h7h6 g5h4 a5b6 c3e4 c6b4
82CgIkln|8/1pR2pk1/p5p1/5r2/5r1p/1P5P/P3RPK1/8 b - - 1 32|-128|f5g5 g2h2
8m1oFO3b|4r1k1/1b1n1pp1/pp6/3P1qP1/1P4B1/P3b3/2R3Q1/3R3K b - - 3 30|-490|f5g5 g4f3 g5f4 g2g4 d7f6
90YHHqOl|2q2rk1/1pB4p/p2P1pp1/4p3/4Pn2/2Q2P2/PP3P1P/5B1K b - - 0 27|-112|g8g7 a2a4 g6g5 a4a5 f8f7
AW0puo1v|r4rk1/pp2qppp/2n5/8/1b1p4/3B1NPb/PP1BPP1P/R2QK2R w KQ - 7 14|-108|h1g1 h3g4
AzvWRNRM|r4rk1/p5p1/1bpNp2p/4P3/6q1/P7/1P1Q1P1P/2R2R1K b - - 3 23|-609|g4f3 h1g1 f8f4 c1c4 f4c4
Btkjab0s|rnbq1bk1/1pp2r2/3p1n2/1NPPp1pp/1P2Pp2/3B4/1BQN1PPP/1RR3K1 b - - 1 18|91|b8a6 c2b3
DUeMgjPq|2r5/pp2kp2/2b1pq2/8/P2r2Q1/7P/5PP1/R3R1K1 w - - 2 30|-550|g4g3 f6f4 g3a3 f4d6 a3d6
DYCrD8v8|5k2/8/5P1p/7B/7P/2r5/5b1K/8 b - - 0 60|-526|f2h4 h5d1 h4f6 d1g4 f6e5
FCvjQ8kl|r1r3k1/1q2bppp/p2p1n2/1p2p3/2P5/BPN2PP1/P2QP1KP/2RR4 w - - 0 19|89|a3d6 e7d6 d2d6 b5c4 b3c4
JATE9MWz|2rqr3/pppb1pbk/2n1p1pp/1N1P4/nP2PB2/P4N1P/5PP1/2QRRBK1 b - - 0 22|365|e6d5 e4d5 e8e1 d1e1 c6e7
PBJAe8A1|2R5/1p3k1p/p7/B4p2/5p2/P6P/1r3bP1/5K2 w - - 2 35|-127|a5c3 b2a2
SKjE5aXU|8/pR3p1k/3B1qp1/2pP3p/2Pb4/6QP/P4PPK/4r3 b - - 2 27|-565|d4f2 h3h4 f2g3 d6g3 e1f1
TuSosuZY|r1nq1rk1/p2p1ppp/1pbNp3/8/2P1PP2/1P4P1/P2Q2BP/3RR1K1 w - - 3 20|119|d6b5
VqcZ8Rzd|5r2/p3q1p1/1p2P1k1/2pb1rNp/3p3P/6Q1/PP1B1P2/R3R1K1 b - - 2 24|506|c5c4 e1e5 f5e5 g5f7 g6h7
WNkcLIx9|q1bk3r/p2n1ppp/5n2/1p6/1bpP1B2/2N2P2/1P4PP/R2QKB1R b KQ - 0 15|27|a7a5 f1e2 a8c6 e1g1 h8e8
WUKjDv9f|rn2r1k1/1bq1bppp/pp1ppn2/8/2PNPP2/2N1BB2/PP4PP/2RQ1RK1 w - - 8 13|107|f4f5 e6e5 c3d5 c7d8 d5e7
Y1SVD5i4|r2q1rk1/1p1bppbp/2np1np1/p7/2P1P3/2N1B3/PPN1BPPP/R2Q1RK1 w - - 0 11|103|f2f4 c6b4
a0bHndoP|r3k2r/1p2qppp/p1nQ4/2P1p3/6b1/5NP1/PPP2PBP/R3K2R b KQkq - 4 13|49|e7d6 c5d6
bW1DMoq9|4Q3/5pk1/6pp/6P1/p1q5/8/5PPK/8 b - - 0 35|-446|h6g5 e8e5 g7g8 e5e8 g8h7
dbT4oJmA|6k1/6bp/p2p2p1/3Nn3/2P5/1P2B2P/P2Q2PK/1q6 w - - 5 33|327|d5c3 b1f1 d2d5 f1f7 d5d6
h69foiOg|rnb1k2r/pp3ppp/1n1qp3/8/2Pp4/P1N2N2/1P3PPP/R2QKB1R b KQkq - 1 11|22|e8g8 d1d4
ipPqOAsx|2rq1rk1/3n1ppp/4pn2/1Nbp3b/Q7/7P/PP1PPPB1/R1B1K1NR w KQ - 1 12|-158|d2d4 c5e7 g1f3 d8b6 a4b3
kDMjtJei|r4rk1/1pp1qppp/pnnb4/4pb2/1P6/P2PPN2/1BQ1BPPP/RN2K2R w KQ - 1 12|0|e1g1 f8c8 b1d2 a6a5 b4b5
kQ8FGFR2|r3r1k1/2qb1pbp/1n1p2p1/Np1Pp2n/1Pp1P3/2P1BN1P/2B2PP1/R2QR1K1 b - - 2 18|-42|a8a6 d1d2
lULrSsIQ|8/8/8/1pBkb2p/4p3/1P2P2P/4K3/8 w - - 54 64|0|c5e7 d5e6 e7b4 e5f6 e2f2
lqqnFxaj|rb6/1p4k1/p2q1r2/5pp1/1PQPp2p/4P1P1/1P2NP1P/2R2RK1 w - - 0 24|135|d4d5 d6e7 e2d4 b8d6 d4e6
mdwutRcp|r3k3/p4p1p/5B1Q/3b4/2pPq3/4R3/Pr4PP/R5K1 b - - 3 24|469|b2g2 g1f1
nFqac009|3r1rk1/pp2q1p1/2nbb2p/4pp2/2Pp4/1P3NP1/PB2PPBP/1Q1R1RK1 w - - 2 17|-99|g1h1 e7f7 e2e3 d4d3 e3e4
o9GDMKOG|r1bq1rk1/1pp2pp1/p7/8/2N5/2n1P1P1/P1Q2P1P/R4RK1 w - - 2 18|-110|c2c3 d8d5
r3YtVGiO|3r4/p1r1ppkp/6p1/3b2q1/1Pp1P1N1/P6P/2Q2PP1/2RR2K1 b - - 0 26|417|f7f5 c2c3 g7g8 c3e5 c7d7
rRJLMpLj|4k3/1b1r3R/4p1p1/6P1/1P2p2n/4P3/PB3P2/4N1K1 w - - 1 35|550|h7h8 e8e7 h8h4 e7d6 g1g2
syrJRcNx|1r4k1/Rbpq1pp1/3p1nnp/1p1P1Nr1/4P3/4RQ1P/1PBN1PP1/6K1 b - - 10 22|119|d7d8 f3d1
tLDiFV4I|8/8/p4k2/1p2R3/2bP3P/2P3P1/6r1/2K5 w - - 4 43|-414|e5e8 a6a5 e8f8 f6e6 f8a8
wp239NMd|r4rk1/6pp/p1p1b1p1/8/1P1PP3/P1N5/5PPP/R4RK1 b - - 0 19|352|a6a5 b4a5 a8a5 a3a4 f8d8
z82vEE87|4rrk1/6pp/2p5/1p1pp2q/4Q3/1P3N2/1BP3P1/R5K1 w - - 0 24|-135|e4e3 d5d4 e3e4 h5f5 e4f5
zNvYEi7O|1r3rk1/2b2ppp/2p3q1/2Ppp3/1P2P1P1/2Q4P/3N1P2/1R2K2R w K - 2 24|-46|c3f3
`;

export const EVAL_POSITIONS: EvalPosition[] = ROWS.trim()
  .split('\n')
  .map((row) => {
    const [id, fen, score, line] = row.split('|');
    const mate = score.startsWith('#') ? Number(score.slice(1)) : null;
    return { id, fen, cp: mate === null ? Number(score) : null, mate, line: line.split(' ') };
  });
