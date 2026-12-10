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
  /** Other moves about as good as the best one (UCI). */
  good?: string[];
  /** The engine's best line (UCI), from the best move on. */
  pv?: string[];
  /** The score of the second-best move (as scoreOf), when the engine looked at more than one. */
  second?: number | null;
}

/** A move within this much (centipawns) of the best one counts as just as good. */
export const AS_GOOD = 40;

/** The verdict of a search with several lines: the best line, the lines about as good, and how good the runner-up was. */
export function verdictFromLines(lines: Array<{ cp: number | null; mate: number | null; pv: string[] }>): Verdict {
  const [first, ...rest] = lines;
  if (!first) return { cp: 0, mate: null, best: '' };
  const top = scoreOf(first);
  const good = rest
    .filter((l) => l.pv[0] && (first.mate !== null && first.mate > 0 ? l.mate !== null && l.mate > 0 : top - scoreOf(l) <= AS_GOOD))
    .map((l) => l.pv[0]);
  return { cp: first.cp, mate: first.mate, best: first.pv[0] ?? '', good, pv: first.pv, second: rest[0] ? scoreOf(rest[0]) : null };
}

/** A verdict as one number for the side to move (mates are worth far more than any material). */
export function scoreOf(v: Pick<Verdict, 'cp' | 'mate'>): number {
  if (v.mate !== null) return v.mate > 0 ? 10000 - v.mate * 10 : -10000 - v.mate * 10;
  return v.cp ?? 0;
}

/** Missed mates up to this many moves become puzzles (the whole mating line). */
export const MAX_MATE = 3;
/**
 * A score as the chance to win, 0..1 (the curve Lichess uses). Two pawns matter a lot in a level position and little
 * when a rook up, so the rules below compare chances, not centipawns.
 */
export function winChance(score: number): number {
  const cp = Math.max(-2000, Math.min(2000, score));
  return 1 / (1 + Math.exp(-0.00368208 * cp));
}
/** A missed tactic: the best move left the player clearly better (about +1.7 or more) ... */
export const TACTIC_WIN = 0.65;
/** ... the move played threw at least this much of the chance to win away ... */
export const MISTAKE_DROP = 0.15;
/** ... and the best move was the only good one: the next best was at least this much worse. */
export const ONLY_MOVE = 0.13;
/** At most this many puzzles from one game: the biggest misses. */
export const PER_GAME = 3;

export interface OwnPuzzle extends Puzzle {
  gameId: string;
  gameUrl: string;
  site: GameSite;
  /** The move the player made in the game. */
  played: string;
  /** A missed mate, or a missed tactic that won material. */
  kind: 'mate' | 'tactic';
  /** For a missed mate: mate in how many moves. */
  mateIn?: number;
  /** What the best move was worth, in centipawns, for a missed tactic (capped at 1000). */
  gain: number;
  /** Solved here after it was found. */
  solved?: boolean;
  /** Other moves accepted as the answer on the last move. */
  alternatives?: string[];
}

/** Whether an engine line (UCI) can be played from a position. */
function lineIsLegal(fen: string, uci: string[]): boolean {
  const board = new Chess(fen);
  try {
    for (const m of uci) board.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] || undefined });
  } catch {
    return false;
  }
  return true;
}

/**
 * The chances the player missed in one game, as puzzles: a mate in 1–3 that was not played, or a tactic (one clearly
 * best move that leaves the player well on top) that was not played. Positions with several good moves, and finding a
 * defence in a lost position, are left out.
 *
 * `verdicts[i]` is the engine's verdict for `positions[i]` (before the i-th move), and `after` the verdict for the final
 * position (null when the game ended in mate or stalemate; then the result counts).
 */
export function findMissed(game: OwnGame, positions: GamePosition[], verdicts: Verdict[], after: Verdict | null): OwnPuzzle[] {
  const found: OwnPuzzle[] = [];
  for (let i = 1; i < positions.length && i < verdicts.length; i++) {
    const p = positions[i];
    if (p.turn !== game.color) continue;
    const v = verdicts[i];
    const best = v.best;
    if (!best || best === p.uci || (v.good ?? []).includes(p.uci)) continue;
    // The verdict after the move is for the opponent (the side to move then): turn it round.
    let afterScore: number;
    const next = verdicts[i + 1] ?? (i + 1 === positions.length ? after : null);
    if (next) afterScore = -scoreOf(next);
    else if (i + 1 === positions.length) {
      const end = new Chess(p.fen);
      end.move(p.san);
      afterScore = end.isCheckmate() ? 10000 : 0;
    } else continue;
    const previous = positions[i - 1];
    const base = {
      puzzleId: `${game.site}-${game.id}-${i}`,
      fen: previous.fen,
      rating: 0,
      ratingDeviation: 0,
      popularity: 0,
      gameId: game.id,
      gameUrl: game.url,
      site: game.site,
      played: p.san,
      alternatives: [] as string[],
    };

    // A mate that was there and not played: the puzzle is the whole mating line.
    if (v.mate !== null && v.mate > 0 && v.mate <= MAX_MATE && afterScore < 9000) {
      const line = (v.pv ?? [best]).slice(0, 2 * v.mate - 1);
      if (line.length !== 2 * v.mate - 1 || line[0] !== best || !lineIsLegal(p.fen, line)) continue;
      found.push({ ...base, moves: [previous.uci, ...line], themes: ['mate', `mateIn${v.mate}`], numMoves: v.mate, kind: 'mate', mateIn: v.mate, gain: 1000 });
      continue;
    }
    if (v.mate !== null) continue;

    // A tactic: one clearly best move that left the player well on top, and the move played threw it away. (It does
    // not matter whether the chance came from the opponent's last move or was there already: a missed capture of a
    // queen counts too. Defending a lost position does not: the best move has to leave the player clearly better.)
    const before = winChance(scoreOf(v));
    const unique = v.second === undefined || v.second === null || before - winChance(v.second) >= ONLY_MOVE;
    if (before >= TACTIC_WIN && before - winChance(afterScore) >= MISTAKE_DROP && unique) {
      found.push({ ...base, moves: [previous.uci, best], themes: [], numMoves: 1, kind: 'tactic', gain: Math.min(1000, scoreOf(v)) });
    }
  }
  // Mates first, then the biggest chances.
  return found.sort((a, b) => b.gain - a.gain).slice(0, PER_GAME);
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

export const OWN_GAMES_KEY = 'ctg_own_games_v3';
/** Earlier versions, found with other rules: only who and where are kept from them, and the games are searched again. */
const OLD_OWN_GAMES_KEYS = ['ctg_own_games_v2', 'ctg_own_games_v1'];

export interface OwnGamesStore {
  site: GameSite;
  user: string;
  /** Games already searched (no need to search them again). */
  analysed: string[];
  puzzles: OwnPuzzle[];
}

export function loadOwnGames(): OwnGamesStore | null {
  try {
    let raw = JSON.parse(localStorage.getItem(OWN_GAMES_KEY) ?? 'null') as OwnGamesStore | null;
    if (!raw) {
      for (const key of OLD_OWN_GAMES_KEYS) {
        const old = JSON.parse(localStorage.getItem(key) ?? 'null') as OwnGamesStore | null;
        localStorage.removeItem(key);
        if (old && !raw) raw = { site: old.site, user: old.user, analysed: [], puzzles: [] };
      }
    }
    if (!raw || (raw.site !== 'lichess' && raw.site !== 'chesscom') || !isUsername(raw.user)) return null;
    return {
      site: raw.site,
      user: raw.user,
      analysed: Array.isArray(raw.analysed) ? raw.analysed.filter((x) => typeof x === 'string').slice(-200) : [],
      puzzles: Array.isArray(raw.puzzles) ? raw.puzzles.filter((p) => p && (p.kind === 'mate' || p.kind === 'tactic')).slice(0, 300) : [],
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
