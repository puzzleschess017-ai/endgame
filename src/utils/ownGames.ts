// Puzzles from the player's own games: their recent games (Lichess or Chess.com, fetched by the server), every
// position searched by the engine in the browser, and each move where they lost two pawns or more (or missed a mate)
// while the right move kept them fine becomes a puzzle: "find the move you missed".
// Pure code (no browser, no engine), so it is tested with made-up evaluations.

import { Chess } from 'chess.js';
import type { Puzzle } from '../types';

export type GameSite = 'lichess' | 'chesscom';

export interface OwnGame {
  id: string;
  url: string;
  site: GameSite;
  /** The player's colour in this game. */
  color: 'white' | 'black';
  opponent: string;
  /** The moves in the usual notation, from the standard start position (other variants are left out). */
  moves: string[];
  /** When it was played (ms). */
  playedAt: number;
}

export const USERNAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{1,29}$/;

export function isUsername(value: unknown): value is string {
  return typeof value === 'string' && USERNAME_PATTERN.test(value);
}

/** Every position of a game, before each move: the position, the move played there (UCI and SAN), whose move. */
export interface GamePosition {
  fen: string;
  uci: string;
  san: string;
  turn: 'white' | 'black';
}

export function gamePositions(moves: string[]): GamePosition[] {
  const chess = new Chess();
  const out: GamePosition[] = [];
  for (const san of moves) {
    const fen = chess.fen();
    const turn = chess.turn() === 'w' ? 'white' : 'black';
    let made;
    try {
      made = chess.move(san);
    } catch {
      break;
    }
    out.push({ fen, uci: made.from + made.to + (made.promotion ?? ''), san: made.san, turn });
  }
  return out;
}

/** An engine verdict for one position, for the side to move: centipawns, or moves to mate (negative: getting mated). */
export interface Verdict {
  cp: number | null;
  mate: number | null;
  /** The best move (UCI). */
  best: string;
  /** Other moves about as good as the best one (UCI), also accepted as the answer. */
  good?: string[];
}

/** A move within this much (centipawns) of the best one counts as just as good. */
export const AS_GOOD = 40;

/** The verdict of a search with several lines: the best line, and the other lines about as good as it. */
export function verdictFromLines(lines: Array<{ cp: number | null; mate: number | null; pv: string[] }>): Verdict {
  const [first, ...rest] = lines;
  if (!first) return { cp: 0, mate: null, best: '' };
  const top = scoreOf(first);
  const good = rest
    .filter((l) => l.pv[0] && (first.mate !== null && first.mate > 0 ? l.mate !== null && l.mate > 0 : top - scoreOf(l) <= AS_GOOD))
    .map((l) => l.pv[0]);
  return { cp: first.cp, mate: first.mate, best: first.pv[0] ?? '', good };
}

/** A verdict as one number for the side to move (mates are worth far more than any material). */
export function scoreOf(v: Pick<Verdict, 'cp' | 'mate'>): number {
  if (v.mate !== null) return v.mate > 0 ? 10000 - v.mate * 10 : -10000 - v.mate * 10;
  return v.cp ?? 0;
}

/** A move counts as missed when it lost at least this much (centipawns) ... */
export const MISTAKE_LOSS = 200;
/** ... the player was not already lost before it ... */
const NOT_LOST = -400;
/** ... and the position after it is no longer clearly winning (winning anyway is not much to learn from). */
const STILL_WINNING = 300;
/** At most this many puzzles from one game: the biggest misses. */
export const PER_GAME = 3;

export interface OwnPuzzle extends Puzzle {
  gameId: string;
  gameUrl: string;
  site: GameSite;
  /** The move the player made in the game. */
  played: string;
  /** How much it cost, in centipawns (capped at 1000; a missed mate counts as 1000). */
  loss: number;
  /** Solved here after it was found. */
  solved?: boolean;
  /** Other moves accepted as the answer (as good as the best one). */
  alternatives?: string[];
}

/**
 * The puzzles of one game. `verdicts[i]` is the engine's verdict for `positions[i]` (before the i-th move), and
 * `after` the verdict for the final position (null when the game ended in mate or stalemate; then the result counts).
 */
export function findMistakes(game: OwnGame, positions: GamePosition[], verdicts: Verdict[], after: Verdict | null): OwnPuzzle[] {
  const found: OwnPuzzle[] = [];
  for (let i = 1; i < positions.length && i < verdicts.length; i++) {
    const p = positions[i];
    if (p.turn !== game.color) continue;
    const before = scoreOf(verdicts[i]);
    // The verdict after the move is for the opponent (the side to move then): turn it round.
    let afterScore: number;
    const next = verdicts[i + 1] ?? (i + 1 === positions.length ? after : null);
    if (next) afterScore = -scoreOf(next);
    else if (i + 1 === positions.length) {
      const end = new Chess(p.fen);
      end.move(p.san);
      afterScore = end.isCheckmate() ? 10000 : 0;
    } else continue;
    const best = verdicts[i].best;
    const good = verdicts[i].good ?? [];
    if (!best || best === p.uci || good.includes(p.uci)) continue;
    const loss = before - afterScore;
    // A move that lets the opponent force mate is always worth a puzzle, unless the player was getting mated anyway.
    const allowsMate = afterScore <= -9000 && before > -9000;
    if (!allowsMate && (loss < MISTAKE_LOSS || before < NOT_LOST || afterScore >= STILL_WINNING)) continue;
    const previous = positions[i - 1];
    found.push({
      puzzleId: `${game.site}-${game.id}-${i}`,
      fen: previous.fen,
      moves: [previous.uci, best],
      rating: 0,
      ratingDeviation: 0,
      popularity: 0,
      themes: [],
      numMoves: 1,
      gameId: game.id,
      gameUrl: game.url,
      site: game.site,
      played: p.san,
      loss: Math.min(1000, loss),
      alternatives: good,
    });
  }
  return found.sort((a, b) => b.loss - a.loss).slice(0, PER_GAME);
}

// ---- What the server sends: games from either site, in the same shape ----

/** Lichess: one JSON game per line (application/x-ndjson). Standard chess only. */
export function parseLichessGames(ndjson: string, user: string): OwnGame[] {
  const out: OwnGame[] = [];
  for (const line of ndjson.split('\n')) {
    if (!line.trim()) continue;
    try {
      const g = JSON.parse(line) as {
        id?: string;
        variant?: string;
        moves?: string;
        createdAt?: number;
        initialFen?: string;
        players?: { white?: { user?: { name?: string } }; black?: { user?: { name?: string } } };
      };
      if (!g.id || (g.variant && g.variant !== 'standard') || g.initialFen || !g.moves) continue;
      const white = g.players?.white?.user?.name ?? '';
      const black = g.players?.black?.user?.name ?? '';
      const color = white.toLowerCase() === user.toLowerCase() ? 'white' : black.toLowerCase() === user.toLowerCase() ? 'black' : null;
      if (!color) continue;
      out.push({
        id: g.id,
        url: `https://lichess.org/${g.id}${color === 'black' ? '/black' : ''}`,
        site: 'lichess',
        color,
        opponent: color === 'white' ? black || 'Anonymous' : white || 'Anonymous',
        moves: g.moves.trim().split(/\s+/),
        playedAt: g.createdAt ?? 0,
      });
    } catch {
      // a broken line: skip it
    }
  }
  return out;
}

/** Chess.com: the games of a monthly archive (JSON with PGNs). Standard chess only. */
export function parseChessComGames(json: unknown, user: string): OwnGame[] {
  const games = (json as { games?: unknown[] } | null)?.games;
  if (!Array.isArray(games)) return [];
  const out: OwnGame[] = [];
  for (const raw of games) {
    const g = raw as { url?: string; pgn?: string; rules?: string; end_time?: number; white?: { username?: string }; black?: { username?: string } };
    if (!g.pgn || (g.rules && g.rules !== 'chess') || /\[SetUp "1"\]/.test(g.pgn)) continue;
    const white = g.white?.username ?? '';
    const black = g.black?.username ?? '';
    const color = white.toLowerCase() === user.toLowerCase() ? 'white' : black.toLowerCase() === user.toLowerCase() ? 'black' : null;
    if (!color) continue;
    const chess = new Chess();
    try {
      chess.loadPgn(g.pgn);
    } catch {
      continue;
    }
    const moves = chess.history();
    if (moves.length < 2) continue;
    const id = (g.url ?? '').split('/').pop() || String(g.end_time ?? out.length);
    out.push({
      id,
      url: g.url ?? 'https://www.chess.com',
      site: 'chesscom',
      color,
      opponent: color === 'white' ? black : white,
      moves,
      playedAt: (g.end_time ?? 0) * 1000,
    });
  }
  return out;
}

// ---- Kept in the browser ----

export const OWN_GAMES_KEY = 'ctg_own_games_v1';

export interface OwnGamesStore {
  site: GameSite;
  user: string;
  /** Games already searched (no need to search them again). */
  analysed: string[];
  puzzles: OwnPuzzle[];
}

export function loadOwnGames(): OwnGamesStore | null {
  try {
    const raw = JSON.parse(localStorage.getItem(OWN_GAMES_KEY) ?? 'null') as OwnGamesStore | null;
    if (!raw || (raw.site !== 'lichess' && raw.site !== 'chesscom') || !isUsername(raw.user)) return null;
    return {
      site: raw.site,
      user: raw.user,
      analysed: Array.isArray(raw.analysed) ? raw.analysed.filter((x) => typeof x === 'string').slice(-200) : [],
      puzzles: Array.isArray(raw.puzzles) ? raw.puzzles.slice(0, 300) : [],
    };
  } catch {
    return null;
  }
}

export function saveOwnGames(store: OwnGamesStore): void {
  try {
    localStorage.setItem(OWN_GAMES_KEY, JSON.stringify(store));
  } catch {
    // storage full: the puzzles stay on screen for this visit
  }
}
