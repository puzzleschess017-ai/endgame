// The positions of Spot the Blunder: the first moves of puzzles in the open Lichess database (CC0), each looked at twice by Stockfish.
// The blunder makes the position lost (two pawns or more); the other move keeps it at worst about a pawn down, and is of the same
// kind (both take something or neither does, both give check or neither does), so nothing but the position tells them apart.
// One line each: the puzzle, the position, the blunder, the good move, the rating of the puzzle, how the blunder is punished.
import type { BlunderPosition } from './spotBlunder.ts';

const ROWS = `
ecB9e|4rrk1/2pb4/1p1p4/p2P1pq1/2PQp2R/2P3PP/P3B2K/5R2 b - - 0 26|f8f7|e8e5|703|h4h8
Qadn2|1r5k/2p1q1p1/p6p/3pPR2/7P/3Q2P1/PrB3K1/8 b - - 0 37|c7c5|g7g6|704|f5f8 b8f8 d3h7
NjngL|2k3r1/ppp2p1p/1q3pr1/4p3/4P1b1/1NPQ4/PP1R2PP/3R3K b - - 15 20|a7a6|c8b8|723|d3d8 g8d8 d2d8
nZ5eX|r3kb1r/1p1n1ppp/p2p4/3Np3/4P3/7P/PPP2PP1/R1B1K2R b KQkq - 1 12|f8e7|a8c8|746|d5c7 e8d8 c7a8
Bkyz3|6r1/pp2q2k/3b3P/8/2pP4/2P5/PP1BN1Q1/5R1K w - - 5 33|g2f3|d2g5|750|e7h4 f3h3 h4h3
7RRD4|r3r1k1/pp3ppp/2pq4/5n2/B2pRPb1/3Q4/PPPB2PP/R6K b - - 0 22|g4h5|d6g6|752|e4e8 a8e8 d3f5
mkB9w|2N2rk1/1p2nppp/r3pn2/p7/8/6P1/PP2PPBP/RN3RK1 b - - 0 15|f8c8|e7c8|756|g2b7 a6b6 b7c8
CeU7H|r4rk1/1p1q1ppp/p2p4/2p5/P2nP3/6Q1/1PP2PPP/R1B2RK1 w - - 3 18|c1h6|g3d3|757|d4e2 g1h1 e2g3
tfXDp|3r1rk1/5pb1/1pR4p/1N1pP3/1P3p2/4B1nP/P5P1/R5K1 w - - 0 29|e3f4|e3b6|762|g3e2 g1f1 e2f4
b3y3L|r2q1rk1/1p3ppp/p1nbpn2/6N1/3PN3/3Q3P/PP3PP1/R1B2RK1 b - - 2 13|h7h6|g7g6|774|e4f6 d8f6 d3h7
HTeQL|3r1rk1/bpq2ppp/p2pb3/4p1N1/1P6/P2QP3/2P1BPPP/R4RK1 b - - 4 16|d6d5|g7g6|785|d3h7
UCP5H|r3k2r/1bp1qp2/pp1ppn2/8/3PP3/2NBQ1P1/PPP3P1/R4RK1 w kq - 0 18|g1f2|e4e5|789|f6g4 f2e2 g4e3
ozS3l|4r1k1/1p2rpp1/p2p4/2pP1n1p/2P1NPnP/1PN3P1/PK2R3/4R3 b - - 6 26|f5d4|g8f8|792|e4f6 g4f6 e2e7
bUsFL|r4rk1/ppp2pp1/5b1p/3NPq2/8/4P3/PP3PPP/R2Q1RK1 b - - 0 15|f6e5|f5e5|793|d5e7 g8h7 e7f5
N9o4L|3r1r2/5pbk/qpp3pp/p2pPp2/P2PbP2/1PPN3R/3Q2PP/R1N4K w - - 0 28|d3f2|c1e2|794|a6f1
l51yy|r1b2rk1/2q4p/1p2p1pP/pBnp2P1/3QpP2/4P3/PPP5/2KR2NR b - - 1 22|c8d7|c8a6|802|d4g7
yw57v|1r3k1r/p2bqpb1/n2Np1Qp/1p2P3/3P1N1P/6P1/P4PB1/R4RK1 b - - 0 22|f7g6|e7d6|803|f4g6 f8g8 g6e7
PuThW|5r2/1p1k1p1R/4p3/3p2p1/3P1bP1/3B4/rP2KP2/1R6 b - - 7 37|a2a4|a2a5|808|d3b5 d7e7 b5a4
qPZJ2|2r3k1/5p1p/6p1/RN6/1p6/4b2P/1Bq3P1/Q6K w - - 2 33|b2h8|a5a8|813|c2c1 a1c1 c8c1
Xfuvo|5rk1/2r3p1/1p2P2p/p1b2Bq1/3pQR2/PP2p1P1/1B2P2P/6K1 b - - 2 26|c7e7|g7g6|815|f5h7 g8h8 f4f8
gHOXA|rnb1kb1r/1p1p1p1p/pq2p1pP/4P3/6n1/2N2N2/PPP2PP1/R1BQKB1R w KQkq - 1 11|c1g5|d1d2|818|b6f2
jg0ii|r2qnr1k/pppbb2p/2np1pp1/4p3/3PP2N/1BP4P/PP1Q1PP1/RNB2RK1 b - - 1 12|e8g7|g6g5|821|h4g6 h7g6 d2h6
ytDxR|r1bq2nr/pp1nb1pp/2p1k3/8/2NpP3/8/PPP3PP/RNBQ1RK1 b - - 3 10|b7b5|g8f6|821|d1g4
1r00F|r3k2r/3b1ppp/4p3/1B1pP3/3q4/8/2P1QPPP/1R3RK1 b kq - 0 18|a8d8|d4a7|825|b5d7 d8d7 b1b8
JeMQo|6k1/1p4pp/p3p3/2P1br2/PP1p1q2/3P4/4QP2/1R2RK2 w - - 6 32|e2e4|b1b2|825|f4f2
KuqNE|2r2rk1/1bq1bp1p/ppnp1n1Q/2p1ppN1/P3P3/2BP4/BPP2PPP/R3R1K1 b - - 1 18|f6g4|f5f4|829|h6h7
tZrEm|5rk1/pp6/2pq2n1/3p1pPQ/3P1P2/6P1/PPP3K1/4R3 b - - 0 26|g8f7|b7b6|839|h5h7
IAvu2|1k4nr/ppp2p2/3p1b1p/3Pq3/2B3Q1/5P1P/PPPB2P1/2KR4 w - - 1 22|g4e4|c2c3|840|e5b2
4gjYU|1r4k1/1pp2qpp/p1pb2n1/4p3/8/P1NP1rBP/1PP2PK1/R2QR3 b - - 3 18|h7h5|e5e4|841|d1f3 f7f3 g2f3
8eUOx|6k1/2bn3p/2pq1rpB/pP1r1pN1/3Pp3/2P4P/1P2QPP1/R3R1K1 w - - 1 26|b2b4|g2g3|842|d6h2 g1f1 h2h1
Crf37|b5k1/p1p3p1/6rp/3P4/2PNp1q1/8/P2Q2PP/3R3K w - - 0 27|d2b2|h2h3|845|g4d1
MsOAR|r4rk1/1pq1p2p/p1n2PpQ/8/8/5b2/PP2BPPP/R4RK1 b - - 0 18|f3e2|f8f6|845|h6g7
C0LB7|rnb1k2r/pppp1ppp/5q2/4N3/1PB1n3/8/P1PP2PP/RNBQ2KR w kq - 2 8|d2d4|d1e2|850|f6f2
jbM7O|2kr3r/ppp5/1b2b1N1/3q3p/3P2p1/4B3/PPQ2PP1/R3R1K1 b - - 1 21|h5h4|h8e8|859|g6e7 c8b8 e7d5
FVTcr|5rk1/pp4b1/1q3rpp/3N4/8/4PnP1/PP3PKP/1R1Q1R2 b - - 2 22|b6c6|b6e6|860|d5e7 g8h7 e7c6
mnKvy|rnbq1rk1/1pp3bp/3p4/p1nPppN1/2P5/2N1B2P/PPQ1BPP1/R3K2R b KQ - 1 13|f5f4|a5a4|862|c2h7
In2vT|5rk1/1Q3p1p/1p4p1/4q3/1P6/P2r4/6PP/R2R3K w - - 0 30|d1d3|b7b6|867|e5a1 d3d1 a1d1
AfBZr|4r3/p3r1bk/1p4pp/2p5/2P1B3/4R3/P4PPP/4R1K1 b - - 0 28|g7d4|g7f6|869|e4g6 h7g6 e3e7
NkRdo|1r2k3/2q3Q1/1bp1pp2/p4p2/8/4PbP1/5P1P/1R1R2K1 w - - 2 32|g7c7|g7f6|869|b6c7 b1b8 c7b8
Hvwuo|r5r1/pp1k1p1p/2p5/3p1n2/5P2/1PPK1N2/P3R2P/R7 b - - 4 22|g8g4|f7f6|870|f3e5 d7c7 e5g4
aifGS|r1b2rk1/pp3ppp/2p3q1/Q3B3/2BP4/2P1nN2/P5PP/R4RK1 w - - 5 17|c4b3|f3h4|873|g6g2
SkZ1k|r1b1k2r/ppB2p1p/2n1p3/6nq/2BP2p1/P1P1P1P1/2Q1NP1P/R4RK1 w kq - 2 14|e2f4|h2h4|878|g5f3 g1h1 h5h2
hRMdO|1r3rk1/3nqppp/p2p4/1ppB4/3nPB2/3P3P/PPP2QP1/R4RK1 w - - 4 17|f2g3|a2a3|881|d4e2 g1h1 e2g3
4aLvH|r4rk1/p3pp1p/1pRq2p1/8/QP1P4/6PP/4PP2/3R2K1 b - - 1 23|d6d7|d6d5|884|c6g6 h7g6 a4d7
I7RpF|r2q1rk1/ppp1bppp/4p3/3n3Q/2PPN3/3B4/PP3PPP/R4RK1 b - - 0 15|d5f4|g7g6|884|e4f6 g8h8 h5h7
jF989|3rkb1Q/1pp2p2/p5np/5b2/7p/2P5/P1P2PPP/2K2B1R w - - 1 16|h8f6|h8g8|884|f8a3 c1b1 d8d1
D7Kn8|r1b1kb1r/pp1n1p1p/4p3/6B1/4pP2/2N5/P1P1B1PP/R2R3K b kq - 0 17|f7f5|h7h6|885|e2h5
HYQQ9|2r1r3/1p3p2/5k2/p2pnP2/3N4/3PR3/PPP3P1/2KR4 w - - 3 31|d1e1|d1h1|885|e5d3 e3d3 e8e1
GVw1W|rn2kb1r/pp3ppp/1qp5/4P3/4n3/7P/PPP1N1P1/R1BQKB1R w KQkq - 0 10|e2c3|d1d4|886|b6f2
o02xK|2kr3r/2p2p2/6p1/p1qP3p/Q1B5/8/5PPP/1R4K1 b - - 3 31|h8e8|d8d6|890|c4a6
MnCqv|3r1Bk1/6p1/2B5/1P5Q/p2b4/P5PP/3q1P1K/8 w - - 1 38|f8b4|h5f5|893|d2f2 c6g2 f2g1
LHBtk|r4rk1/1p3ppp/p7/8/N1qn2Q1/P7/1PP2PPP/R4RK1 w - - 4 17|b2b3|a4c3|895|d4e2 g4e2 c4e2
pZrPr|6k1/1p1qb1p1/4p2p/Pp1nPp2/2Q4P/1P3NP1/3B1PK1/8 w - - 0 32|c4d3|c4d4|897|d5f4 d2f4 d7d3
q1WNT|r2qkb1r/1pp1n2p/p1npb1p1/3Npp2/2P5/P2P2P1/1P1NPPBP/R1BQK2R b KQkq - 3 9|d8d7|f8g7|897|d5f6 e8f7 f6d7
wHQQF|5r2/p2Bp3/6Rp/k2pP3/1q1r4/7P/P3Q1P1/6K1 b - - 1 36|d4e4|d4c4|898|e2a6
1gnig|r4b1r/pppk1ppp/8/4P3/1n6/P1n2N2/1PP2PPP/R1B1K2R w KQ - 0 11|b2c3|a3b4|915|b4c2 e1e2 c2a1
QloBO|r1b3r1/ppq2p1k/2np1p1p/4pP2/2B5/1N5R/PPPQ2PP/R5K1 b - - 4 17|h7g7|g8g5|931|d2h6
xCydI|5r2/pb3p1k/1p2qR1p/1Pp3p1/2PrP1P1/P6P/4Q1B1/5R1K b - - 1 30|e6e5|e6d7|935|f6f7 f8f7 f1f7 h7g6 f7b7
H2aef|r2qk2r/pp2bpp1/4p2p/3pP3/8/1P1Q1P2/P1P2P1P/RN2R2K b kq - 1 14|e7c5|a8c8|942|d3b5 d8d7 b5c5
zZRZv|3r4/1p3pk1/p5p1/8/N7/1PR5/1P1pr1PP/3R2K1 w - - 0 28|c3c2|c3f3|955|e2e1 g1f2 e1d1
rMN5o|r1q1k2r/pp2bppp/3p1n2/2pPp1B1/2P1P3/2N2N1b/PPB2P2/R2Q1RK1 w kq - 0 15|f1e1|f3h2|956|c8g4 g1h2 g4g2
vBqLe|4k2r/pr1ppp1p/1p4p1/6q1/2P5/5Q2/PR3PPP/5RK1 b k - 1 19|b7c7|b7b8|957|f3a8 c7c8 a8c8
et2Ca|r4rk1/pp5p/6p1/2p1Qn2/P1P5/3q1B2/1P4PP/R4R1K b - - 3 25|a8e8|f5e3|960|f3d5 d3d5 e5d5
jCsIx|r4rk1/pb2qpb1/1pp5/4p1pp/2B1P3/2P3B1/PPQ2PPP/3RR1K1 w - - 0 20|f2f3|h2h3|964|e7c5 g3f2 c5c4
Z6dni|r2q2rk/pp3p1p/3p1N2/2p1n2p/4P2Q/1B2P2P/PPP1bRP1/R5K1 w - - 3 19|f2e2|b3f7|966|e5f3 g1h1 f3h4
q6JXO|6r1/pR3b2/3k4/2N5/P2PB3/7P/7K/5r2 b - - 4 37|a7a5|f7e8|966|b7d7
3Lr4V|3r2k1/p3ppb1/6pp/nppqP3/5P2/1PPrB2P/P2NQKP1/R2R4 w - - 0 25|d2f1|e3d4|970|d3d1 a1d1 d5d1
KEPe0|5r1k/1R4b1/p2P2Pp/1p5n/2p5/P4B1P/1pP5/5R1K w - - 1 32|b7f7|f1d1|971|h5g3 h1g2 g3f1
XrmmE|r3k3/p3pp2/3p1bp1/1P2qr2/N5Q1/6P1/P3PPK1/2R2R2 b q - 4 24|f5g5|e5e6|971|c1c8 a8c8 g4c8
oFMvb|r2q1rk1/pb3ppp/1p2p1n1/4P2Q/4NB2/3B4/PP3PPP/R3R1K1 b - - 0 16|g6f4|d8d3|972|e4f6 g7f6 h5h7
FRKxf|r7/kp3R1p/pq6/8/8/7P/PRQ3PK/4r3 b - - 2 30|b6d6|b6g1|974|g2g3 e1h1 h2h1
Co8jh|2r2b2/pp1b4/2pkpBq1/6P1/1P1P1P2/P5P1/4RK2/7Q b - - 4 40|f8e7|f8g7|975|f6e5
pn3jd|1r6/1q3k2/1PQp3p/2BPb1p1/4p3/7P/5PP1/1R4K1 b - - 0 33|d6c5|b7c6|976|c6e6 f7g7 e6e5
Lu0GX|2r1k1nr/1p2p2p/p2p2p1/3P1b2/5P2/2R1qR2/PQ2N1PP/4K3 b k - 0 21|e3a7|e3e4|978|c3c8 f5c8 b2h8
DVIQ3|6k1/7p/2q3p1/p3pp2/1pn5/1N1R4/P1P2PPP/BK1R4 w - - 2 28|d3d7|b1c1|980|c4a3 b1c1 c6c2
l5yZH|r3k2r/pbpp1p1p/1pn1p3/8/3q2N1/3BP1Q1/P1P3PP/R4RK1 b kq - 0 14|d4g7|d4d6|980|g4f6 g7f6 f1f6
aNSKr|r1b2rk1/pp1npp2/3p1bpp/3N4/1PP2P1B/7P/P3B1P1/1R3R1K w - - 2 20|d5e7|d5f6|987|f6e7 h4e7 f8e8 e7d6 e8e2
nskDU|4r2k/1p3qp1/7p/2BpP3/2p2n1Q/P1P5/1P4P1/4R1K1 w - - 3 42|e1f1|e1e3|987|f4e2 g1h2 f7f1
3OP6x|7k/p1p3pp/3b4/3b2q1/3P4/1N1Qr1P1/PP5P/R4RK1 w - - 0 25|d3f5|f1f5|989|e3g3 h2g3 g5g3
WXuep|5r1k/1pp3pp/3p2n1/p1bP3Q/4BqP1/PP3p1P/1B1P1P2/4R1K1 w - - 1 26|e1e3|d2d4|997|c5e3 d2e3 f4e4
SY5Ku|1r3rk1/p1p3pp/1p1p1nq1/4nR2/2P1P3/2PP2PP/P3N3/1RBQ2K1 w - - 1 17|f5g5|g3g4|1001|e5f3 g1g2 f3g5
5WPhP|2Br4/p2P1pk1/1r1n4/2pR4/6P1/6Kp/P3P3/6R1 w - - 2 44|d5c5|g3h3|1007|d6e4 g3h3 e4c5
IakJD|2k2r2/ppp2q2/2n1p2Q/3pP3/3P1r2/2P2N1R/PP2KP2/5R2 w - - 8 30|f3g5|f3e1|1007|f4f2 f1f2 f7f2
ldcsw|3r1r2/3P2pk/4Qp1p/1q2p3/2R1P3/6P1/2P3KP/3R4 w - - 4 33|c4c8|e6c6|1019|b5e2 g2g1 e2d1
Vecxk|b1r2rk1/4ppbp/p4np1/1p2P1q1/3B4/PBNQ3P/1PP3P1/3RR1K1 w - - 1 20|d3e3|g2g4|1022|g5g2
OvTad|rn1qk2r/pb1p1p2/1p1bp3/2p1n3/4P3/3P1N1P/PPP1B1P1/RNBQ1RK1 w kq - 1 12|c1g5|f3g5|1029|e5f3 f1f3 d8g5
rjhXj|r2r2k1/p6p/2pp2p1/2n2q2/2P2P2/1PB4P/P6K/R3QR2 w - - 0 26|e1e7|e1e3|1041|f5c2 h2g1 c2c3
2h5cB|r4rk1/4npp1/4qn1p/4p3/4p3/1Q1P3P/P3BPP1/R1B2RK1 w - - 0 22|d3e4|b3e6|1042|e6b3 a2b3 a8a1
KHT2T|r5k1/1pQ1Rpp1/5n1p/p7/P7/1q3NP1/5PKP/8 w - - 0 34|e7f7|c7b7|1043|b3f7 c7f7 g8f7
HUxJs|r4b2/6p1/2k2p1p/r1p1p3/P3R1PP/2P2P2/3BK3/R7 b - - 0 38|c6d5|c6d7|1045|c3c4 d5e6 d2a5
oE3bC|r2B1rk1/2R2ppp/1q6/p7/8/4PQ2/6PP/5RK1 b - - 0 26|f8d8|a8d8|1045|f3f7 g8h8 f7g7
NnJtB|4r1k1/5ppp/8/1R6/2P5/5PqP/6P1/3Qr1RK w - - 5 43|d1d7|d1d4|1048|e1g1 h1g1 e8e1
O5NCE|3qr1k1/p4p1p/1nQBp1p1/p7/2PP1P2/2n3P1/5PBP/1R4K1 w - - 1 21|b1b3|b1b2|1048|c3e2 g1f1 e2d4
yqL6L|r1b2rk1/p4ppp/2p2n2/3qp3/2P5/3BB3/P1P2PPP/R2Q1RK1 b - - 0 12|d5d6|d5e6|1062|d3h7 g8h7 d1d6
JCoPF|r2qr2k/5pp1/4p2p/pR2P2P/1nPP4/5NR1/3Q1PP1/4K3 w - - 0 24|d2f4|d2c3|1074|b4d3 e1f1 d3f4
g7hon|1k5r/1pp5/1p1pp3/5q1p/1n3P1P/1N3QP1/PPP5/2K1R3 w - - 2 25|f3c3|f3e4|1074|b4a2 c1b1 a2c3
n8ffn|r3r1k1/pp1b1ppp/1b1q4/3Bp1B1/4P3/5P2/PP1Q2PP/3RR2K b - - 0 18|d7c6|d7e6|1079|d5f7 g8f7 d2d6
GZVy5|6r1/4kpPR/2p1b3/8/2P1K3/8/4B1R1/b7 w - - 13 50|c4c5|g2g1|1082|e6d5 e4f5 d5g2
sRX1f|2r2rk1/pp2ppbp/5qp1/8/8/3Q4/PP3PPP/1RBR2K1 b - - 0 17|f8d8|c8c7|1083|d3d8 c8d8 d1d8 g7f8 c1h6
Vv2sK|4r3/ppp3p1/3p1pk1/8/3P2r1/2P5/P2B3R/5K1R w - - 0 39|h2g2|h2e2|1086|g4g2 f1g2 e8e2 g2f3 e2d2
EG41e|3r2k1/p4pp1/1pp4p/7q/PP1b2N1/5Q1P/5PP1/4R1K1 b - - 3 26|c6c5|h5d5|1088|g4f6 d4f6 f3h5
LCQ9m|3r4/5Bpk/1b3p1p/1p5P/1P2RPK1/8/3p1r2/3R4 b - - 5 39|d8d4|b6a7|1091|f7g6 h7h8 e4e8
SnoI3|6k1/pp2p2p/4Pbp1/7n/2N4q/5Q2/P5PP/4R2K w - - 11 33|e1e4|e1c1|1094|h5g3 f3g3 h4e4
rIJwr|6k1/1q4p1/4p1B1/p1p1P2Q/2p5/5PKN/1P1r3P/3r4 b - - 2 37|b7d5|b7b5|1094|h5h7 g8f8 h7h8 f8e7 h8e8
cnEPa|1R4r1/P1n2pk1/6pp/4p3/8/3Q3P/5PPK/2q5 b - - 6 35|c1a1|c1c5|1099|b8g8 g7g8 d3d8 g8g7 d8c7
VzXmA|r1br2k1/pp3nbp/2n3p1/3Qp3/4N3/2PB1N1P/Pq3PPB/R4RK1 w - - 2 16|d5b3|d5c4|1100|b2b3 a2b3 d8d3
m4vtx|r3qnk1/1pp3p1/p2pp1Np/4p3/4P1Q1/P1NPP3/1PP3PP/5RK1 b - - 0 18|e8g6|f8g6|1100|f1f8 g8f8 g4g6
2ulZ6|2r1r2k/1p4pp/b2R1pq1/p7/8/P3BP2/1P1Q1KPP/2R5 b - - 5 29|g6h5|h7h6|1104|c1c8 e8c8 d6d8 h5e8 d8e8
Am3TE|8/1p2p1k1/2p2pP1/3p4/3P4/2P1P1R1/r4q2/1QKR4 w - - 5 35|d1g1|g3f3|1105|f2d2
Fm1ju|r1b2r1k/pp4p1/2p2N2/4R3/6p1/5B2/P4PPP/4R1K1 b - - 0 23|g4f3|g7f6|1105|e5h5
32t64|7k/pp1b1pR1/3p1P2/4p2P/4P3/3r4/P1r4B/6RK b - - 4 28|d3h3|c2c8|1118|g7g8 h8h7 g1g7 h7h6 g8h8
p0G2S|r7/4kppp/pn2p3/1pP1q3/8/4Q2P/PP2K3/3R3R b - - 1 26|e5b2|e5e3|1119|d1d2 b6c4 d2b2 c4e3 e2e3
w3KLx|8/2k2r2/1b6/6R1/1pr3P1/5N1R/P4PK1/8 w - - 1 41|g5f5|h3h1|1122|c4g4 g2f1 f7f5
XIZBL|8/p5pk/1pb2r2/2p1pr1p/2P1p3/1P2P1Pq/P2RBP1P/3Q1RK1 b - - 1 32|h5h4|f5f3|1124|e2g4 h3g4 d1g4
gCBqa|1r4k1/5pp1/7p/n1qP4/8/p2B2P1/4QP1P/3R2K1 b - - 2 28|b8b2|b8d8|1125|e2e8 c5f8 d3h7 g8h7 e8f8
KAqCa|r4q1k/pp4pp/2pR4/8/3Q4/5rP1/PPP4P/4R1K1 b - - 2 22|a8e8|f3f7|1136|e1e8 f8e8 d6d8 f3f8 d8e8
w1SgI|5r1k/p6p/8/2PQpq1P/3p2p1/P4P1R/6K1/3R4 w - - 4 35|h3g3|h3h2|1136|f5c2 g2f1 c2d1
YXT97|4r1kr/pp4p1/4b1p1/1Q5p/8/3P4/PP3P2/1K5R b - - 3 30|g8h7|g8f7|1142|h1h5 g6h5 b5h5 h7g8 h5e8
kfKOY|2rr4/4pp1k/1p4pp/3pPb1P/3P4/pNP2Q2/Pq3PP1/R1R3K1 b - - 0 29|f5e4|h7g7|1156|f3f7 h7h8 h5g6 e4g6 f7g6
NuIbA|2rr2k1/p4pp1/1qp1b2p/1pR1P3/8/P3P2P/1PQ1B1P1/2R2K2 w - - 3 26|e2f3|e2g4|1158|e6c4 c5c4 b5c4
T067I|6q1/3bb2k/pp1p1rpp/3Pp3/2P1P2P/3B2QN/PP6/1K5R b - - 7 29|g8f7|g8f8|1159|h3g5 h6g5 h4g5
gNgte|3r2k1/2p2qp1/2Q5/7p/8/KPB2R1P/P1P5/1r6 b - - 10 44|d8d6|f7d7|1160|c6a8 g8h7 f3f7
0suc4|2Rr3k/6pp/p3Q3/1p4q1/4P3/PP4P1/5n1P/6K1 b - - 1 33|f2d1|h7h6|1161|e6e8 d8e8 c8e8
2XLZL|4r1k1/5ppp/1p6/1q6/1BbP4/4P3/2Q2PPP/5RK1 w - - 4 28|f1b1|f1c1|1161|c4d3 c2c1 d3b1
a4xqE|2r3k1/pprq2pp/2b1pp2/3p4/3PnP2/PQ1N2P1/1PR1BP1P/2R3K1 b - - 4 20|c6b5|d7e8|1162|c2c7 c8c7 c1c7 d7c7 b3b5
p5CGR|r6r/p4pk1/1p6/3p3q/2p3p1/2P1P3/PPQ1RPP1/4RNK1 w - - 2 29|f1g3|f2f3|1164|h5h2 g1f1 h2h1 g3h1 h8h1
vpkh9|3r1rk1/2p4p/1p3p1P/2q3p1/1p1RPb2/2B2P2/PPP2Q2/1K3R2 w - - 0 32|c3b4|d4d8|1167|c5d4 f2d4 d8d4
3ACRw|r2qkb1r/pp3ppp/3p1n2/2p1p3/2PnP1b1/2NP2P1/PP2NPBP/R1BQK2R w KQkq - 4 8|g2f1|c1e3|1168|d4f3
rrrcD|4r1k1/pp3ppp/3P4/2P5/1P2nP2/P4Q2/1q6/3R1KB1 w - - 3 35|f3d3|g1e3|1173|e4g3 d3g3 b2e2
xwAa1|1k5r/ppp3p1/3b4/3pq3/7p/2N2QP1/PP3P1P/3R2K1 w - - 0 21|d1d5|f3d5|1174|e5e1 g1g2 h4h3
JPEsY|r5k1/1pp2rp1/p2p3p/3Pp1q1/PPB1Pn2/4Q2P/2P2RPK/R7 w - - 1 21|e3g3|e3c3|1176|g5g3 h2g3 f4h5 g3h2 f7f2
m1X9H|r1b1r3/1p2q1pk/p1p1pbN1/8/3P2Q1/2P5/PP3PKP/R3R3 b - - 1 26|e7f7|e7d6|1177|g4h5 h7g8 h5h8
1pD5v|5r1k/1pp2rp1/p2p3p/4p3/3pP3/P2P3P/1PPq1PP1/1R1Q1RK1 b - - 3 23|f7f2|d2d1|1179|d1d2 f2d2 f1f8
7eKLg|3r2k1/ppp2ppp/8/8/1PP3q1/P3P3/R4PPP/2Qr1RK1 w - - 2 22|c1c2|f2f3|1180|d1f1 g1f1 d8d1 c2d1 g4d1
rjECi|6r1/1pp3rk/1p1p3p/7Q/1P2P3/P1qP1RPP/2P3K1/2R5 w - - 3 28|f3f7|c1f1|1185|c3d2 g2f3 d2c1
Xezhr|6r1/5qpk/4p2p/3pR1QR/p7/4B2P/b1r2PP1/6K1 b - - 2 35|a2b3|f7g6|1187|h5h6 g7h6 g5h6
NGbps|rnbqk2r/ppp4p/5pp1/5p2/1b1PP3/2NB4/PPP3PP/R2QK1NR b KQkq - 2 8|d8d4|f5e4|1190|d3b5 d4d7 b5d7
NS156|3r4/p2r2pp/2k5/2p5/1P1b4/6P1/PB1R3P/3R3K w - - 1 31|h1g2|d1c1|1192|d4b2 d2d7 d8d7 b4b5 c6c7
lItGF|r1b1k1nr/pppp1ppp/5q2/8/3bP3/8/PPP1QPPP/RNB1KB1R w KQkq - 5 8|b1c3|b1d2|1193|d4c3 b2c3 f6c3 e2d2 c3a1
Cy00K|1r4k1/1bp4p/p3pBp1/2p1P3/8/2P4P/P1Pr2P1/1R3R1K w - - 1 23|f1g1|f1d1|1196|b7g2 g1g2 b8b1
TTWED|r4rk1/1b1q1ppp/p3p3/2pn4/4NP2/3B1P2/PP4PP/R2Q1RK1 b - - 1 15|d5e3|d7c7|1203|e4f6 g7f6 d3h7 g8h7 d1d7
N03nI|rnbqk2r/ppp1b1pp/5B2/3pN3/2BPp3/8/PPP2PPP/RN1QK2R b KQkq - 0 7|g7f6|e7f6|1204|d1h5 e8f8 h5f7
9TXNX|r1b1kb1r/1pp1pppp/p3qn2/8/3n4/1PN4P/PBPPNPP1/R2QKB1R w KQkq - 1 8|g2g3|d2d3|1206|d4f3
JMQ99|5r1k/1b1nq1b1/p4n2/1p4Q1/3R4/P1N1P3/1P3PPP/3R2K1 b - - 3 22|h8g8|d7e5|1213|d4d7 e7d7 d1d7
rrAL2|r4r1k/pp4p1/1np2q2/3p1b2/3P1P2/2N1PP2/PPQ2R1P/R4BK1 w - - 1 20|f1d3|c2d2|1220|f6g6 f2g2 f5d3
zLvXV|rnbqkb1r/ppp2ppp/5n2/3P4/1P2p3/4P3/PB1P1PPP/RN1QKBNR b KQkq - 0 5|f8b4|f6d5|1228|d1a4 c7c6 a4b4
rTyN7|4b1rk/p5pp/q7/8/4QN2/2P5/6PP/4R2K b - - 2 30|e8c6|e8f7|1233|f4g6 h7g6 e4h4
0VmQK|6qk/2p5/R1n3rp/1p2p3/1P1r4/3PQ1PP/2P2P2/5RK1 b - - 1 31|g8c8|g8d5|1234|a6c6 g6c6 e3e5 h8g8 e5d4
lu9rc|r1bqk2r/ppp2ppp/8/8/1b1n4/4P1P1/P2B1PBP/R2QK1NR b KQkq - 2 10|d4c6|d8e7|1235|g2c6 b7c6 d2b4
MWZ9m|r1bq1rk1/1p3ppp/2nbpn2/p1ppN3/3P4/1P1BP3/PBPN1PPP/R2Q1RK1 b - - 1 9|c6e5|c5d4|1244|d4e5 d6e5 b2e5
tHrAT|r2q1rk1/ppp1bp1p/3p1B2/8/2bQ4/2N5/PPP2PPP/R4RK1 b - - 0 13|c4f1|e7f6|1254|d4g4
S5Dpl|r3k2r/pp1n1ppp/2pbBn2/q5Bb/3P3P/P1N2N2/1PP1Q3/2KR2R1 b kq - 0 16|h5f3|f7e6|1257|e6d7 e8d7 e2f3
4e0fi|rnb2rk1/5ppp/p2p4/1p1Np1q1/4P3/1N3P2/PPP3PP/R2QK2R w KQ - 0 13|d5b6|d1d2|1261|g5e3 d1e2 e3b6
L6JD1|r2r1b2/1b5Q/p3kPp1/6P1/1p1nP3/1P4NP/PBq5/R4R1K w - - 1 30|b2d4|h7b7|1261|b7e4 g3e4 c2e4 h1g1 e4d4
71UoU|r1b2k2/p2n4/1pp1p2r/3pPpqP/3P2Pb/2N2B2/PPP1K3/R2Q2NR w - - 0 20|g1h3|d1c1|1263|c8a6 d1d3 a6d3
sCA45|1r4k1/2qp2B1/p3pnP1/4b3/Np2b1r1/1P1B3R/P1PQ4/1K1R4 b - - 0 25|e4d3|e4g6|1267|h3h8 g8g7 d2h6
EbQ6Y|3r2k1/pp3pp1/2p4p/5N2/6QP/bP2P3/2q2PP1/5RK1 b - - 1 22|a3f8|a3b2|1272|f5h6 g8h7 h6f7
iXPra|r1b2rk1/pp2bppp/1qn1p3/3pP3/3PnP2/2N2N2/PP2B1PP/R1BQ1R1K w - - 1 12|a1b1|e2d3|1275|e4c3 b2c3 b6b1
Lsbz2|r2q2r1/p1b2kp1/b1p1p1Np/2p2p1P/2P2Pn1/1P2P3/PBQ1N1P1/R3K2R w KQ - 3 17|c2c3|h1h3|1276|c7a5 c3a5 d8a5
b1sCv|3rk1r1/pp3p1p/4q3/6Pp/4PB2/2Q5/P1P5/KR6 b - - 1 30|g8g6|d8c8|1276|c3h8 e8e7 b1b7
obtSx|r3k2r/1p1bbpp1/p3p3/3pq3/3n2Q1/P1NB4/1P3PPN/R1B2RK1 w kq - 0 17|h2f3|c1f4|1282|d4f3 g2f3 e5h2
RHGtR|rk6/p4RR1/3q2p1/2p5/1p6/6NP/6PK/8 b - - 4 43|a7a6|d6d8|1287|g7g8 d6d8 g8d8
D4r4h|rn2Qn2/pp4k1/2p1pr2/3q1p2/3P4/6NP/PPP2PP1/R4RK1 b - - 1 20|d5d7|f6f7|1293|g3h5 g7h6 h5f6 d7e8 f6e8
AAFGt|1r1r1k2/p4ppp/1q6/3B3n/8/1PQ1R1P1/P1P4P/3R2K1 w - - 3 23|c3d4|g1g2|1294|d8d5 d4d5 b6e3
rvQCD|2kr3r/1p1qbppp/p1np4/4pP2/5P2/2N1Q3/PPP4P/2KR1B1R b - - 0 16|d7f5|e5f4|1296|f1h3 f5h3 e3h3
UtGmG|1r1r2k1/1b1R1pp1/p3pq1p/1p6/1P6/2nQPN2/P4PPP/1B1R2K1 b - - 2 24|c3d1|d8d7|1303|d3h7 g8f8 h7h8
YlROj|r4rk1/pb2bppp/1q2pn2/2pp2N1/2P5/1P1QP3/PB1N1PPP/R4RK1 b - - 3 14|h7h6|g7g6|1303|b2f6 h6g5 f6e7
2pcnM|r1bqkb1r/pp1npppp/3p4/1Bn2N2/5P2/8/PPP1Q1PP/RNB1K2R b KQkq - 3 8|g7g6|e7e6|1304|f5d6
bB40z|3r2k1/5pp1/1q3n1p/p1p5/1pB3P1/5Q1P/PPP2P1K/4R3 w - - 0 25|e1e7|e1e3|1306|b6d6 h2g2 d6e7
DXjqH|3r2k1/pp4pp/1bp2q2/8/3PQ1B1/7P/PP4P1/3R3K b - - 2 23|d8d4|b6d4|1307|e4e8 f6f8 g4e6 g8h8 e8f8
L1LO8|2k4r/ppp3pp/2n5/2p1p3/4P3/2Pr4/PP1N1PPP/R4RK1 w - - 0 15|f1d1|d2f3|1307|h8d8 g1f1 d3d2 d1d2 d8d2
zVFBj|6n1/4k2p/4p3/4p3/8/2q1PQ2/5PPP/r1N2RK1 w - - 8 27|c1e2|f3d1|1317|a1f1 g1f1 c3a1 e2c1 a1c1
F5Hj1|r1r3k1/1b2pp2/p2p2p1/2qP4/1p2Q1PP/5B2/PPP5/2K3RR w - - 3 21|h4h5|g1d1|1328|b7d5 e4d3 d5f3
LAcj4|5rk1/p2n4/1p4qp/2pPp3/4P1pP/2P3P1/P3Br2/2KQ1RR1 w - - 9 28|e2g4|f1f2|1329|f2f1 g1f1 f8f1 d1f1 g6g4
MoPhc|rnbqk2r/ppp2ppp/3b4/3pN3/3PnB2/8/PPP1QPPP/RN2KB1R b KQkq - 2 6|f7f6|d8f6|1331|e2h5 g7g6 e5g6
hNpPl|rn1qr2k/pp6/2pb1nQp/4p3/3P4/2PB3P/PP3PP1/R3R1K1 b - - 3 16|e8g8|e5e4|1351|g6h6 f6h7 h6h7
8HTID|r2qrbk1/1b1n3p/4R1BB/pp1p4/2p5/1PP2Q2/P4PPP/RN4K1 b - - 0 19|e8e6|h7g6|1352|f3f7 g8h8 f7h7
YR5ee|6k1/1p3ppp/p5b1/3p4/1P1b4/P2P3P/5RP1/1RB1rNK1 w - - 3 25|c1b2|c1e3|1353|d4f2 g1f2 e1b1
wFhA9|4r1k1/p4ppp/Q1p5/8/8/1P3P2/PBq3PP/3R3K w - - 1 26|d1c1|d1g1|1354|c2c1 b2c1 e8e1 a6f1 e1f1
HKUrD|r3kb1r/pp3ppp/2n5/3qpb2/3pN3/3P1Q2/PPP2PPP/R1B1K1NR b KQkq - 2 10|f5g6|f5e6|1355|e4f6 g7f6 f3d5
shWLa|r1b2rk1/pp1qppb1/3p1n2/2p3N1/3PN2Q/2P1P3/PP3PPP/R4RK1 b - - 4 16|d7g4|d7f5|1359|e4f6 e7f6 h4h7
ZwR4q|4rk2/4rpp1/p6p/P7/2pPBn2/2Pb1P1P/3N1KP1/R3R3 w - - 3 32|e4c6|g2g3|1364|e7e2 e1e2 e8e2
zPHex|2r3k1/2r3bp/1q2p1p1/p2p2P1/B2P1P2/1P2Q3/2P2R1P/3R3K w - - 5 37|d1e1|f2e2|1369|g7d4 e3e6 b6e6 e1e6 d4f2
LKikI|r4r2/pn2bkpQ/1p2pq2/2p5/8/P1B4R/1P3PPP/R5K1 b - - 3 23|f6g6|f8h8|1379|h3f3 e7f6 f3f6 g6f6 c3f6
7HIp5|2q1r1k1/1ppn1pp1/7p/3NR3/3Q4/1P5P/P1P3P1/5RK1 b - - 0 24|e8e5|d7e5|1383|d4e5 d7e5 d5e7 g8f8 e7c8
HhHqN|4r2k/2p3p1/1p4qp/pQ1pPR2/P3n3/2P4P/1P4PK/4R3 w - - 1 31|b5d7|b5f1|1387|g6g3 h2g1 g3e1 f5f1 e1e3
kzPWx|r3k2r/pp3ppp/q3pn2/1b6/1b1P4/2NN1Q2/PP3PPP/1BR1K2R b Kkq - 4 16|b5c6|b4d6|1388|d3b4 c6f3 b4a6 b7a6 g2f3
Hf4vl|1n3rk1/p3r1p1/1p2p2p/1Bp5/Q1Pq4/4R3/P4PPP/3R2K1 b - - 5 25|d4f6|d4b2|1392|e3f3 f6e5 f3f8 g8f8 d1d8
lEYVF|1r1r1k2/pB3ppp/3P1q2/3Qp3/1P2Pb2/P4NnP/6P1/3RR1K1 w - - 3 26|d6d7|b7c6|1394|f6b6 d5c5 b6c5 b4c5 b8b7
RFnYd|3r2k1/p5r1/2P4p/8/1QP2p2/5P1B/P4q1P/4R2K w - - 1 31|c6c7|e1f1|1397|f2f3 h3g2 f3g2
tawIL|r4kr1/ppp2p1p/1b1q1p2/3P4/Q1Bn2N1/8/PP3PPP/RN3RK1 w - - 1 15|g4e3|a4d1|1398|d4f3 g1h1 d6h2
SEc3V|1n3rk1/Q5pp/2p5/P3p3/R1PBqpPK/8/5P1P/6R1 w - - 0 26|d4c5|a7e7|1399|g7g5 h4h3 e4f3 g1g3 f4g3
LvFfC|r7/pppb2kp/2n3p1/3pr1qn/5P2/3B3P/PPP1N1PQ/R3R1K1 b - - 0 22|e5e2|h5f4|1402|f4g5 e2e1 a1e1
wjlok|r4rk1/pbq1pp1p/1p3bp1/3P4/8/P1NP2PP/1PPQ1PB1/R3K2R w KQ - 2 15|c3b5|d3d4|1406|c7e5 d2e3 e5b2 e1g1 b2b5
D9gLh|2kr1b1r/Qppbpp2/3q4/3p2Np/3P4/2PnP1P1/PP1N1PPR/R4K2 b - - 1 16|d7f5|d7e8|1412|g5f7 d6a6 a7a6
gPqw5|1n3b2/RP1r1kpp/1n2pp2/8/2pPN3/2P4P/1P3PP1/R5K1 w - - 8 30|a1a6|a1a5|1414|b8a6 a7a6 d7b7
MZ4I7|3r2r1/pp4k1/2pb1p2/8/3PPp1R/3B1K1P/PP6/3R4 b - - 2 32|g8h8|g7f8|1417|d1g1 g7f7 d3c4 f7e8 h4h8
Iwe3m|6k1/p4p1r/1bN2Qp1/1Pp5/r7/5KP1/8/8 b - - 5 41|c5c4|g8f8|1419|c6e7 g8f8 e7g6 f8g8 g6e7
boHLf|5nk1/4r2p/3q1pp1/p7/3P2Q1/2P2P2/PPBK4/7R w - - 0 25|h1e1|g4h4|1425|d6h2 d2d1 e7e1 d1e1 h2c2
cYqcb|2bq1rk1/5ppn/5b1p/1N1P4/pPp1Pn2/P5P1/2RQN2P/5RK1 w - - 0 28|e2f4|g3f4|1430|d8b6 d2f2 b6b5
mbcwF|8/4kp2/3p1p2/pBrPpP2/Pp3bPr/3R3R/1PP5/1K6 b - - 0 30|h4g4|h4h3|1430|h3h8 c5b5 a4b5
AUyPV|r1b1kb1r/pp3ppp/2p1pn2/4q3/8/8/PPPNBPPP/R1BQK2R b KQkq - 1 9|f8d6|f8c5|1433|d2c4 d6b4 c2c3
2Ps6V|r1bq1rk1/np1p1pp1/p3pb1p/8/Q3N3/3B4/PPP2PPP/R1B2RK1 b - - 1 14|b7b5|f6e5|1435|e4f6 d8f6 a4e4
GsCKU|6k1/1p4rp/p4Rp1/2pP4/2P1r2Q/3q4/PP4PP/R6K w - - 0 27|a1f1|h4f2|1440|d3f1 f6f1 e4h4
Yr2uV|2b3k1/4qp1p/4p1pB/4P3/2pP4/2P2Q2/1r4PP/4R1K1 w - - 2 30|e1e2|e1a1|1440|b2b1 g1f2 e7h4 f3g3 h4h6
0yUI9|2r3k1/5rpp/p2p4/2nP1P1q/4P2b/2P4R/P1K3QP/4B1R1 b - - 4 32|c5a4|c8b8|1445|h3h4 h5h4 e1h4
P409H|8/1p2rppk/2p1qn1p/8/2NQP3/1P3P2/P5PP/3R2K1 w - - 1 30|d4d6|d4c5|1447|e7d7 d6e6 d7d1 g1f2 f7e6
3LAaS|6k1/6bp/1p6/1P1q4/Pp1prrQ1/1P5P/6BK/4R3 w - - 0 32|g4f4|g2e4|1448|g7e5 e1e4 e5f4
KuEf0|3r2k1/2Q1Rpp1/1p3q1p/1P1b4/8/5N1P/5PP1/6K1 b - - 2 33|f6d6|d8a8|1449|e7e8 d8e8 c7d6
zipE0|r1bq1rk1/pp2Bppp/2np4/4p3/2B1n3/4NN2/PP2QPPP/R4RK1 b - - 0 12|d8e7|c6e7|1456|e3d5 e7d8 e2e4
vHAmD|6k1/1R5R/p5B1/2ppb3/P7/4nrPP/7K/8 w - - 5 39|b7a7|h7f7|1457|e5g3 h2g1 f3f1
pei5Y|4r3/p4p1p/6pk/2N1n3/3Q4/PP4qP/6P1/3R3K w - - 2 30|d1f1|d4d6|1459|e5f3 f1f3 e8e1 d4g1 e1g1
l2n8w|5rk1/p3nppp/1p1qp3/8/3r4/PQ3B2/1P3PPP/2RR2K1 b - - 1 20|f8d8|e7f5|1465|d1d4 d6d4 c1d1 d4d1 f3d1
WQ8hM|2r2rk1/4Qppp/p7/1p5P/2q5/4R3/P4PP1/3R2K1 b - - 0 28|c8c7|h7h6|1469|e7f8 g8f8 d1d8
qbUWX|r4rk1/1Qpqp2p/p4np1/3p4/3P4/2P5/PP1N1PPP/R4RK1 w - - 0 15|d2f3|b7b3|1471|f8b8 b7a8 b8a8
rvkne|2kr3r/1p5p/p7/P1p2pR1/qnB1p3/3PRb1P/1PPQ1P1B/2K5 w - - 1 25|d2c3|c1b1|1472|a4a1 c1d2 a1d1
mleHw|1r3rk1/p1p1qppp/b1p1p3/P2p4/P2P4/2N1PN1P/2PQ1PP1/2K1R2R w - - 3 18|f3e5|d2d1|1474|e7a3 c1d1 a3a1 d2c1 a1c3
6TkkB|r2q1rk1/pb2bppp/8/n1p1p3/B3N3/3P4/PPP2PPP/R1BQ1RK1 w - - 0 14|d1g4|d1e2|1476|f7f5 g4e2 f5e4
K2uHe|5r2/1b4pk/p6p/2q1r3/R2N2Q1/2P5/1P3PPP/5RK1 w - - 0 24|d4e6|g4d1|1477|c5f2 f1f2 e5e1 f2f1 e1f1
ghb46|1k6/pppq2pp/2nb4/3p4/Q6P/2P1PrP1/PP3PK1/3R1R2 w - - 0 18|g2f3|d1d5|1482|c6e5 f3g2 d7a4
ZkDCE|8/pkp5/1pn2p2/3r4/3Pq3/1PB3Q1/2PR2PP/6K1 w - - 6 26|g3d3|g3f2|1483|e4e1 d3f1 e1e3 f1f2 e3c3
8kig7|2kr2r1/1pp2R1p/p1n5/3p4/3Pn2q/2PQ3P/PPN4B/1K2R3 b - - 0 22|g8g2|d8d7|1484|f7c7 c8b8 c7h7 g2h2 h7h4
eDdMQ|q4rk1/2rnbppp/BpbNp3/4P3/5B2/8/PP2QPPP/2RR2K1 w - - 3 19|d6b5|a6b5|1486|a8a6 c1c6 c7c6
IsCtg|r4b1r/ppkq2pp/2p2n2/4p1B1/3nP3/1BN4Q/PPP2PPP/R4RK1 w - - 6 14|a1d1|h3g3|1494|d7h3 g2h3 d4f3 g1h1 f3g5
GCO4Z|r4rk1/pp2bp1p/1q2pp1Q/n2p4/3P3P/1PP2N2/P4PP1/RN2K2R b KQ - 0 18|g8h8|e6e5|1499|f3g5 f6g5 h4g5 e6e5 h6h7
zNEmB|r3k2r/pppbbp1p/4pp2/7Q/3q4/3B4/PPPB1PPP/R3R1K1 b kq - 5 14|f6f5|d4c5|1500|d2c3 d4g4 h5g4 f5g4 c3h8
OWicl|2k4r/p2rqp1p/1pp4p/5Q2/3RP3/2P5/5PPP/4R1K1 b - - 1 20|c8c7|h8d8|1502|d4d7 e7d7 f5e5 c7b7 e5h8
WYMpm|5rk1/5p1p/b3pqp1/p7/1p1P2n1/P3PNP1/1PQ3P1/1BR1K3 w - - 2 28|c2c6|c2e4|1508|f8c8 c6c8 a6c8 c1c8 g8g7
YzSRD|3r1rk1/5ppp/2nNq3/p2R2P1/4p1Q1/1pP1P2P/1P3P2/2KR4 w - - 6 28|g4e4|g4e6|1508|d8d6 e4e6 d6e6
JQySE|4rr1k/pp4pp/1np1B3/3p4/3P4/P1P2qP1/2P1RP1P/R2Q2K1 w - - 1 22|e6g4|d1d3|1512|f3g4 e2e8 g4d1 a1d1 f8e8
IvWcH|1brq2k1/1R3pp1/Q3p2p/3p4/8/2rP2P1/P4P1P/3RN1K1 b - - 4 28|c3c1|b8d6|1518|b7b8 c8b8 d1c1
BDVyy|8/6kp/p4pp1/q1p1p3/2Bn1P2/2pN4/PrP3PP/K1Q1R3 w - - 3 32|f4e5|d3b2|1519|d4c2 c1c2 b2c2
mmj5v|3r1r2/R2b2k1/3p4/1p1Ppn2/2p1Np1q/2P5/1PB1QPP1/4R1K1 w - - 6 33|e4d2|g2g3|1519|f8h8 e2g4 h4g4
GcV2R|r2q1rk1/4bppp/p1p1pn2/2p5/4NP2/3P4/PPP3PP/R1BQ1RK1 w - - 2 15|b2b3|e4d2|1527|d8d4 c1e3 d4e3
0gjXA|r2q1rk1/pp1n1ppp/2p1pb2/8/3P1B2/2PBRQ2/PP3PPP/R5K1 b - - 5 13|d7b6|g7g6|1528|d3h7 g8h7 f3h5 h7g8 e3h3
IxO2g|3rr1k1/2p2pp1/p1n1b2p/1p2p3/4Pq2/P1PP1N1P/1PBN2P1/R3Q2K b - - 8 23|f7f5|a6a5|1528|g2g3 f4f3 d2f3
BGvhW|8/pp2prk1/3p1rp1/2pP3p/2P4q/1P2Q2B/P1R2P2/5RK1 w - - 7 31|c2d2|c2c3|1535|f6f3 e3f3 f7f3
oLNEn|5b1r/1k3pp1/2n1b2p/1p1p4/4P3/1BN1B3/rPP2PPP/R5K1 w - - 0 23|a1a2|c3a2|1541|d5d4 b3e6 f7e6 c3b5 d4e3
uccNU|r5k1/3p1pp1/p1p4p/1pP3q1/1P3N1n/PB2r2P/1BP3P1/R4Q1K w - - 2 23|a1e1|a1d1|1546|e3e1 f1e1 g5f4
mRZ9F|r4r2/1b4k1/p4p1R/1p4p1/2pP4/2P1P1PQ/5P2/R3KBq1 b Q - 4 24|f8h8|b7e4|1549|h6h8 a8h8 h3d7 g7g6 d7b7
E1hNa|4r2k/5ppp/2r1qn2/5R2/2NQ4/1P6/3P2PP/5RK1 w - - 4 25|f5e5|f5f3|1552|c6c4 b3c4 e6e5 d4e5 e8e5
FpqhV|r3kb1r/pp2nppp/1qn1p3/1B1pP3/Q2P4/5P2/PP1B1P1P/RN3RK1 b kq - 2 11|e7f5|a7a6|1553|d2a5 b6b5 a4b5
eZgm0|rn1q1rk1/pp3pbp/2p3p1/3np3/3P2b1/2N1P1P1/PP2NPBP/R1BQ1RK1 w - - 0 10|d4e5|c3d5|1558|d5c3 b2c3 d8d1 f1d1 g4e2
0Dz3F|r3r1kb/pp1bqp1p/3p1npB/3P4/PP1pPQ2/3B1P2/6PP/RN3RK1 w - - 2 18|b1d2|f4d2|1562|f6h5 f4g5 h8f6
8JJ2e|5b2/ppk3p1/2p2p1p/4r3/3QP1PP/8/1PP5/qNKR4 b - - 5 27|f8c5|f8e7|1579|d4d8
jEFuA|4r1k1/1p4p1/1Pp1q1pp/2PpN1n1/3P4/2N3P1/5PKP/Q3B3 w - - 4 28|e1d2|a1d1|1580|e6h3 g2g1 e8e5 d2g5 e5g5
r35Mk|1r2kb1r/6p1/p1pp4/2p1p1qn/4P2p/1P3P1P/P1PN1BP1/R2Q1RK1 w k - 1 17|d2c4|g1h1|1581|h5f4 c4e3 f4h3 g1h2 h3f2
hRzyK|r2q2k1/ppp2pP1/2n5/4r3/2Pp1Q2/P6P/1P4P1/2R2RK1 b - - 1 21|d8e7|f7f6|1586|f4h6 f7f5 h6h8 g8f7 h8a8
MOr7Z|2q1r1k1/4rp1p/p4Qp1/2pB1b2/1p6/3P3P/PPP2PPK/R4R2 w - - 5 23|f1e1|h2g1|1594|c8c7 g2g3 e7e1 a1e1 e8e1
qoK5Q|3r4/1bq2pkp/p2N1np1/2p5/8/P4N2/1P1Q1PPP/3R2K1 b - - 4 23|f6e4|g7g8|1594|d6f5 g6f5 d2d8
dv6HN|3rr1k1/1pp2p2/p4qp1/7p/1PPRp1b1/P3P3/2Q1BPPP/5RK1 w - - 1 20|d4e4|d4d8|1597|e8e4 c2e4 g4e2
s4ZFo|7k/p1p3p1/2Qp3p/2bB4/4Nr2/2P2q2/Pr3P1P/3R1RK1 w - - 0 23|e4g3|h2h3|1598|c5f2 f1f2 f3f2 g1h1 f2h2
tAEfX|5r2/r4p1k/p2Q1npp/Pp6/1P6/2P1qN1P/6P1/R4R1K b - - 2 25|f6e4|e3e7|1614|d6f8 e4g3 h1h2 g3f1 a1f1
QGe1z|3rr1k1/2n2pb1/4qn2/pN1p2p1/2p4p/PP1QP2P/1B1RNPP1/3R2K1 w - - 0 24|b5c7|b3c4|1617|c4d3 c7e6 d3e2
ATVGc|r3k1nr/2pq1ppp/pbn1p3/1P1pP3/3P1Pb1/1B3N2/1PP3PP/RNBQ1RK1 b kq - 0 11|g4f3|c6d4|1629|b5c6 f3d1 c6d7
xfnxI|r2qkb1r/pp3ppp/2n2n2/2p1p3/2B1P1b1/2N2N2/PPPP2PP/R1BQ1RK1 w kq - 6 8|h2h3|d2d3|1633|g4f3 d1f3 d8d4 f1f2 d4c4
chpkX|2k4r/pp2p3/2n3q1/8/2QP2p1/6P1/P2NPPK1/2R5 w - - 0 26|c1h1|e2e3|1634|h8h1 g2h1 g6h6 h1g2 h6d2
5gLml|r1b2r2/1p3n1k/1qn1pQ2/p2p4/1P1P3P/2P1PN2/P4PP1/R3K2R b KQ - 4 19|b6d8|c6e7|1639|f3g5 f7g5 h4g5 h7g8 h1h8
vg1sc|2r1k2r/1pqnbppp/p3p3/3pP3/1n1P1P2/N4N1P/PP1BQ1P1/R3K2R w KQk - 6 16|a1c1|h3h4|1643|c7c1 d2c1 c8c1 e1f2 c1h1
I2kAZ|rnb1r1k1/pp3ppp/2p2p2/8/3P4/2PBqN2/PP1Q1RPP/R5K1 b - - 1 13|c8g4|e3e7|1651|a1e1 e3e1 f3e1
0IiaD|r5k1/1p3ppp/p1b1p3/2b5/1q2P3/1P3N2/P1P2PPP/3NQRK1 b - - 0 19|c6e4|b4e4|1652|c2c3 b4b6 e1e4
Ezwjg|6k1/pp4pp/2p5/2Pr2P1/3Bpr2/8/PP6/3RR1K1 w - - 0 29|d4e3|d1d2|1655|d5g5 g1h2 f4h4
z2ukU|r2qr1k1/pQ1nbppp/8/3p2B1/3Pn3/5N2/PP3PPP/RN2R1K1 w - - 3 15|b7d5|g5e7|1655|e4g5 f3g5 e7g5 e1e8 d8e8
R1Vok|2kr3r/p1p2ppp/1pnbp3/8/Q2Pq3/2P2N2/PP3KPP/R1B4R b - - 4 14|f7f6|c8b7|1658|h1e1 e4d5 c3c4
Axe5U|2r3k1/5ppp/8/3Q4/3Pn3/2p2qP1/2R2P2/2R2K2 w - - 1 33|d5d7|f1g1|1661|e4g3 f1g1 f3h1
jI4O6|r2r2k1/pQ2Rp1p/2p3p1/3q4/8/P6P/5PP1/4R1K1 b - - 3 24|c6c5|a7a5|1676|e7e8 d8e8 e1e8 a8e8 b7d5
Uf3pP|4k2r/p1q2p2/1pp1p3/5nn1/6Pp/2P2P2/PPQ2KP1/3RR3 w k - 0 28|c2f5|g4f5|1679|c7g3 f2f1 h4h3
KXZDV|r1bqrnk1/pp3ppp/2pb1n2/3pN3/3P1P2/3BB1N1/PPP3PP/R2Q1RK1 b - - 0 12|f6g4|f6e4|1681|e5g4 c8g4 d1g4 e8e3 g3f5
NRiRo|rnbqk2r/p1p2ppp/1p2pb2/3p4/3P4/2P1PN1P/PP3PP1/RN1QKB1R b KQkq - 0 7|c8a6|c8b7|1683|f1a6 b8a6 d1a4 d8d7 a4a6
GgZL9|2r1k2r/3nq3/3pN1bp/p1pB2p1/Pp2n1P1/4Q2P/1PP5/R2NKR2 b Qk - 3 27|d7b6|d7f6|1686|d5e4 g6e4 e3e4
ugJg8|3k4/1Q2r1p1/p4p2/1p2b3/7q/2P2B2/1P1r2PP/R3R2K w - - 7 31|b7b6|b7a8|1687|e5c7 b6c7 e7c7
SjFAH|rn2k1nr/p1pp1p1p/1p1bp3/6p1/2BP1P1q/2P2Q2/PP3P1P/RNB1R2K b kq - 1 11|d6f4|g5f4|1689|c1f4 h4f4 f3a8
3eMXi|4r1k1/5ppp/2p5/3p4/P2P3Q/4qPP1/1r5P/R2B1R1K w - - 1 30|f1g1|a4a5|1693|e3g1 h1g1 e8e1
WJUHq|rn1qk2r/pp3ppp/4b3/3pPpN1/8/2N5/PP2RbPP/R1BQ3K b kq - 1 13|f2h4|f2c5|1697|d1a4 b8c6 a4h4
a9nbL|2kr2r1/1pp2p1p/p2q3b/3N1p2/Q1Pn4/7B/PP3PPP/R4RK1 w - - 2 17|a1d1|a4d1|1699|d4f3 g1h1 d6h2
Vyc2r|rnbqkbnr/pp4pp/2p1p3/3p1p2/3P4/1P2PN2/P1P2PPP/RNBQKB1R w KQkq - 0 5|c1a3|f1d3|1703|f8a3 b1a3 d8a5 d1d2 a5a3
4bwFl|1k1r2r1/ppp5/6qb/3bBnpR/3Pp1B1/P3P2N/1P3P2/R2QK3 b Q - 1 23|g8e8|f5g7|1705|g4f5 g6f5 h5h6
2N9Es|1k1r3r/p2n1pp1/1pp2qp1/4p3/8/P1B1Q2P/1PP2PP1/3RR1K1 b - - 1 22|g6g5|b8b7|1707|d1d7 d8d7 c3e5 b8b7 e5f6
97Xa3|r1b1k2r/ppQ2ppp/8/2b1P3/2q1n3/5N1P/P4PP1/RNB2RK1 w kq - 0 17|c1a3|c1e3|1709|c5f2 f1f2 c4c7
Wh2nu|r1b2rk1/pp3pp1/2pq1n1p/2bp4/3N3B/1B3P2/PPP3PP/R2QR2K b - - 3 15|c8d7|c5b6|1716|h4g3 d6g3 h2g3
xxcQU|r3kb2/4p2p/p1p1p3/2P4q/5Q2/2N2PB1/PPb2KP1/R7 w q - 0 23|a1c1|a1e1|1717|f8h6 f4h6 h5h6
XLlPc|r2qkb1r/1p3ppp/p1n1pn2/2pp4/2PP2b1/1QN1PN2/PP2BPPP/R1B1K2R w KQkq - 2 8|b3b7|c4d5|1729|c6a5 b7a8 d8a8
F4Nvz|r2q1rk1/pp4pp/4pn2/4p3/1b2P1P1/2N3QP/PPPnN3/2KR3R w - - 0 17|d1d2|g3e5|1734|d8d2 c1d2 f6e4 d2e3 e4g3
hHruh|2r2k1r/p4pp1/3bpn1p/8/3P4/2PB1Q1P/qP1B1PP1/2KR3R w - - 0 18|f3b7|c3c4|1738|c8b8 b7b8 d6b8
sN16e|2q2b1k/1p1r2p1/p1r2nQ1/3pp1B1/4P3/P1N2P1P/1P1R1P1K/6R1 w - - 0 29|e4d5|g5f6|1753|f6g4 g1g4 c6g6
kggGM|1r5r/3kbp1p/p1nppp2/1p1B2q1/4P3/1N6/PPP2QPP/1K1R3R b - - 3 18|h8c8|b8c8|1756|d5c6 c8c6 f2a7 c6c7 a7b8
PhAhL|r2q2k1/5ppp/2r1p3/3n1bb1/1ppP4/2P2BB1/1P1N1PPP/R2QR1K1 w - - 0 21|c3b4|a1a8|1759|a8a1 d1a1 g5d2 f3d5 e6d5
zlJuO|2kr3r/ppp2Ppp/2n2nb1/q7/5N2/PBN1bP2/1PPB2PP/R2QK2R w KQ - 1 15|f4g6|d2e3|1760|e3d2 d1d2 d8d2 g6h8 d2d8
wMJtX|2r2rk1/pp1bbppp/1qn1p3/3pPB2/3p4/BPP4N/P4PPP/RN1Q1RK1 b - - 0 13|e7a3|e6f5|1762|f5h7 g8h7 d1h5 h7g8 h3g5
nxrAx|rn2k2r/p1p2ppp/1p1bp1q1/3p2B1/3P2Q1/5N2/PPP2PPP/4RRK1 b kq - 7 13|b8d7|h7h6|1764|f3h4 h7h5 h4g6 h5g4 g6h8
xuC5z|k1rnR3/pp6/8/2NQ2Pp/5P2/8/PP3q2/K4n2 b - - 0 36|f1e3|a7a6|1764|d5b7 d8b7 e8c8
RWyql|2kr3r/Qpq5/2p1p3/1P1p3p/P4pP1/5K1P/2P2P2/R4R2 w - - 0 27|b5b6|g4g5|1773|h5g4 h3g4 h8h3
M2wee|4r1k1/2q2p1p/p1n3p1/1p1nb1B1/2p1N3/P1P2P1Q/1PB2P1P/R5K1 b - - 3 23|d5f4|f7f5|1777|g5f4 e5f4 e4f6
w73uS|4kn2/1n3p2/4pP2/p1p3QP/PpP1q3/1P4P1/1B3P2/6K1 b - - 2 34|b7d6|e4c2|1779|g5c5 e4b1 g1g2
4ozbb|4rb2/pb2q1p1/1k3nQ1/1p1nPRN1/2pp4/6P1/PP4BP/5RK1 b - - 1 24|d5e3|d4d3|1788|e5f6 g7f6 f5f6
Btmxx|r3k2r/ppp2ppp/5n2/2b1p2q/3n2b1/1BN2PB1/PPP1N1PP/R2Q1RK1 w kq - 0 15|f3g4|e2d4|1792|d4e2 g1h1 e2g3
oa2HE|3R4/pq4pp/4ppk1/8/1P3P2/P1r3Pb/5Q1P/3R2K1 w - - 4 41|d8d7|d8d3|1800|b7d7 d1d7 c3c1 f2e1 c1e1
3ZEzr|5r2/5p2/p3pNnk/1p2q3/1P6/P4Q1P/5P2/6RK b - - 10 36|e5f4|e5d4|1801|g1g6 f7g6 f3f4
9Puof|r7/pp1b3k/2p1pqrp/2P5/3P1b2/8/PPB1QPP1/R4RK1 b - - 1 23|f6h4|f6g5|1824|c2g6 h7g6 g2g3
p4Ft6|r1b2rk1/2p2pp1/p6p/Bp2pP2/4n3/P3b3/BPP1N1PP/1K1R1R2 b - - 3 18|e3b6|c8b7|1838|a5b6 c7b6 a2d5 a8a7 d5e4
KNzSW|1r4rk/1b3R2/p2p2p1/4q2n/3p2NQ/1B2p2P/PP4P1/3R2K1 b - - 6 36|e5e4|e5g3|1844|f7h7 h8h7 g4f6 h7h6 f6e4
MH4vs|4r2k/2p4p/4q1p1/p4b2/1p1bNQ2/1P5P/P1B2PP1/4R1K1 w - - 0 28|f4d2|g2g4|1845|d4c3 d2d1 c3e1
mBmm4|2r1k2r/pq3ppp/4pb2/2B5/8/1PpQ1PP1/P1P1P2P/R4RK1 w k - 1 18|c5d4|d3e3|1846|c8d8 e2e3 e6e5 f3f4 e5d4
1F1l7|rn1qr1k1/pp1b1ppp/5b2/3p4/Q7/5N2/PPPPBPPP/R1B1R1K1 w - - 2 13|e2b5|a4b3|1848|e8e1 f3e1 d8e8 e1f3 d7b5
q7yt7|5rk1/p5pp/1p1p1r2/3Pp3/1P1bP3/P5P1/4BP1P/2R2RK1 w - - 1 22|c1c7|e2g4|1849|f6f2 f1f2 f8f2 g1h1 f2e2
SznSF|2r5/pQ6/4qpkp/3p2p1/P1r5/4P1P1/2R2PP1/2R3K1 w - - 2 30|b7c8|c2c4|1864|e6c8 c2c4 d5c4
oMt0D|6k1/pp2rpbp/6p1/q7/P1Q5/7P/5RP1/2R2K2 w - - 1 23|c4c5|c4b5|1869|e7e1 c1e1 a5c5
ayiNM|2r1r1k1/1b5p/pq2ppp1/1p1n2B1/3bN3/P7/BP2QPPP/3RR1K1 w - - 0 25|a2d5|d1d4|1872|e6d5 e4f6 d4f6 e2e8 c8e8
ccQ3P|r5k1/p7/1p6/3p1Q2/P4n1q/6r1/7P/R5RK b - - 1 34|g3g2|f4e2|1877|g1g2 f4g2 f5d5
bjA7W|Q4bk1/p4p1p/6p1/2p1r3/8/3P2P1/PPPBqP1P/R6K w - - 1 24|a1e1|d2e3|1883|e2f2 h2h4 e5e1
69U30|2r3k1/p2n1pbp/3q2p1/2pP4/4rP2/1P2BN2/P3QKPP/1R1R4 w - - 1 20|f3d2|e2d3|1938|e4e3 e2e3 g7d4
k9q2F|8/1r2pk2/1q1nNppQ/2pP3p/p1P4P/P5P1/5P2/2N1n2K b - - 1 34|d6f5|b7b8|1944|h6f8
R6YPX|k1r4r/pp6/7p/1q1p2p1/3Rp1Q1/PP5P/1P3PP1/1K3R2 w - - 1 31|f1c1|g4d1|1957|c8c1 b1c1 b5c5 c1b1 c5d4
MO6cq|r3k2r/ppp1qppp/2npb3/3QP3/2B5/N3KN2/PPP3PP/R6R w kq - 2 11|d5e4|d5b5|1961|d6d5 c4d5 e7c5
BTJQj|r5k1/ppp2ppp/8/2b1r3/3q4/1Q1P1BP1/PP5P/2KR1R2 b - - 1 16|d4b4|d4d6|1966|d3d4 b4b3 a2b3 c5d4 d1d4
n0dsT|r4k1r/pp4p1/2p3p1/6qp/3PQ2b/2N5/PP3P2/2R3RK b - - 1 23|a8e8|g5e7|1992|g1g5 e8e4 c3e4 h4g5 e4g5
u294f|1r3q1r/p3RNpk/3p2pp/2p2b2/4R3/2Q5/PB3PPP/6K1 b - - 0 27|f5e4|b8b2|2008|f7g5 h6g5 e7g7 f8g7 c3g7
ELrS2|2r1r3/3n1pk1/1q2p2p/3p3P/p1pP1Q2/P1P3N1/1P2R1P1/4R1K1 b - - 0 27|b6c7|e8g8|2015|g3f5 e6f5 f4c7 c8c7 e2e8
SLWoS|5rk1/R5p1/4p1p1/4P3/3P4/P4rPp/1B5P/2R4K w - - 0 35|h1g1|c1g1|2023|f3f2 a7a8 f2g2 g1h1 f8a8
m8yBX|7k/pp4pp/5b2/4pP2/1P2P1QP/2qr4/P5R1/4R2K w - - 0 32|e1e2|e1g1|2038|d3h3 g2h2 h3g3 g4g3 c3g3
okOOn|3rr1k1/ppqn3p/2pR2pQ/5p2/2P2N2/6P1/PP3P1P/2KR4 b - - 6 20|d7e5|d7c5|2061|f4e6 d8d6 e6c7 d6d1 c1d1
JbfAW|1r1q1r2/3b1p1k/p3pb2/3p3P/5Q2/4PN2/PP1N1P2/1K4RR w - - 2 24|f3e5|d2b3|2068|b8b2 b1b2 d8b8 b2c2 f6e5
QQyBc|2rq1rk1/p4ppp/bpn1pn2/2bp4/2P5/1P3NP1/PB1NPPBP/2RQ1RK1 w - - 0 12|f1e1|a2a3|2079|c5f2 g1f2 f6g4 f2g1 g4e3
LVZdH|rnbq1rk1/pp3p1p/5bpQ/3p4/3N4/2BB4/PPP2PPP/R4RK1 b - - 1 14|f6g7|f6g5|2082|h6g7 g8g7 d4f5 g7g8 f5h6
ja1xr|8/1R2brkp/4Q1n1/8/8/7P/2q3P1/R6K w - - 0 29|a1a7|a1e1|2084|c2d1 h1h2 e7d6 e6d6 d1d6
R9UTM|rnbqkb1r/pp1ppppp/8/2p1N3/4n3/2P5/PP1P1PPP/RNBQKB1R b KQkq - 1 4|d7d6|e7e6|2095|d1a4 b8c6 e5c6
96ytd|4r2k/pq1nrpp1/1p1p3p/2p1P3/2P5/1P1BRQ2/P4PPP/4R1K1 b - - 0 22|d7e5|b7f3|2153|f3b7 e7b7 f2f4 b7e7 f4e5
xXrbw|r5k1/pb3p1p/4p1p1/q7/8/7P/P3QPP1/3R1BK1 b - - 0 27|a8d8|a8c8|2171|e2b5 a5c7 d1d8 c7d8 b5b7
t3CzH|1k3r2/ppp2rpp/8/6q1/3P1n2/1PP1Q3/P4RPP/B4RK1 w - - 5 27|a1b2|g1h1|2173|g5g2 f2g2 f4h3 g1h1 f7f1
RLkSD|1k2r2r/pp6/8/2pR4/P1P5/3P1QPp/1q5P/5R1K w - - 0 28|d5d7|d5f5|2174|h8f8 f3b7 b2b7 d7b7 b8b7
`;

export const BLUNDER_POSITIONS: BlunderPosition[] = ROWS.trim()
  .split('\n')
  .map((row) => {
    const [id, fen, bad, good, rating, line] = row.split('|');
    return { id, fen, bad, good, rating: Number(rating), line: line.split(' ') };
  });
