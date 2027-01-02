// Puzzles from the player's own games: their recent games (Lichess or Chess.com, fetched by the server) searched by the
// engine in the browser (gameScan.ts), and each combination that was on the board becomes a puzzle, whether the player missed it, found
// it, or the opponent had it. What was found is kept in the browser and on the account (src/sync/data.ts).
// Pure code (no engine), so it is tested without one.

import { Chess } from 'chess.js';
import { parts, winChance } from './combination.ts';
import { TACTIC_KINDS, tacticOf, type TacticKind } from './tactic.ts';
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

/** A score as it is kept with a puzzle: a mate, or a queen up, is 10. */
export function capped(score: number): number {
  return Math.max(-1000, Math.min(1000, score));
}

/** Whose chance it was: the player missed it, the player found it, or it was the opponent's. */
export type Group = 'missed' | 'found' | 'against';
export const GROUPS: Group[] = ['missed', 'found', 'against'];

/** How much hung on a chance, 0..1, to put the biggest first. A mate counts as everything. */
function weight(p: Pick<OwnPuzzle, 'kind' | 'gain' | 'left'>): number {
  return p.kind === 'mate' ? 1 : winChance(p.gain) - winChance(p.left ?? 0);
}

/** The version of the rules (combination.ts, gameScan.ts): one more when they change, and every puzzle kept is looked at again. */
export const RULES = 8;

export interface OwnPuzzle extends Puzzle {
  gameId: string;
  gameUrl: string;
  site: GameSite;
  opponent: string;
  /** When the game was played (ms). */
  playedAt: number;
  /** The number of the move in the game ("move 23"). */
  moveNumber: number;
  /** The move made in the game instead of the first one, or that one itself. */
  played: string;
  group: Group;
  /** Played to the mate, or not. */
  kind: 'mate' | 'tactic';
  /** Of a mate: in how many moves. */
  mateIn?: number;
  /** What the right move was worth, in centipawns for the side that solves (capped at 1000). */
  gain: number;
  /** The combination and how the game would have gone on (UCI, the right move first), to show why it wins. */
  line: string[];
  /** Solved here after it was found. */
  solved?: boolean;
  /** Which tactic it was, when it has a name. */
  tactic?: TacticKind;
  /** Other last moves that are right as well (UCI). */
  alternatives?: string[];
  /** What was left after the move played, in centipawns for the same side; missing when the right move was played. */
  left?: number;
  /** The rules it was judged by (RULES); a puzzle found by older ones is looked at again (recheckPuzzle). */
  checked?: number;
  /** Looked at again and not a fair puzzle: kept so that the account's copy does not bring it back, and never shown. */
  out?: boolean;
}

/** The names of the Lichess puzzle themes, so that a fork from a game counts with the other forks in the statistics. */
function themesOf(mateIn: number | undefined, tactic: TacticKind | undefined): string[] {
  if (mateIn) return ['mate', `mateIn${mateIn}`];
  return tactic === 'fork' || tactic === 'pin' ? [tactic] : [];
}

/** A combination as the search finds it, for the side that solves. */
export interface Combination {
  /** The moves to find with the answers between them (UCI): the first and the last are the solver's. */
  moves: string[];
  /** The same, and how it goes on. */
  line: string[];
  mate: boolean;
  /** The score of the right move (scoreOf). */
  gain: number;
  /** Other last moves that are right as well. */
  alternatives?: string[];
}

/** What a combination makes of a puzzle, whatever game it is from. `fen`: the position to solve. */
export function puzzleParts(fen: string, found: Combination): Pick<OwnPuzzle, 'themes' | 'numMoves' | 'kind' | 'mateIn' | 'gain' | 'line' | 'tactic' | 'alternatives' | 'checked'> {
  const numMoves = (found.moves.length + 1) / 2;
  const mateIn = found.mate ? numMoves : undefined;
  const tactic = mateIn ? undefined : (tacticOf(fen, found.line) ?? undefined);
  return {
    themes: themesOf(mateIn, tactic),
    numMoves,
    kind: mateIn ? 'mate' : 'tactic',
    ...(mateIn ? { mateIn } : {}),
    gain: capped(found.gain),
    line: found.line,
    ...(tactic ? { tactic } : {}),
    ...(found.alternatives ? { alternatives: found.alternatives } : {}),
    checked: RULES,
  };
}

/** The puzzle of the combination that was there before move `i` of a game. `left`: what the move played left (scoreOf), when it was another one. */
export function ownPuzzle(game: OwnGame, positions: GamePosition[], i: number, found: Combination, left: number | null): OwnPuzzle {
  const p = positions[i];
  const mine = p.turn === game.color;
  return {
    puzzleId: `${game.site}-${game.id}-${i}`,
    fen: positions[i - 1].fen,
    moves: [positions[i - 1].uci, ...found.moves],
    rating: 0,
    ratingDeviation: 0,
    popularity: 0,
    gameId: game.id,
    gameUrl: game.url,
    site: game.site,
    opponent: game.opponent,
    playedAt: game.playedAt,
    moveNumber: Math.floor(i / 2) + 1,
    played: p.san,
    group: !mine ? 'against' : left === null ? 'found' : 'missed',
    ...puzzleParts(p.fen, found),
    ...(left !== null ? { left: capped(left) } : {}),
  };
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

interface ChessComGame {
  url?: string;
  pgn?: string;
  rules?: string;
  end_time?: number;
  white?: { username?: string };
  black?: { username?: string };
}

const SAN = /^(?:O-O(?:-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?$/;

/**
 * The moves of a PGN with one line of play, read as text. chess.js plays every move to read it, which took the server more
 * than a second for a hundred games, and the site stood still for everybody meanwhile. The moves are played (and a wrong
 * one ends the game) in the player's browser, by gamePositions.
 */
export function pgnMoves(pgn: string): string[] {
  const text = pgn
    .replace(/^\s*\[[^\n]*\]\s*$/gm, ' ') // the headers
    .replace(/\{[^}]*\}/g, ' ') // the clock times and comments
    .replace(/\d+\.(?:\.\.)?/g, ' ') // the move numbers
    .replace(/\$\d+/g, ' ');
  const moves: string[] = [];
  for (const word of text.split(/\s+/)) {
    if (!word) continue;
    const san = word.replace(/[!?]+$/, '');
    if (!SAN.test(san)) break; // the result, or something that is not a move
    moves.push(san);
  }
  return moves;
}

/** Chess.com: the newest games of a monthly archive (JSON with PGNs), at most `limit` of them. Standard chess only. */
export function parseChessComGames(json: unknown, user: string, limit = Infinity): OwnGame[] {
  const games = (json as { games?: unknown[] } | null)?.games;
  if (!Array.isArray(games)) return [];
  const out: OwnGame[] = [];
  // A month can hold hundreds of games: the newest first, and only as many as are needed.
  const newest = (games.filter((g) => g !== null && typeof g === 'object') as ChessComGame[]).sort((a, b) => (b.end_time ?? 0) - (a.end_time ?? 0));
  for (const g of newest) {
    if (out.length >= limit) break;
    if (!g.pgn || (g.rules && g.rules !== 'chess') || /\[SetUp "1"\]/.test(g.pgn)) continue;
    const white = g.white?.username ?? '';
    const black = g.black?.username ?? '';
    const color = white.toLowerCase() === user.toLowerCase() ? 'white' : black.toLowerCase() === user.toLowerCase() ? 'black' : null;
    if (!color) continue;
    const moves = pgnMoves(g.pgn);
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

// ---- What is kept (in the browser and on the account) ----

export const OWN_GAMES_KEY = 'ctg_own_games_v4';
/** Earlier versions, found with other rules: only who and where are kept from them, and the games are searched again. */
const OLD_OWN_GAMES_KEYS = ['ctg_own_games_v3', 'ctg_own_games_v2', 'ctg_own_games_v1'];
/** The account keeps at most 200 kB for each kind of result (supabase/schema.sql); these stay well under it. */
export const PUZZLES_KEPT = 300;
export const GAMES_KEPT = 400;
export const OWN_GAMES_EVENT = 'ctg:own-games';

export interface OwnPlayer {
  user: string;
  /** When the newest games were last looked at (ms). */
  checkedAt: number;
  /**
   * When this name was typed (ms). It decides between two copies with different players: the name typed last stays. (The time of
   * the last look can not: a new player has none until the search is over, and the account's copy won meanwhile and took away
   * everything found so far.) Missing in what was kept before 24 December 2026.
   */
  chosenAt?: number;
}

export interface SearchedGame {
  /** When it was played (ms). */
  at: number;
  /** How many puzzles it gave. */
  puzzles: number;
  /** The rules it was searched by (RULES); missing before there were any here. One searched by older ones is searched again. */
  rules?: number;
  /** How many blunders the player made in it. */
  blunders?: number;
}

export interface OwnGamesStore {
  /** The player on each site: one on Lichess and one on Chess.com. */
  players: Partial<Record<GameSite, OwnPlayer>>;
  /** Every game searched ("lichess-abc123"), so it is not searched twice and the weekly report can count. */
  games: Record<string, SearchedGame>;
  /** The puzzles found, those of the newest game first. */
  puzzles: OwnPuzzle[];
  /** When a free account searched last (ms), 0 before its first search: the next one opens a week later (searchOpensAt). */
  freeSearchAt: number;
  /** When the player of a site was removed (ms), so that the account's older copy does not bring the games back. */
  removed?: Partial<Record<GameSite, number>>;
}

export const EMPTY_STORE: OwnGamesStore = { players: {}, games: {}, puzzles: [], freeSearchAt: 0 };

export function gameKey(site: GameSite, id: string): string {
  return `${site}-${id}`;
}

/** Newest game first; in one game the later move first; then by id, so the same puzzles always stand in the same order. */
function byNewest(a: OwnPuzzle, b: OwnPuzzle): number {
  return b.playedAt - a.playedAt || b.moveNumber - a.moveNumber || (a.puzzleId < b.puzzleId ? -1 : 1);
}

/** Two puzzles, the more impressive one first: a mate, then the one on which the most hung. */
export function byImpact(a: OwnPuzzle, b: OwnPuzzle): number {
  return weight(b) - weight(a) || (a.mateIn ?? 9) - (b.mateIn ?? 9) || byNewest(a, b);
}

/** The position the player had to find the move in, without the move counters. */
function positionKey(p: OwnPuzzle): string {
  const chess = new Chess(p.fen);
  try {
    chess.move({ from: p.moves[0].slice(0, 2), to: p.moves[0].slice(2, 4), promotion: p.moves[0][4] || undefined });
  } catch {
    return p.puzzleId;
  }
  return chess.fen().split(' ').slice(0, 3).join(' ');
}

/** The same position twice in one game (a repetition of moves): only the first time stays, the others are marked `out`. */
function withoutRepeats(puzzles: OwnPuzzle[]): OwnPuzzle[] {
  const byGame = new Map<string, OwnPuzzle[]>();
  for (const p of puzzles) {
    const key = `${p.site}-${p.gameId}-${p.moves[1]}`;
    byGame.set(key, [...(byGame.get(key) ?? []), p]);
  }
  const repeats = new Set<string>();
  for (const same of byGame.values()) {
    if (same.length < 2) continue;
    const seen = new Set<string>();
    for (const p of same.sort((a, b) => a.moveNumber - b.moveNumber)) {
      const key = positionKey(p);
      if (seen.has(key)) repeats.add(p.puzzleId);
      seen.add(key);
    }
  }
  return repeats.size === 0 ? puzzles : puzzles.map((p) => (repeats.has(p.puzzleId) && !p.out ? { ...p, out: true } : p));
}

/** The chances to show and to solve: without those that turned out not to be fair puzzles. */
export function chances(store: OwnGamesStore): OwnPuzzle[] {
  return store.puzzles.filter((p) => !p.out);
}

/** How many puzzles every game gave, without those that turned out not to be fair. */
function puzzlesByGame(store: OwnGamesStore): number[] {
  const out = new Map<string, number>();
  for (const p of store.puzzles) if (p.out) out.set(gameKey(p.site, p.gameId), (out.get(gameKey(p.site, p.gameId)) ?? 0) + 1);
  return Object.entries(store.games).map(([key, g]) => Math.max(0, g.puzzles - (out.get(key) ?? 0)));
}

/** What looking again said about a puzzle: the same one by the rules of today, or null when it is not fair by them. */
export type Check = OwnPuzzle | null;

export function withChecks(store: OwnGamesStore, checks: Map<string, Check>): OwnGamesStore {
  const puzzles = store.puzzles.map((p) => {
    const now = checks.get(p.puzzleId);
    if (now === undefined) return p;
    // It may have been solved while it was looked at.
    return now === null ? { ...p, checked: RULES, out: true } : { ...now, ...(p.solved ? { solved: true } : {}) };
  });
  return { ...store, puzzles };
}

/** The store within its limits and in order: the newest puzzles and games stay. */
function tidy(store: OwnGamesStore): OwnGamesStore {
  const puzzles = withoutRepeats([...store.puzzles].sort(byNewest).slice(0, PUZZLES_KEPT));
  const keys = Object.keys(store.games).sort((a, b) => store.games[b].at - store.games[a].at || (a < b ? -1 : 1));
  return {
    players: store.players,
    games: Object.fromEntries(keys.slice(0, GAMES_KEPT).map((k) => [k, store.games[k]])),
    puzzles,
    freeSearchAt: store.freeSearchAt,
    ...(store.removed ? { removed: store.removed } : {}),
  };
}

const DAY_MS = 86_400_000;

/**
 * When a plan with one search in `everyDays` days (utils/access.ts) may search again: 0 when it may now, else the start of
 * that day. The days count and not the hours, so somebody who comes on the same day every week never comes too early.
 */
export function searchOpensAt(store: OwnGamesStore | null, everyDays: number, now: number): number {
  // Better rules find more: a search made by the old ones does not use up the week.
  if (store && hasOldGames(store)) return 0;
  const last = store?.freeSearchAt ?? 0;
  // A search "tomorrow" was written by a device with a wrong clock.
  if (everyDays === 0 || last === 0 || last > now + DAY_MS) return 0;
  const day = new Date(last);
  const opens = new Date(day.getFullYear(), day.getMonth(), day.getDate() + everyDays).getTime();
  return opens > now ? opens : 0;
}

/** The store ready for the games of this player: another name on the same site starts afresh there. */
export function withPlayer(store: OwnGamesStore, site: GameSite, user: string, now = Date.now()): OwnGamesStore {
  const known = store.players[site];
  if (known && known.user.toLowerCase() === user.toLowerCase()) return store;
  const rest = withoutSite(store, site);
  // Later than the one before and than a removal, also when the clock of another device was ahead.
  const chosenAt = Math.max(now, (known?.chosenAt ?? 0) + 1, (store.removed?.[site] ?? 0) + 1);
  return { ...rest, players: { ...rest.players, [site]: { user, checkedAt: 0, chosenAt } } };
}

function withoutSite(store: OwnGamesStore, site: GameSite): OwnGamesStore {
  const players = { ...store.players };
  delete players[site];
  return tidy({
    players,
    games: Object.fromEntries(Object.entries(store.games).filter(([k]) => !k.startsWith(`${site}-`))),
    puzzles: store.puzzles.filter((p) => p.site !== site),
    freeSearchAt: store.freeSearchAt,
    ...(store.removed ? { removed: store.removed } : {}),
  });
}

/** Takes a player away with all the games and puzzles, on every device. The free search of the week stays used. */
export function removePlayer(store: OwnGamesStore, site: GameSite, now: number): OwnGamesStore {
  const player = store.players[site];
  const at = Math.max(now, (player?.checkedAt ?? 0) + 1, (player?.chosenAt ?? 0) + 1);
  return { ...withoutSite(store, site), removed: { ...store.removed, [site]: at } };
}

/** The games of one site only: the page shows one player at a time, never two mixed together. */
export function onlySite(store: OwnGamesStore, site: GameSite): OwnGamesStore {
  return withoutSite(store, site === 'lichess' ? 'chesscom' : 'lichess');
}

/** Which player this browser looks at (a setting of the device, not of the account). */
const SHOWN_KEY = 'ctg_own_games_shown_v1';

export function shownSite(store: OwnGamesStore | null): GameSite {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(SHOWN_KEY);
  } catch {
    // storage blocked: the first one
  }
  if ((saved === 'lichess' || saved === 'chesscom') && store?.players[saved]) return saved;
  return store?.players.chesscom && !store.players.lichess ? 'chesscom' : 'lichess';
}

export function saveShownSite(site: GameSite): void {
  try {
    localStorage.setItem(SHOWN_KEY, site);
  } catch {
    // storage blocked: only for this visit
  }
}

/** The games of the player this browser looks at, for the Dashboard. */
export function loadShownGames(): OwnGamesStore | null {
  const store = loadOwnGames();
  return store && onlySite(store, shownSite(store));
}

const isOld = (g: SearchedGame) => (g.rules ?? 0) < RULES;

/** Whether games are kept (of one site, or of any) that were searched by older rules. */
export function hasOldGames(store: OwnGamesStore, site?: GameSite): boolean {
  return Object.entries(store.games).some(([k, g]) => (!site || k.startsWith(`${site}-`)) && isOld(g));
}

/** Whether a game was searched already, by the rules of today. */
export function isSearched(store: OwnGamesStore | null, site: GameSite, id: string): boolean {
  const g = store?.games[gameKey(site, id)];
  return g !== undefined && !isOld(g);
}

/** How many blunders the player made in the games kept, or null while that is not known of nearly all of them. */
export function blundersIn(store: OwnGamesStore): { blunders: number; games: number } | null {
  const all = Object.values(store.games);
  const counted = all.filter((g) => g.blunders !== undefined);
  if (counted.length === 0 || counted.length < all.length * 0.9) return null;
  return { blunders: counted.reduce((sum, g) => sum + g.blunders!, 0), games: counted.length };
}

/** After a whole search: the old games it did not reach any more (older than those a search takes) stay as they are. */
export function withoutOldGames(store: OwnGamesStore, site: GameSite): OwnGamesStore {
  if (!hasOldGames(store, site)) return store;
  return { ...store, games: Object.fromEntries(Object.entries(store.games).map(([k, g]) => [k, k.startsWith(`${site}-`) && isOld(g) ? { ...g, rules: RULES } : g])) };
}

/** A game was searched: it is remembered with its puzzles. What older rules had found in it and these did not is out. */
export function addGame(store: OwnGamesStore, game: OwnGame, puzzles: OwnPuzzle[], blunders?: number): OwnGamesStore {
  const known = new Map(store.puzzles.map((p) => [p.puzzleId, p]));
  const ids = new Set(puzzles.map((p) => p.puzzleId));
  const rest = store.puzzles
    .filter((p) => !ids.has(p.puzzleId))
    .map((p) => (p.site === game.site && p.gameId === game.id && !p.solved && !p.out ? { ...p, out: true, checked: RULES } : p));
  const before = rest.filter((p) => p.site === game.site && p.gameId === game.id).length;
  return tidy({
    ...store,
    games: { ...store.games, [gameKey(game.site, game.id)]: { at: game.playedAt, puzzles: puzzles.length + before, rules: RULES, ...(blunders !== undefined ? { blunders } : {}) } },
    puzzles: [...puzzles.map((p) => (known.get(p.puzzleId)?.solved ? { ...p, solved: true } : p)), ...rest],
  });
}

/**
 * How many games to ask for next, 0 when there are enough or there are no more. Lichess sends about 5 games a second, so a hundred at
 * once meant half a minute of waiting before anything happened: the first ten come alone, and the rest while those are searched.
 * Games without a move are left out on the way, so it goes on until there are as many as wanted. Chess.com sends a whole month at
 * once. `got`: how many there are so far; `last`: how many the last part had (nothing: that was all).
 */
export function nextPart(site: GameSite, wanted: number, got: number, last: number): number {
  if (got === 0 && last !== 0) return site === 'lichess' ? Math.min(wanted, 10) : wanted;
  if (site !== 'lichess' || last === 0) return 0;
  return Math.max(0, Math.min(30, wanted - got));
}

/** When the newest game searched on a site was played (0: none yet, or some have to be searched again by newer rules). */
export function newestGame(store: OwnGamesStore, site: GameSite): number {
  if (hasOldGames(store, site)) return 0;
  return Object.entries(store.games).reduce((max, [k, g]) => (k.startsWith(`${site}-`) ? Math.max(max, g.at) : max), 0);
}

/** Since when a player is there, to compare with a removal: 0 for none. */
function since(player: OwnPlayer | undefined): number {
  return player ? (player.chosenAt ?? player.checkedAt) : 0;
}

/**
 * The games a guest searched, for the account that signs in next: somebody who sees their puzzles logs in to solve them. A site
 * where the account has another player already is left out, or the name typed last would take the place of the account's own games.
 */
export function guestGamesFor(account: unknown, guest: unknown): OwnGamesStore | null {
  const mine = parseOwnGames(account);
  let found = parseOwnGames(guest);
  for (const site of ['lichess', 'chesscom'] as const) {
    const player = mine?.players[site];
    const searched = found?.players[site];
    if (found && player && searched && player.user.toLowerCase() !== searched.user.toLowerCase()) found = withoutSite(found, site);
  }
  return found && Object.keys(found.players).length > 0 ? found : null;
}

/** What a puzzle looks like written down, without what the player did with it. */
const written = (p: OwnPuzzle) => JSON.stringify({ ...toStored(p), done: 0, out: 0 });

/**
 * What a guest has searched joins the account they sign in to. Not when that account has used its free search of the week: else signing out,
 * searching as a guest and signing in again would be one more search.
 */
export function joinOwnGames(account: unknown, guest: unknown, everyDays: number, now = Date.now()): OwnGamesStore {
  const own = parseOwnGames(account);
  return own && searchOpensAt(own, everyDays, now) > 0 ? own : mergeOwnGames(account, guest);
}

/**
 * Two copies put together (this browser's and the account's, or a guest's and the account's): the games and puzzles of
 * both. When they are of different players on the same site, the name typed last stays. Merging twice changes nothing.
 */
export function mergeOwnGames(a: unknown, b: unknown): OwnGamesStore {
  let x = parseOwnGames(a) ?? EMPTY_STORE;
  let y = parseOwnGames(b) ?? EMPTY_STORE;
  const removed: NonNullable<OwnGamesStore['removed']> = {};
  for (const site of ['lichess', 'chesscom'] as const) {
    const at = Math.max(x.removed?.[site] ?? 0, y.removed?.[site] ?? 0);
    if (at === 0) continue;
    removed[site] = at;
    if (since(x.players[site]) <= at) x = withoutSite(x, site);
    if (since(y.players[site]) <= at) y = withoutSite(y, site);
  }
  const players: OwnGamesStore['players'] = {};
  for (const site of ['lichess', 'chesscom'] as const) {
    const p = x.players[site];
    const q = y.players[site];
    if (!p || !q) {
      const only = p ?? q;
      if (only) players[site] = only;
      continue;
    }
    if (p.user.toLowerCase() !== q.user.toLowerCase()) {
      // The name typed last. One without the time of it was typed before that was written down, so earlier.
      const order = (p.chosenAt ?? 0) - (q.chosenAt ?? 0) || p.checkedAt - q.checkedAt;
      const keepsX = order > 0 || (order === 0 && p.user.toLowerCase() < q.user.toLowerCase());
      if (keepsX) y = withoutSite(y, site);
      else x = withoutSite(x, site);
      players[site] = keepsX ? p : q;
      continue;
    }
    const later = p.checkedAt > q.checkedAt || (p.checkedAt === q.checkedAt && p.user < q.user) ? p : q;
    const chosenAt = Math.max(p.chosenAt ?? 0, q.chosenAt ?? 0);
    players[site] = { ...later, ...(chosenAt > 0 ? { chosenAt } : {}) };
  }
  const puzzles = new Map<string, OwnPuzzle>();
  for (const p of [...x.puzzles, ...y.puzzles]) {
    const before = puzzles.get(p.puzzleId);
    if (!before) puzzles.set(p.puzzleId, p);
    else {
      // The copy looked at last knows best; solved in one of them is solved. Two engines may see the same moment a little differently: every
      // device takes the same one of the two, or they would send them back and forth.
      const later = (p.checked ?? 0) - (before.checked ?? 0) || (written(p) < written(before) ? 1 : -1);
      const best = later > 0 ? p : before;
      puzzles.set(p.puzzleId, { ...best, ...(p.solved || before.solved ? { solved: true } : {}), ...((p.checked ?? 0) === (before.checked ?? 0) && (p.out || before.out) ? { out: true } : {}) });
    }
  }
  const games: OwnGamesStore['games'] = { ...x.games };
  for (const [key, g] of Object.entries(y.games)) {
    const other = games[key];
    if (!other || (g.rules ?? 0) > (other.rules ?? 0)) games[key] = g;
    else if ((g.rules ?? 0) === (other.rules ?? 0)) {
      const blunders = Math.max(other.blunders ?? -1, g.blunders ?? -1);
      games[key] = { ...other, at: Math.max(other.at, g.at), puzzles: Math.max(other.puzzles, g.puzzles), ...(blunders >= 0 ? { blunders } : {}) };
    }
  }
  return tidy({ players, games, puzzles: [...puzzles.values()], freeSearchAt: Math.max(x.freeSearchAt, y.freeSearchAt), ...(Object.keys(removed).length > 0 ? { removed } : {}) });
}

// A puzzle as it is stored: short, because the account has room for 200 kB. What follows from the id (the site, the game,
// whose move it was, the address of the game) is not written down.
interface StoredPuzzle {
  id: string;
  fen: string;
  moves: string;
  line?: string;
  played: string;
  gain: number;
  mate?: number;
  at: number;
  vs: string;
  url?: string;
  done?: 1;
  left?: number;
  /** Other right answers. */
  or?: string;
  kind?: TacticKind;
  /** f: found in the game, a: the opponent's; missing: missed. */
  who?: 'f' | 'a';
  ok?: number;
  out?: 1;
}

const WHO: Record<Group, StoredPuzzle['who']> = { missed: undefined, found: 'f', against: 'a' };
const groupOf = (who: unknown): Group => (who === 'f' ? 'found' : who === 'a' ? 'against' : 'missed');

const PUZZLE_ID = /^(lichess|chesscom)-([A-Za-z0-9_-]{1,40})-(\d{1,3})$/;
const UCI_LIST = /^[a-h][1-8][a-h][1-8][qrbn]?(?: [a-h][1-8][a-h][1-8][qrbn]?)*$/;

/** The usual address of a game, from the player's side. `ply`: the move of the puzzle, the opponent's when it is `against`. */
function usualUrl(site: GameSite, gameId: string, ply: number, group: Group): string {
  const black = (ply % 2 === 1) !== (group === 'against');
  return site === 'lichess' ? `https://lichess.org/${gameId}${black ? '/black' : ''}` : `https://www.chess.com/game/live/${gameId}`;
}

function toStored(p: OwnPuzzle): StoredPuzzle {
  const ply = Number(PUZZLE_ID.exec(p.puzzleId)?.[3] ?? 0);
  return {
    id: p.puzzleId,
    fen: p.fen,
    moves: p.moves.join(' '),
    // When it does not go on after the last move, it is the puzzle itself.
    ...(p.line.length > p.moves.length - 1 ? { line: p.line.join(' ') } : {}),
    played: p.played,
    gain: p.gain,
    ...(p.mateIn ? { mate: p.mateIn } : {}),
    at: p.playedAt,
    vs: p.opponent,
    ...(p.gameUrl !== usualUrl(p.site, p.gameId, ply, p.group) ? { url: p.gameUrl } : {}),
    ...(p.solved ? { done: 1 as const } : {}),
    ...(p.left !== undefined ? { left: p.left } : {}),
    ...(p.tactic ? { kind: p.tactic } : {}),
    ...(WHO[p.group] ? { who: WHO[p.group] } : {}),
    ...(p.alternatives?.length ? { or: p.alternatives.join(' ') } : {}),
    ...(p.checked ? { ok: p.checked } : {}),
    ...(p.out ? { out: 1 as const } : {}),
  };
}

function fromStored(raw: unknown): OwnPuzzle | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<StoredPuzzle>;
  const id = PUZZLE_ID.exec(String(s.id ?? ''));
  if (!id || typeof s.fen !== 'string' || typeof s.moves !== 'string' || !UCI_LIST.test(s.moves) || typeof s.played !== 'string') return null;
  const moves = s.moves.split(' ');
  if (moves.length < 2) return null;
  const site = id[1] as GameSite;
  const ply = Number(id[3]);
  const group = groupOf(s.who);
  const mateIn = typeof s.mate === 'number' && s.mate >= 1 ? s.mate : undefined;
  const tactic = !mateIn && TACTIC_KINDS.includes(s.kind as TacticKind) ? s.kind : undefined;
  const url = typeof s.url === 'string' && /^https:\/\/(?:www\.chess\.com|lichess\.org)\//.test(s.url) ? s.url : usualUrl(site, id[2], ply, group);
  return {
    puzzleId: id[0],
    fen: s.fen,
    moves,
    rating: 0,
    ratingDeviation: 0,
    popularity: 0,
    themes: themesOf(mateIn, tactic),
    numMoves: Math.floor(moves.length / 2),
    gameId: id[2],
    gameUrl: url,
    site,
    opponent: typeof s.vs === 'string' ? s.vs.slice(0, 40) : '',
    playedAt: typeof s.at === 'number' && Number.isFinite(s.at) ? s.at : 0,
    moveNumber: Math.floor(ply / 2) + 1,
    played: s.played.slice(0, 12),
    group,
    kind: mateIn ? 'mate' : 'tactic',
    ...(mateIn ? { mateIn } : {}),
    gain: typeof s.gain === 'number' && Number.isFinite(s.gain) ? capped(s.gain) : 0,
    line: typeof s.line === 'string' && UCI_LIST.test(s.line) ? s.line.split(' ') : moves.slice(1),
    ...(s.done ? { solved: true } : {}),
    ...(typeof s.left === 'number' && Number.isFinite(s.left) ? { left: capped(s.left) } : {}),
    ...(tactic ? { tactic } : {}),
    ...(typeof s.or === 'string' && UCI_LIST.test(s.or) ? { alternatives: s.or.split(' ') } : {}),
    ...(typeof s.ok === 'number' && s.ok > 0 ? { checked: s.ok } : {}),
    ...(s.out ? { out: true } : {}),
  };
}

/** The store as it is written down. */
export function storedOwnGames(store: OwnGamesStore): unknown {
  return {
    players: store.players,
    games: Object.fromEntries(Object.entries(store.games).map(([k, g]) => [k, g.rules ? [g.at, g.puzzles, g.rules, ...(g.blunders !== undefined ? [g.blunders] : [])] : [g.at, g.puzzles]])),
    puzzles: store.puzzles.map(toStored),
    ...(store.freeSearchAt > 0 ? { freeSearchAt: store.freeSearchAt } : {}),
    ...(store.removed ? { removed: store.removed } : {}),
  };
}

/** Reads what storedOwnGames wrote (or a store itself); null for anything else, and for a store without a player (and without one that was removed). */
export function parseOwnGames(value: unknown): OwnGamesStore | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as { players?: unknown; games?: unknown; puzzles?: unknown; freeSearchAt?: unknown; removed?: unknown };
  const players: OwnGamesStore['players'] = {};
  for (const site of ['lichess', 'chesscom'] as const) {
    const p = (v.players as Record<string, unknown> | null | undefined)?.[site] as Partial<OwnPlayer> | undefined;
    if (p && isUsername(p.user)) {
      const chosenAt = typeof p.chosenAt === 'number' && Number.isFinite(p.chosenAt) && p.chosenAt > 0 ? p.chosenAt : 0;
      players[site] = { user: p.user, checkedAt: typeof p.checkedAt === 'number' && p.checkedAt > 0 ? p.checkedAt : 0, ...(chosenAt > 0 ? { chosenAt } : {}) };
    }
  }
  const removed: NonNullable<OwnGamesStore['removed']> = {};
  for (const site of ['lichess', 'chesscom'] as const) {
    const at = (v.removed as Record<string, unknown> | null | undefined)?.[site];
    if (typeof at === 'number' && Number.isFinite(at) && at > 0) removed[site] = at;
  }
  const anyRemoved = Object.keys(removed).length > 0;
  if (Object.keys(players).length === 0 && !anyRemoved) return null;
  const games: OwnGamesStore['games'] = {};
  for (const [key, g] of Object.entries((v.games ?? {}) as Record<string, unknown>)) {
    if (!/^(?:lichess|chesscom)-[A-Za-z0-9_-]{1,40}$/.test(key)) continue;
    const [at, puzzles, rules, blunders] = Array.isArray(g) ? g : [(g as SearchedGame | null)?.at, (g as SearchedGame | null)?.puzzles, (g as SearchedGame | null)?.rules, (g as SearchedGame | null)?.blunders];
    if (typeof at === 'number' && typeof puzzles === 'number') games[key] = { at, puzzles, ...(typeof rules === 'number' && rules > 0 ? { rules } : {}), ...(typeof blunders === 'number' && blunders >= 0 ? { blunders } : {}) };
  }
  const puzzles = (Array.isArray(v.puzzles) ? v.puzzles : [])
    .map((p) => fromStored(p && typeof p === 'object' && 'puzzleId' in p ? toStored(p as OwnPuzzle) : p))
    .filter((p): p is OwnPuzzle => p !== null);
  const freeSearchAt = typeof v.freeSearchAt === 'number' && v.freeSearchAt > 0 ? v.freeSearchAt : 0;
  return tidy({ players, games, puzzles, freeSearchAt, ...(anyRemoved ? { removed } : {}) });
}

export function loadOwnGames(): OwnGamesStore | null {
  try {
    const now = parseOwnGames(JSON.parse(localStorage.getItem(OWN_GAMES_KEY) ?? 'null'));
    if (now) return now;
    let found: OwnGamesStore | null = null;
    for (const key of OLD_OWN_GAMES_KEYS) {
      const old = JSON.parse(localStorage.getItem(key) ?? 'null') as { site?: unknown; user?: unknown } | null;
      localStorage.removeItem(key);
      if (!found && old && (old.site === 'lichess' || old.site === 'chesscom') && isUsername(old.user)) {
        found = { ...EMPTY_STORE, players: { [old.site]: { user: old.user, checkedAt: 0 } } };
      }
    }
    return found;
  } catch {
    return null;
  }
}

export function saveOwnGames(store: OwnGamesStore): void {
  try {
    localStorage.setItem(OWN_GAMES_KEY, JSON.stringify(storedOwnGames(store)));
    window.dispatchEvent(new Event(OWN_GAMES_EVENT));
  } catch {
    // storage full: the puzzles stay on screen for this visit
  }
}

// ---- The weekly report ----

export interface ReportWeek {
  /** The Monday the week starts on, local time (ms). */
  start: number;
  games: number;
  blunders: number;
}

/** The Monday 0:00 of the week of a moment, local time. */
export function weekStart(at: number): number {
  const d = new Date(at);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime();
}

/** The last `count` weeks up to now, the oldest first: games played and blunders made in each (weeks without games too). */
export function weeklyReport(store: OwnGamesStore, now: number, count = 8): ReportWeek[] {
  const weeks: ReportWeek[] = [];
  const d = new Date(weekStart(now));
  for (let i = count - 1; i >= 0; i--) weeks.push({ start: new Date(d.getFullYear(), d.getMonth(), d.getDate() - 7 * i).getTime(), games: 0, blunders: 0 });
  for (const g of Object.values(store.games)) {
    const week = weeks.find((w) => w.start === weekStart(g.at));
    if (!week || g.blunders === undefined) continue;
    week.games += 1;
    week.blunders += g.blunders;
  }
  return weeks;
}

/** Fewer games than this in a week say nothing about it. */
export const REPORT_LEAST = 3;

/**
 * How the last week with games compares with the one with games before it, in blunders per game: -40 is 40% fewer.
 * Null when one of them has too few games to say anything.
 */
export function reportTrend(weeks: ReportWeek[], least = REPORT_LEAST): number | null {
  const played = weeks.filter((w) => w.games > 0);
  const last = played.at(-1);
  const before = played.at(-2);
  if (!last || !before || last.games < least || before.games < least || before.blunders === 0) return null;
  return Math.round((last.blunders / last.games / (before.blunders / before.games) - 1) * 100);
}

/** Puzzles per game, a little under what 290 games of five players gave (0.4 to 0.7 each), and how many games of the player's own that weighs as much as. */
const TYPICAL_PUZZLES = 0.5;
const TYPICAL_WEIGHT = 30;

/**
 * About how many puzzles `games` games hold, going by those already searched (null: too few to say). Ten games in a row can
 * hold 1 or 12 for the same player, so a few games are weighed against the usual number, and it is rounded down: it
 * is said next to a price and must not promise too much.
 */
export function expectedPuzzles(store: OwnGamesStore, games: number): number | null {
  const searched = puzzlesByGame(store);
  if (searched.length < 5) return null;
  const found = searched.reduce((sum, n) => sum + n, 0);
  if (found === 0) return null;
  return Math.floor(((found + TYPICAL_PUZZLES * TYPICAL_WEIGHT) * games) / (searched.length + TYPICAL_WEIGHT) / 10) * 10;
}

/** The combination and what follows, in the usual notation: "38... Re3+ 39. Kh2 Rf4+". */
export function lineText(p: OwnPuzzle): string {
  const chess = new Chess(p.fen);
  const out: string[] = [];
  try {
    const play = (m: string) => chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] || undefined }).san;
    play(p.moves[0]);
    let number = p.moveNumber;
    p.line.forEach((m, i) => {
      const white = chess.turn() === 'w';
      const san = play(m);
      out.push(white ? `${number}. ${san}` : i === 0 ? `${number}... ${san}` : san);
      if (!white) number += 1;
    });
  } catch {
    // a line that cannot be played ends where it can
  }
  return out.join(' ');
}
