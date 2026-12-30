// Written by scripts/build-opening-lines.ts from trainerOpeningsSource.ts: do not change it by hand.
// First the opening with the moves of its picture, then its lines: the id, the title, the last position, the moves.
export const OPENING_ROWS = `
italian-game||r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 f1c4:Bc4
italian-game:fkhjgm|Two Knights: the sharp line|r1bqkb1r/ppp2ppp/5n2/n2Pp1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - 1 6|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 f1c4:Bc4 g8f6:Nf6 f3g5:Ng5 d7d5:d5 e4d5:exd5 c6a5:Na5
italian-game:18a8c4u|Giuoco Piano|r1bq1rk1/bpp2ppp/p1np1n2/4p3/4P3/1BPP1N2/PP1N1PPP/R1BQ1RK1 w - - 4 9|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 f1c4:Bc4 f8c5:Bc5 c2c3:c3 g8f6:Nf6 d2d3:d3 d7d6:d6 e1g1:O-O a7a6:a6 c4b3:Bb3 c5a7:Ba7 b1d2:Nbd2 e8g8:O-O
italian-game:19zjv58|Quiet line|r1bq1rk1/ppp1bppp/2np1n2/4p3/2B1P3/2PP1N2/PP3PPP/RNBQR1K1 b - - 0 7|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 f1c4:Bc4 g8f6:Nf6 d2d3:d3 f8e7:Be7 e1g1:O-O e8g8:O-O f1e1:Re1 d7d6:d6 c2c3:c3
italian-game:axspsx|Central break|r1bqk2r/ppp2ppp/2n5/3n4/2BP4/1Q3N2/PP1N1PPP/R3K2R b KQkq - 1 10|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 f1c4:Bc4 f8c5:Bc5 c2c3:c3 g8f6:Nf6 d2d4:d4 e5d4:exd4 c3d4:cxd4 c5b4:Bb4+ c1d2:Bd2 b4d2:Bxd2+ b1d2:Nbxd2 d7d5:d5 e4d5:exd5 f6d5:Nxd5 d1b3:Qb3
ruy-lopez||r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 f1b5:Bb5
ruy-lopez:1w45swc|The Closed Ruy Lopez|r1bq1rk1/2p1bppp/p1np1n2/1p2p3/4P3/1BP2N1P/PP1P1PP1/RNBQR1K1 b - - 0 9|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 f1b5:Bb5 a7a6:a6 b5a4:Ba4 g8f6:Nf6 e1g1:O-O f8e7:Be7 f1e1:Re1 b7b5:b5 a4b3:Bb3 d7d6:d6 c2c3:c3 e8g8:O-O h2h3:h3
ruy-lopez:1jx0icp|The Berlin Defence: an early endgame|r1bk1b1r/ppp2ppp/2p5/4Pn2/8/5N2/PPP2PPP/RNB2RK1 w - - 0 9|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 f1b5:Bb5 g8f6:Nf6 e1g1:O-O f6e4:Nxe4 d2d4:d4 e4d6:Nd6 b5c6:Bxc6 d7c6:dxc6 d4e5:dxe5 d6f5:Nf5 d1d8:Qxd8+ e8d8:Kxd8
ruy-lopez:ott1jf|Exchange line|r1bqkbnr/1pp3pp/p4p2/2p5/4P3/1N6/PPP2PPP/RNBQ1RK1 b kq - 1 8|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 f1b5:Bb5 a7a6:a6 b5c6:Bxc6 d7c6:dxc6 e1g1:O-O f7f6:f6 d2d4:d4 e5d4:exd4 f3d4:Nxd4 c6c5:c5 d4b3:Nb3
ruy-lopez:1o7hy2|Marshall Attack|r1bq1rk1/4bppp/p1p5/1p1nR3/3P4/1BP5/PP3PPP/RNBQ2K1 b - - 0 12|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 f1b5:Bb5 a7a6:a6 b5a4:Ba4 g8f6:Nf6 e1g1:O-O f8e7:Be7 f1e1:Re1 b7b5:b5 a4b3:Bb3 e8g8:O-O c2c3:c3 d7d5:d5 e4d5:exd5 f6d5:Nxd5 f3e5:Nxe5 c6e5:Nxe5 e1e5:Rxe5 c7c6:c6 d2d4:d4
sicilian-defense||rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2|e2e4:e4 c7c5:c5
sicilian-defense:1kdcxqo|The Dragon|r1bq1rk1/pp2ppbp/2np1np1/8/2BNP3/2N1BP2/PPPQ2PP/R3K2R b KQ - 4 9|e2e4:e4 c7c5:c5 g1f3:Nf3 d7d6:d6 d2d4:d4 c5d4:cxd4 f3d4:Nxd4 g8f6:Nf6 b1c3:Nc3 g7g6:g6 c1e3:Be3 f8g7:Bg7 f2f3:f3 e8g8:O-O d1d2:Qd2 b8c6:Nc6 f1c4:Bc4
sicilian-defense:ce5nbt|English Attack|rn1qkb1r/1p3ppp/p2pbn2/4p3/4P3/1NN1B3/PPP2PPP/R2QKB1R w KQkq - 2 8|e2e4:e4 c7c5:c5 g1f3:Nf3 d7d6:d6 d2d4:d4 c5d4:cxd4 f3d4:Nxd4 g8f6:Nf6 b1c3:Nc3 a7a6:a6 c1e3:Be3 e7e5:e5 d4b3:Nb3 c8e6:Be6
sicilian-defense:fzbd7a|Najdorf Variation|rnbqk2r/1p2bppp/p2ppn2/6B1/3NPP2/2N5/PPP3PP/R2QKB1R w KQkq - 1 8|e2e4:e4 c7c5:c5 g1f3:Nf3 d7d6:d6 d2d4:d4 c5d4:cxd4 f3d4:Nxd4 g8f6:Nf6 b1c3:Nc3 a7a6:a6 c1g5:Bg5 e7e6:e6 f2f4:f4 f8e7:Be7
sicilian-defense:xnj64d|Alapin Variation|r1bqkb1r/pp2pppp/2np4/3nP3/3P4/5N2/PP3PPP/RNBQKB1R w KQkq - 0 7|e2e4:e4 c7c5:c5 c2c3:c3 g8f6:Nf6 e4e5:e5 f6d5:Nd5 d2d4:d4 c5d4:cxd4 g1f3:Nf3 b8c6:Nc6 c3d4:cxd4 d7d6:d6
french-defense||rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3|e2e4:e4 e7e6:e6 d2d4:d4 d7d5:d5
french-defense:1h2jizl|The Winawer: a sharp fight|rnbqk2r/pp2nppp/4p3/2ppP3/3P4/P1P5/2P2PPP/R1BQKBNR w KQkq - 1 7|e2e4:e4 e7e6:e6 d2d4:d4 d7d5:d5 b1c3:Nc3 f8b4:Bb4 e4e5:e5 c7c5:c5 a2a3:a3 b4c3:Bxc3+ b2c3:bxc3 g8e7:Ne7
french-defense:1anste1|The Advance: Black attacks the chain|r1b1kbnr/pp3ppp/1qn1p3/2ppP3/3P4/2P2N2/PP3PPP/RNBQKB1R w KQkq - 3 6|e2e4:e4 e7e6:e6 d2d4:d4 d7d5:d5 e4e5:e5 c7c5:c5 c2c3:c3 b8c6:Nc6 g1f3:Nf3 d8b6:Qb6
french-defense:1dfllk|Tarrasch Variation|rnb1kb1r/pp3ppp/3qpn2/8/2Bp4/5N2/PPPN1PPP/R1BQ1RK1 w kq - 4 8|e2e4:e4 e7e6:e6 d2d4:d4 d7d5:d5 b1d2:Nd2 c7c5:c5 e4d5:exd5 d8d5:Qxd5 g1f3:Ngf3 c5d4:cxd4 f1c4:Bc4 d5d6:Qd6 e1g1:O-O g8f6:Nf6
french-defense:1sk6m8i|Exchange line|rnbq1rk1/ppp2ppp/3b1n2/3p4/3P4/3B1N2/PPP2PPP/RNBQ1RK1 w - - 6 7|e2e4:e4 e7e6:e6 d2d4:d4 d7d5:d5 e4d5:exd5 e6d5:exd5 f1d3:Bd3 f8d6:Bd6 g1f3:Nf3 g8f6:Nf6 e1g1:O-O e8g8:O-O
caro-kann-defense||rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3|e2e4:e4 c7c6:c6 d2d4:d4 d7d5:d5
caro-kann-defense:hqap1y|The Classical Variation|r2qkbnr/pp1nppp1/2p4p/7P/3P4/3Q1NN1/PPP2PP1/R1B1K2R b KQkq - 0 10|e2e4:e4 c7c6:c6 d2d4:d4 d7d5:d5 b1c3:Nc3 d5e4:dxe4 c3e4:Nxe4 c8f5:Bf5 e4g3:Ng3 f5g6:Bg6 h2h4:h4 h7h6:h6 g1f3:Nf3 b8d7:Nd7 h4h5:h5 g6h7:Bh7 f1d3:Bd3 h7d3:Bxd3 d1d3:Qxd3
caro-kann-defense:w95v5e|The Advance Variation|rn1qkbnr/pp3ppp/4p3/2ppPb2/3P4/5N2/PPP1BPPP/RNBQK2R w KQkq - 0 6|e2e4:e4 c7c6:c6 d2d4:d4 d7d5:d5 e4e5:e5 c8f5:Bf5 g1f3:Nf3 e7e6:e6 f1e2:Be2 c6c5:c5
caro-kann-defense:14m1hu3|Exchange line|r2qkb1r/pp2pppp/2n2n2/3p4/3P1Bb1/2PB4/PP3PPP/RN1QK1NR w KQkq - 3 7|e2e4:e4 c7c6:c6 d2d4:d4 d7d5:d5 e4d5:exd5 c6d5:cxd5 f1d3:Bd3 b8c6:Nc6 c2c3:c3 g8f6:Nf6 c1f4:Bf4 c8g4:Bg4
caro-kann-defense:r4fuxj|Panov Attack|rnbqk2r/pp2bppp/4pn2/3p4/2PP4/2N2N2/PP3PPP/R1BQKB1R w KQkq - 2 7|e2e4:e4 c7c6:c6 d2d4:d4 d7d5:d5 e4d5:exd5 c6d5:cxd5 c2c4:c4 g8f6:Nf6 b1c3:Nc3 e7e6:e6 g1f3:Nf3 f8e7:Be7
queens-gambit||rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2|d2d4:d4 d7d5:d5 c2c4:c4
queens-gambit:1jdey2v|Queen's Gambit Declined|r1bq1rk1/pppnbppp/4pn2/3p2B1/2PP4/2N1PN2/PP3PPP/R2QKB1R w KQ - 3 7|d2d4:d4 d7d5:d5 c2c4:c4 e7e6:e6 b1c3:Nc3 g8f6:Nf6 c1g5:Bg5 f8e7:Be7 e2e3:e3 e8g8:O-O g1f3:Nf3 b8d7:Nbd7
queens-gambit:9zm6xb|Queen's Gambit Accepted|rnbqkb1r/1p3ppp/p3pn2/2p5/2BP4/4PN2/PP3PPP/RNBQ1RK1 w kq - 0 7|d2d4:d4 d7d5:d5 c2c4:c4 d5c4:dxc4 g1f3:Nf3 g8f6:Nf6 e2e3:e3 e7e6:e6 f1c4:Bxc4 c7c5:c5 e1g1:O-O a7a6:a6
queens-gambit:n29why|Exchange line|rnbqk2r/pp2bppp/2p2n2/3p2B1/3P4/2NBP3/PP3PPP/R2QK1NR b KQkq - 1 7|d2d4:d4 d7d5:d5 c2c4:c4 e7e6:e6 b1c3:Nc3 g8f6:Nf6 c4d5:cxd5 e6d5:exd5 c1g5:Bg5 f8e7:Be7 e2e3:e3 c7c6:c6 f1d3:Bd3
queens-gambit:1nfbe3k|Albin Countergambit|r2qkbnr/ppp2ppp/2n1b3/4P3/2Pp4/5NP1/PP1NPP1P/R1BQKB1R b KQkq - 2 6|d2d4:d4 d7d5:d5 c2c4:c4 e7e5:e5 d4e5:dxe5 d5d4:d4 g1f3:Nf3 b8c6:Nc6 g2g3:g3 c8e6:Be6 b1d2:Nbd2
scotch-game||r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 d2d4:d4
scotch-game:zi4u7u|Classical Variation: 4...Bc5|r1b1k2r/ppppnppp/5q2/2b1n3/2BNP3/2P1B3/PP3PPP/RN1QK2R w KQkq - 3 8|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 d2d4:d4 e5d4:exd4 f3d4:Nxd4 f8c5:Bc5 c1e3:Be3 d8f6:Qf6 c2c3:c3 g8e7:Nge7 f1c4:Bc4 c6e5:Ne5
scotch-game:1a00kdv|Mieses Variation: 4...Nf6|r3kb1r/p1ppqppp/b1p5/3nP3/2P5/8/PP2QPPP/RNB1KB1R w KQkq - 1 9|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 d2d4:d4 e5d4:exd4 f3d4:Nxd4 g8f6:Nf6 d4c6:Nxc6 b7c6:bxc6 e4e5:e5 d8e7:Qe7 d1e2:Qe2 f6d5:Nd5 c2c4:c4 c8a6:Ba6
scotch-game:k9oqef|Scotch Gambit|r1bqkb1r/ppp2ppp/2n5/1B1pP3/3Nn3/8/PPP2PPP/RNBQK2R b KQkq - 0 7|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 d2d4:d4 e5d4:exd4 f1c4:Bc4 g8f6:Nf6 e4e5:e5 d7d5:d5 c4b5:Bb5 f6e4:Ne4 f3d4:Nxd4
scandinavian-defense||rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2|e2e4:e4 d7d5:d5 e4d5:exd5
scandinavian-defense:1xxgwhe|The queen recapture: 2...Qxd5|rn2kb1r/pp2pppp/2p2n2/q4b2/2BP4/2N2N2/PPP2PPP/R1BQK2R w KQkq - 2 7|e2e4:e4 d7d5:d5 e4d5:exd5 d8d5:Qxd5 b1c3:Nc3 d5a5:Qa5 d2d4:d4 g8f6:Nf6 g1f3:Nf3 c7c6:c6 f1c4:Bc4 c8f5:Bf5
scandinavian-defense:xornk8|The knight recapture: 2...Nf6|rnbqk2r/ppp1ppbp/1n4p1/8/3P4/1B3N2/PPP2PPP/RNBQK2R w KQkq - 4 7|e2e4:e4 d7d5:d5 e4d5:exd5 g8f6:Nf6 d2d4:d4 f6d5:Nxd5 g1f3:Nf3 g7g6:g6 f1c4:Bc4 d5b6:Nb6 c4b3:Bb3 f8g7:Bg7
scandinavian-defense:tsnjn9|Modern line|rn2kb1r/1pp1pppp/p2q1n2/8/3P2b1/2N2NP1/PPP2P1P/R1BQKB1R w KQkq - 1 7|e2e4:e4 d7d5:d5 e4d5:exd5 d8d5:Qxd5 b1c3:Nc3 d5d6:Qd6 d2d4:d4 g8f6:Nf6 g1f3:Nf3 a7a6:a6 g2g3:g3 c8g4:Bg4
scandinavian-defense:qpzytf|Portuguese Gambit|r2qkb1r/pppn1ppp/4pn2/1B1P1b2/2PP4/5P2/PP4PP/RNBQK1NR w KQkq - 0 7|e2e4:e4 d7d5:d5 e4d5:exd5 g8f6:Nf6 d2d4:d4 c8g4:Bg4 f2f3:f3 g4f5:Bf5 f1b5:Bb5+ b8d7:Nbd7 c2c4:c4 e7e6:e6
london-system||rnbqkb1r/ppp1pppp/5n2/3p4/3P1B2/5N2/PPP1PPPP/RN1QKB1R b KQkq - 3 3|d2d4:d4 d7d5:d5 g1f3:Nf3 g8f6:Nf6 c1f4:Bf4
london-system:clxxp|The typical set-up|r1bq1rk1/pp3ppp/2nbpn2/2pp4/3P4/2PBPNB1/PP1N1PPP/R2QK2R b KQ - 2 8|d2d4:d4 d7d5:d5 g1f3:Nf3 g8f6:Nf6 c1f4:Bf4 e7e6:e6 e2e3:e3 f8d6:Bd6 f4g3:Bg3 e8g8:O-O b1d2:Nbd2 c7c5:c5 c2c3:c3 b8c6:Nc6 f1d3:Bd3
london-system:16ryku4|Black's sharpest reply: ...c5 and ...Qb6|r1b1kb1r/pp2pppp/1qn2n2/2pp4/3P1B2/1QP1P3/PP1N1PPP/R3KBNR b KQkq - 4 6|d2d4:d4 d7d5:d5 c1f4:Bf4 g8f6:Nf6 e2e3:e3 c7c5:c5 c2c3:c3 b8c6:Nc6 b1d2:Nd2 d8b6:Qb6 d1b3:Qb3
london-system:18dyxiq|The knight on e5 and the kingside attack|r1bq1rk1/p4ppp/1pnbpn2/2ppN3/3P4/2PBP1B1/PP1N1PPP/R2QK2R b KQ - 1 9|d2d4:d4 d7d5:d5 c1f4:Bf4 g8f6:Nf6 e2e3:e3 e7e6:e6 b1d2:Nd2 c7c5:c5 c2c3:c3 b8c6:Nc6 g1f3:Ngf3 f8d6:Bd6 f4g3:Bg3 e8g8:O-O f1d3:Bd3 b7b6:b6 f3e5:Ne5
london-system:sei0e0|Against the fianchetto|rnbq1rk1/ppp1ppbp/3p1np1/8/3P1B2/4PN1P/PPP1BPP1/RN1QK2R b KQ - 0 6|d2d4:d4 g8f6:Nf6 c1f4:Bf4 g7g6:g6 e2e3:e3 f8g7:Bg7 g1f3:Nf3 e8g8:O-O f1e2:Be2 d7d6:d6 h2h3:h3
kings-indian-defense||rnbqk2r/ppp1ppbp/3p1np1/8/2PPP3/2N5/PP3PPP/R1BQKBNR w KQkq - 0 5|d2d4:d4 g8f6:Nf6 c2c4:c4 g7g6:g6 b1c3:Nc3 f8g7:Bg7 e2e4:e4 d7d6:d6
kings-indian-defense:1rcmlim|The Classical Variation|r1bq1rk1/pppnn1bp/3p2p1/3Ppp2/2P1P3/2N1B3/PP2BPPP/R2QNRK1 w - - 0 11|d2d4:d4 g8f6:Nf6 c2c4:c4 g7g6:g6 b1c3:Nc3 f8g7:Bg7 e2e4:e4 d7d6:d6 g1f3:Nf3 e8g8:O-O f1e2:Be2 e7e5:e5 e1g1:O-O b8c6:Nc6 d4d5:d5 c6e7:Ne7 f3e1:Ne1 f6d7:Nd7 c1e3:Be3 f7f5:f5
kings-indian-defense:9fvxlo|Sämisch Variation|rnbq1rk1/pp3pbp/2pp1np1/3Pp3/2P1P3/2N1BP2/PP4PP/R2QKBNR w KQ - 0 8|d2d4:d4 g8f6:Nf6 c2c4:c4 g7g6:g6 b1c3:Nc3 f8g7:Bg7 e2e4:e4 d7d6:d6 f2f3:f3 e8g8:O-O c1e3:Be3 e7e5:e5 d4d5:d5 c7c6:c6
kings-indian-defense:w5h0z4|Fianchetto line|r1bq1rk1/pppn1pbp/3p1np1/4p3/2PP4/2N2NP1/PP2PPBP/R1BQ1RK1 w - - 0 8|d2d4:d4 g8f6:Nf6 c2c4:c4 g7g6:g6 g1f3:Nf3 f8g7:Bg7 g2g3:g3 e8g8:O-O f1g2:Bg2 d7d6:d6 e1g1:O-O b8d7:Nbd7 b1c3:Nc3 e7e5:e5
kings-indian-defense:2blh6y|Four Pawns Attack|rnbq1rk1/pp3pbp/3ppnp1/2pP4/2P1PP2/2N2N2/PP4PP/R1BQKB1R w KQ - 0 8|d2d4:d4 g8f6:Nf6 c2c4:c4 g7g6:g6 b1c3:Nc3 f8g7:Bg7 e2e4:e4 d7d6:d6 f2f4:f4 e8g8:O-O g1f3:Nf3 c7c5:c5 d4d5:d5 e7e6:e6
nimzo-indian-defense||rnbqk2r/pppp1ppp/4pn2/8/1bPP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 2 4|d2d4:d4 g8f6:Nf6 c2c4:c4 e7e6:e6 b1c3:Nc3 f8b4:Bb4
nimzo-indian-defense:1nvk7x7|The solid line: 4.e3|r1bq1rk1/pp3ppp/2n1pn2/2pp4/1bPP4/2NBPN2/PP3PPP/R1BQ1RK1 w - - 2 8|d2d4:d4 g8f6:Nf6 c2c4:c4 e7e6:e6 b1c3:Nc3 f8b4:Bb4 e2e3:e3 e8g8:O-O f1d3:Bd3 d7d5:d5 g1f3:Nf3 c7c5:c5 e1g1:O-O b8c6:Nc6
nimzo-indian-defense:1t3qzid|The Classical line: 4.Qc2|rn1q1rk1/pbpp1ppp/1p2pn2/6B1/2PP4/P1Q5/1P2PPPP/R3KBNR w KQ - 2 8|d2d4:d4 g8f6:Nf6 c2c4:c4 e7e6:e6 b1c3:Nc3 f8b4:Bb4 d1c2:Qc2 e8g8:O-O a2a3:a3 b4c3:Bxc3+ c2c3:Qxc3 b7b6:b6 c1g5:Bg5 c8b7:Bb7
nimzo-indian-defense:k5hf9t|Sämisch Variation|rnbqk2r/pp3ppp/4p3/2pn4/3P4/P1P2P2/4P1PP/R1BQKBNR w KQkq - 0 8|d2d4:d4 g8f6:Nf6 c2c4:c4 e7e6:e6 b1c3:Nc3 f8b4:Bb4 a2a3:a3 b4c3:Bxc3+ b2c3:bxc3 c7c5:c5 f2f3:f3 d7d5:d5 c4d5:cxd5 f6d5:Nxd5
nimzo-indian-defense:5tafn3|Queenside fianchetto|rn1q1rk1/pbp2ppp/1p2pn2/3p4/1bPP4/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 8|d2d4:d4 g8f6:Nf6 c2c4:c4 e7e6:e6 b1c3:Nc3 f8b4:Bb4 e2e3:e3 b7b6:b6 f1d3:Bd3 c8b7:Bb7 g1f3:Nf3 e8g8:O-O e1g1:O-O d7d5:d5
english-opening||rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR b KQkq - 0 1|c2c4:c4
english-opening:1o9zk5e|The reversed Sicilian: 1...e5|r1bqk2r/ppp1bppp/1nn5/4p3/8/2N2NP1/PP1PPPBP/R1BQ1RK1 w kq - 4 8|c2c4:c4 e7e5:e5 b1c3:Nc3 g8f6:Nf6 g1f3:Nf3 b8c6:Nc6 g2g3:g3 d7d5:d5 c4d5:cxd5 f6d5:Nxd5 f1g2:Bg2 d5b6:Nb6 e1g1:O-O f8e7:Be7
english-opening:w2jbgv|The symmetrical game: 1...c5|r1bqk2r/pp1pnpbp/2n1p1p1/2p5/2P5/2N2NP1/PP1PPPBP/R1BQ1RK1 w kq - 2 7|c2c4:c4 c7c5:c5 b1c3:Nc3 b8c6:Nc6 g2g3:g3 g7g6:g6 f1g2:Bg2 f8g7:Bg7 g1f3:Nf3 e7e6:e6 e1g1:O-O g8e7:Nge7
english-opening:jwivx4|Four Knights|r1bq1rk1/pppp1ppp/2n2n2/6N1/1bP1p3/2N3P1/PP1PPPBP/R1BQ1RK1 b - - 1 7|c2c4:c4 e7e5:e5 b1c3:Nc3 g8f6:Nf6 g1f3:Nf3 b8c6:Nc6 g2g3:g3 f8b4:Bb4 f1g2:Bg2 e8g8:O-O e1g1:O-O e5e4:e4 f3g5:Ng5
english-opening:1d2sc3l|Mikenas Attack|rnb1kb1r/ppp2ppp/4pq2/8/2PP4/2P5/P4PPP/R1BQKBNR b KQkq - 0 7|c2c4:c4 g8f6:Nf6 b1c3:Nc3 e7e6:e6 e2e4:e4 d7d5:d5 e4e5:e5 d5d4:d4 e5f6:exf6 d4c3:dxc3 b2c3:bxc3 d8f6:Qxf6 d2d4:d4
vienna-game||rnbqkbnr/pppp1ppp/8/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 2|e2e4:e4 e7e5:e5 b1c3:Nc3
vienna-game:wsvf5|Vienna Gambit|rnbq1rk1/ppp1bppp/8/3pP3/3Pn3/2NB1N2/PPP3PP/R1BQK2R b KQ - 2 7|e2e4:e4 e7e5:e5 b1c3:Nc3 g8f6:Nf6 f2f4:f4 d7d5:d5 f4e5:fxe5 f6e4:Nxe4 g1f3:Nf3 f8e7:Be7 d2d4:d4 e8g8:O-O f1d3:Bd3
vienna-game:isfmeq|Quiet line|r1bqk2r/ppp2ppp/2np1n2/2b1p3/2B1PP2/2NP1N2/PPP3PP/R1BQK2R b KQkq - 2 6|e2e4:e4 e7e5:e5 b1c3:Nc3 g8f6:Nf6 f1c4:Bc4 f8c5:Bc5 d2d3:d3 d7d6:d6 f2f4:f4 b8c6:Nc6 g1f3:Nf3
vienna-game:10u2er1|Fianchetto line|r1bqk2r/ppp2ppp/2np1n2/2b1p3/4P3/2N3P1/PPPPNPBP/R1BQ1RK1 b kq - 1 6|e2e4:e4 e7e5:e5 b1c3:Nc3 b8c6:Nc6 g2g3:g3 g8f6:Nf6 f1g2:Bg2 f8c5:Bc5 g1e2:Nge2 d7d6:d6 e1g1:O-O
kings-gambit||rnbqkbnr/pppp1ppp/8/4p3/4PP2/8/PPPP2PP/RNBQKBNR b KQkq - 0 2|e2e4:e4 e7e5:e5 f2f4:f4
kings-gambit:ggp4a9|King's Gambit Accepted|rnbqk2r/ppp2p1p/3b1n2/3PN3/2BP1ppP/8/PPP3P1/RNBQK2R b KQkq - 0 8|e2e4:e4 e7e5:e5 f2f4:f4 e5f4:exf4 g1f3:Nf3 g7g5:g5 h2h4:h4 g5g4:g4 f3e5:Ne5 g8f6:Nf6 f1c4:Bc4 d7d5:d5 e4d5:exd5 f8d6:Bd6 d2d4:d4
kings-gambit:1lhv9up|King's Gambit Declined|rnbqk2r/ppp2ppp/3p1n2/8/3PPP2/5N2/PP1N2PP/R2QKB1R b KQkq - 0 8|e2e4:e4 e7e5:e5 f2f4:f4 f8c5:Bc5 g1f3:Nf3 d7d6:d6 c2c3:c3 g8f6:Nf6 d2d4:d4 e5d4:exd4 c3d4:cxd4 c5b4:Bb4+ c1d2:Bd2 b4d2:Bxd2+ b1d2:Nbxd2
kings-gambit:s2fi3c|Falkbeer Countergambit|rnbqk2r/ppp2ppp/8/2bP4/4nP2/5N2/PPP1Q1PP/RNB1KB1R b KQkq - 3 7|e2e4:e4 e7e5:e5 f2f4:f4 d7d5:d5 e4d5:exd5 e5e4:e4 d2d3:d3 g8f6:Nf6 d3e4:dxe4 f6e4:Nxe4 g1f3:Nf3 f8c5:Bc5 d1e2:Qe2
evans-gambit||r1bqk1nr/pppp1ppp/2n5/2b1p3/1PB1P3/5N2/P1PP1PPP/RNBQK2R b KQkq - 0 4|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 f1c4:Bc4 f8c5:Bc5 b2b4:b4
evans-gambit:14dd085|Evans Gambit Accepted|r1bqk1nr/pppp1ppp/2n5/b7/2BpP3/2P2N2/P4PPP/RNBQ1RK1 b kq - 1 7|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 f1c4:Bc4 f8c5:Bc5 b2b4:b4 c5b4:Bxb4 c2c3:c3 b4a5:Ba5 d2d4:d4 e5d4:exd4 e1g1:O-O
evans-gambit:1jjrvka|Evans Gambit Declined|r1bqk2r/1ppp1ppp/pbn2n2/3Np3/PPB1P3/5N2/2PP1PPP/R1BQK2R b KQkq - 3 7|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 f1c4:Bc4 f8c5:Bc5 b2b4:b4 c5b6:Bb6 a2a4:a4 a7a6:a6 b1c3:Nc3 g8f6:Nf6 c3d5:Nd5
evans-gambit:wxxam6|Solid defence|r1bqk1nr/ppppbppp/8/n7/3QP3/2P2N2/P3BPPP/RNB1K2R b KQkq - 0 8|e2e4:e4 e7e5:e5 g1f3:Nf3 b8c6:Nc6 f1c4:Bc4 f8c5:Bc5 b2b4:b4 c5b4:Bxb4 c2c3:c3 b4e7:Be7 d2d4:d4 c6a5:Na5 c4e2:Be2 e5d4:exd4 d1d4:Qxd4
petrov-defense||rnbqkb1r/pppp1ppp/5n2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3|e2e4:e4 e7e5:e5 g1f3:Nf3 g8f6:Nf6
petrov-defense:1m7ozab|Main line|r1bqk2r/ppp1bppp/2n5/3p4/3Pn3/3B1N2/PPP2PPP/RNBQ1RK1 w kq - 4 8|e2e4:e4 e7e5:e5 g1f3:Nf3 g8f6:Nf6 f3e5:Nxe5 d7d6:d6 e5f3:Nf3 f6e4:Nxe4 d2d4:d4 d6d5:d5 f1d3:Bd3 b8c6:Nc6 e1g1:O-O f8e7:Be7
petrov-defense:qs83dk|Steinitz line|r2qk2r/pppb1ppp/3b4/3p4/3Pn3/3B4/PPP2PPP/RNBQ1RK1 w kq - 2 8|e2e4:e4 e7e5:e5 g1f3:Nf3 g8f6:Nf6 d2d4:d4 f6e4:Nxe4 f1d3:Bd3 d7d5:d5 f3e5:Nxe5 b8d7:Nd7 e5d7:Nxd7 c8d7:Bxd7 e1g1:O-O f8d6:Bd6
petrov-defense:98t355|Three Knights line|rnbqr1k1/pppp1ppp/8/8/4n3/2PN4/PPP1BPPP/R1BQ1RK1 b - - 1 8|e2e4:e4 e7e5:e5 g1f3:Nf3 g8f6:Nf6 b1c3:Nc3 f8b4:Bb4 f3e5:Nxe5 e8g8:O-O f1e2:Be2 f8e8:Re8 e5d3:Nd3 b4c3:Bxc3 d2c3:dxc3 f6e4:Nxe4 e1g1:O-O
pirc-defense||rnbqkb1r/ppp1pp1p/3p1np1/8/3PP3/2N5/PPP2PPP/R1BQKBNR w KQkq - 0 4|e2e4:e4 d7d6:d6 d2d4:d4 g8f6:Nf6 b1c3:Nc3 g7g6:g6
pirc-defense:zk0q91|Austrian Attack|r1bq1rk1/ppp1ppbp/n2p1np1/8/3PPP2/2NB1N2/PPP3PP/R1BQK2R w KQ - 5 7|e2e4:e4 d7d6:d6 d2d4:d4 g8f6:Nf6 b1c3:Nc3 g7g6:g6 f2f4:f4 f8g7:Bg7 g1f3:Nf3 e8g8:O-O f1d3:Bd3 b8a6:Na6
pirc-defense:jptg5m|Classical line|rnbq1rk1/pp2ppbp/2pp1np1/8/3PP3/2N2N2/PPP1BPPP/R1BQ1RK1 w - - 0 7|e2e4:e4 d7d6:d6 d2d4:d4 g8f6:Nf6 b1c3:Nc3 g7g6:g6 g1f3:Nf3 f8g7:Bg7 f1e2:Be2 e8g8:O-O e1g1:O-O c7c6:c6
pirc-defense:9tkbvp|Kingside attack|rnbqk2r/p3ppbp/2pp1np1/1p6/3PP3/2N1BP2/PPPQ2PP/R3KBNR w KQkq - 0 7|e2e4:e4 d7d6:d6 d2d4:d4 g8f6:Nf6 b1c3:Nc3 g7g6:g6 c1e3:Be3 f8g7:Bg7 d1d2:Qd2 c7c6:c6 f2f3:f3 b7b5:b5
alekhine-defense||rnbqkb1r/ppp1pppp/3p4/3nP3/3P4/8/PPP2PPP/RNBQKBNR w KQkq - 0 4|e2e4:e4 g8f6:Nf6 e4e5:e5 f6d5:Nd5 d2d4:d4 d7d6:d6
alekhine-defense:19qky1o|Modern line|rn1qk2r/ppp1bppp/3pp3/3nP3/3P2b1/5N2/PPP1BPPP/RNBQ1RK1 w kq - 2 7|e2e4:e4 g8f6:Nf6 e4e5:e5 f6d5:Nd5 d2d4:d4 d7d6:d6 g1f3:Nf3 c8g4:Bg4 f1e2:Be2 e7e6:e6 e1g1:O-O f8e7:Be7
alekhine-defense:1ey9ffp|Exchange line|rnbqkb1r/pp2pp1p/1n1p2p1/8/2PP4/2N5/PP3PPP/R1BQKBNR w KQkq - 0 7|e2e4:e4 g8f6:Nf6 e4e5:e5 f6d5:Nd5 d2d4:d4 d7d6:d6 c2c4:c4 d5b6:Nb6 e5d6:exd6 c7d6:cxd6 b1c3:Nc3 g7g6:g6
alekhine-defense:1ykk0hp|Four Pawns Attack|r2qkb1r/ppp2ppp/1nn1p3/4Pb2/2PP4/2N1B3/PP4PP/R2QKBNR w KQkq - 0 9|e2e4:e4 g8f6:Nf6 e4e5:e5 f6d5:Nd5 d2d4:d4 d7d6:d6 c2c4:c4 d5b6:Nb6 f2f4:f4 d6e5:dxe5 f4e5:fxe5 b8c6:Nc6 c1e3:Be3 c8f5:Bf5 b1c3:Nc3 e7e6:e6
slav-defense||rnbqkbnr/pp2pppp/2p5/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3|d2d4:d4 d7d5:d5 c2c4:c4 c7c6:c6
slav-defense:3ewxfg|Main line|rn1qk2r/pp3ppp/2p1pn2/5b2/PbBP4/2N1PN2/1P3PPP/R1BQK2R w KQkq - 1 8|d2d4:d4 d7d5:d5 c2c4:c4 c7c6:c6 g1f3:Nf3 g8f6:Nf6 b1c3:Nc3 d5c4:dxc4 a2a4:a4 c8f5:Bf5 e2e3:e3 e7e6:e6 f1c4:Bxc4 f8b4:Bb4
slav-defense:bhmywk|Exchange line|r2qkb1r/pp2pppp/2n2n2/3p1b2/3P1B2/2N1P3/PP3PPP/R2QKBNR w KQkq - 1 7|d2d4:d4 d7d5:d5 c2c4:c4 c7c6:c6 c4d5:cxd5 c6d5:cxd5 b1c3:Nc3 g8f6:Nf6 c1f4:Bf4 b8c6:Nc6 e2e3:e3 c8f5:Bf5
slav-defense:1xbgrba|Semi-Slav|r1bqkb1r/p2n1ppp/2p1pn2/1p6/3P4/2NBPN2/PP3PPP/R1BQK2R b KQkq - 1 8|d2d4:d4 d7d5:d5 c2c4:c4 c7c6:c6 g1f3:Nf3 g8f6:Nf6 b1c3:Nc3 e7e6:e6 e2e3:e3 b8d7:Nbd7 f1d3:Bd3 d5c4:dxc4 d3c4:Bxc4 b7b5:b5 c4d3:Bd3
grunfeld-defense||rnbqkb1r/ppp1pp1p/5np1/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 0 4|d2d4:d4 g8f6:Nf6 c2c4:c4 g7g6:g6 b1c3:Nc3 d7d5:d5
grunfeld-defense:1wqnr4f|Exchange line|rnbqk2r/pp2ppbp/6p1/2p5/3PP3/2P2N2/P4PPP/R1BQKB1R w KQkq - 0 8|d2d4:d4 g8f6:Nf6 c2c4:c4 g7g6:g6 b1c3:Nc3 d7d5:d5 c4d5:cxd5 f6d5:Nxd5 e2e4:e4 d5c3:Nxc3 b2c3:bxc3 f8g7:Bg7 g1f3:Nf3 c7c5:c5
grunfeld-defense:e4yvq|Quiet line|rnbq1rk1/pp2ppbp/5np1/2pp4/2PP1B2/2N1PN2/PP3PPP/R2QKB1R w KQ - 0 7|d2d4:d4 g8f6:Nf6 c2c4:c4 g7g6:g6 b1c3:Nc3 d7d5:d5 g1f3:Nf3 f8g7:Bg7 c1f4:Bf4 e8g8:O-O e2e3:e3 c7c5:c5
grunfeld-defense:11z11v|Russian System|rnbq1rk1/1pp1ppbp/p4np1/8/2QPP3/2N2N2/PP3PPP/R1B1KB1R w KQ - 0 8|d2d4:d4 g8f6:Nf6 c2c4:c4 g7g6:g6 b1c3:Nc3 d7d5:d5 g1f3:Nf3 f8g7:Bg7 d1b3:Qb3 d5c4:dxc4 b3c4:Qxc4 e8g8:O-O e2e4:e4 a7a6:a6
queens-indian-defense||rnbqkb1r/p1pp1ppp/1p2pn2/8/2PP4/5N2/PP2PPPP/RNBQKB1R w KQkq - 0 4|d2d4:d4 g8f6:Nf6 c2c4:c4 e7e6:e6 g1f3:Nf3 b7b6:b6
queens-indian-defense:1qlcby1|Main line|rn1qk2r/p1ppbppp/bp2pn2/8/2PP4/1P3NP1/P2BPP1P/RN1QKB1R w KQkq - 3 7|d2d4:d4 g8f6:Nf6 c2c4:c4 e7e6:e6 g1f3:Nf3 b7b6:b6 g2g3:g3 c8a6:Ba6 b2b3:b3 f8b4:Bb4+ c1d2:Bd2 b4e7:Be7
queens-indian-defense:1wt1xuv|Classical line|rn1q1rk1/pbppbppp/1p2p3/8/2PPn3/2N2NP1/PP2PPBP/R1BQ1RK1 w - - 7 8|d2d4:d4 g8f6:Nf6 c2c4:c4 e7e6:e6 g1f3:Nf3 b7b6:b6 g2g3:g3 c8b7:Bb7 f1g2:Bg2 f8e7:Be7 e1g1:O-O e8g8:O-O b1c3:Nc3 f6e4:Ne4
queens-indian-defense:1y27r19|Petrosian line|rn1qkb1r/pbp2ppp/1p2p3/3n4/3P4/P1N2N2/1PQ1PPPP/R1B1KB1R b KQkq - 1 7|d2d4:d4 g8f6:Nf6 c2c4:c4 e7e6:e6 g1f3:Nf3 b7b6:b6 a2a3:a3 c8b7:Bb7 b1c3:Nc3 d7d5:d5 c4d5:cxd5 f6d5:Nxd5 d1c2:Qc2
dutch-defense||rnbqkbnr/ppppp1pp/8/5p2/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2|d2d4:d4 f7f5:f5
dutch-defense:gt4pia|Leningrad|rnbq1rk1/ppp1p1bp/3p1np1/5p2/2PP4/5NP1/PP2PPBP/RNBQ1RK1 w - - 0 7|d2d4:d4 f7f5:f5 g2g3:g3 g8f6:Nf6 f1g2:Bg2 g7g6:g6 g1f3:Nf3 f8g7:Bg7 e1g1:O-O e8g8:O-O c2c4:c4 d7d6:d6
dutch-defense:4vgoeh|Stonewall|rnbqk2r/pp4pp/2pbpn2/3p1p2/2PP4/5NP1/PP2PPBP/RNBQ1RK1 w kq - 2 7|d2d4:d4 f7f5:f5 c2c4:c4 g8f6:Nf6 g2g3:g3 e7e6:e6 f1g2:Bg2 d7d5:d5 g1f3:Nf3 c7c6:c6 e1g1:O-O f8d6:Bd6
dutch-defense:suw8ds|Classical line|rnb1qrk1/ppp1b1pp/3ppn2/5p2/2PP4/2N2NP1/PP2PPBP/R1BQ1RK1 w - - 2 8|d2d4:d4 f7f5:f5 c2c4:c4 g8f6:Nf6 g2g3:g3 e7e6:e6 f1g2:Bg2 f8e7:Be7 g1f3:Nf3 e8g8:O-O e1g1:O-O d7d6:d6 b1c3:Nc3 d8e8:Qe8
catalan-opening||rnbqkb1r/pppp1ppp/4pn2/8/2PP4/6P1/PP2PP1P/RNBQKBNR b KQkq - 0 3|d2d4:d4 g8f6:Nf6 c2c4:c4 e7e6:e6 g2g3:g3
catalan-opening:1y9h91m|Closed Catalan|rn1q1rk1/1bp1bppp/p3pn2/1p6/3P4/5NP1/PPQ1PPBP/RNB2RK1 w - - 2 10|d2d4:d4 g8f6:Nf6 c2c4:c4 e7e6:e6 g2g3:g3 d7d5:d5 f1g2:Bg2 f8e7:Be7 g1f3:Nf3 e8g8:O-O e1g1:O-O d5c4:dxc4 d1c2:Qc2 a7a6:a6 c2c4:Qxc4 b7b5:b5 c4c2:Qc2 c8b7:Bb7
catalan-opening:hzv4up|Open Catalan|r1bqkb1r/pp3ppp/2n1pn2/2p5/Q1pP4/5NP1/PP2PPBP/RNB2RK1 b kq - 3 7|d2d4:d4 g8f6:Nf6 c2c4:c4 e7e6:e6 g2g3:g3 d7d5:d5 f1g2:Bg2 d5c4:dxc4 g1f3:Nf3 c7c5:c5 e1g1:O-O b8c6:Nc6 d1a4:Qa4
catalan-opening:13vyl9|Early check|rnbq1rk1/ppp1bppp/4pn2/3p4/2PP4/5NP1/PP1BPPBP/RN1Q1RK1 b - - 3 7|d2d4:d4 g8f6:Nf6 c2c4:c4 e7e6:e6 g2g3:g3 f8b4:Bb4+ c1d2:Bd2 b4e7:Be7 f1g2:Bg2 d7d5:d5 g1f3:Nf3 e8g8:O-O e1g1:O-O
reti-opening||rnbqkbnr/ppp1pppp/8/3p4/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2|g1f3:Nf3 d7d5:d5
reti-opening:1exfbn8|Quiet line|r1bq1rk1/pp2bppp/2n1pn2/2pp4/2P5/1P3NP1/PB1PPPBP/RN1Q1RK1 w - - 2 8|g1f3:Nf3 d7d5:d5 c2c4:c4 e7e6:e6 g2g3:g3 g8f6:Nf6 f1g2:Bg2 f8e7:Be7 e1g1:O-O e8g8:O-O b2b3:b3 c7c5:c5 c1b2:Bb2 b8c6:Nc6
reti-opening:wma5qh|Advance line|r1b1kbnr/ppp1pppp/8/8/2Pq4/2N5/PP1P1PPP/R1BQKB1R b KQkq - 1 6|g1f3:Nf3 d7d5:d5 c2c4:c4 d5d4:d4 e2e3:e3 b8c6:Nc6 e3d4:exd4 c6d4:Nxd4 f3d4:Nxd4 d8d4:Qxd4 b1c3:Nc3
reti-opening:1cz37s0|King's Indian Attack|r2qkb1r/pp1n1ppp/2p2n2/3pp3/4P1b1/3P1NP1/PPPN1PBP/R1BQ1RK1 b kq - 0 7|g1f3:Nf3 d7d5:d5 g2g3:g3 g8f6:Nf6 f1g2:Bg2 c7c6:c6 e1g1:O-O c8g4:Bg4 d2d3:d3 b8d7:Nbd7 b1d2:Nbd2 e7e5:e5 e2e4:e4
`;
