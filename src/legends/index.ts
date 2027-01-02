// The chess legends section: /legends (all players), /legends/<player> (life and games) and
// /legends/<player>/<game> (one game to step through).

import { Chess } from 'chess.js';
import { ALEKHINE } from './alekhine.ts';
import { ANAND } from './anand.ts';
import { BOTVINNIK } from './botvinnik.ts';
import { CARLSEN } from './carlsen.ts';
import { CAPABLANCA } from './capablanca.ts';
import { FISCHER } from './fischer.ts';
import { KARPOV } from './karpov.ts';
import { KASPAROV } from './kasparov.ts';
import { KRAMNIK } from './kramnik.ts';
import { LASKER } from './lasker.ts';
import { MORPHY } from './morphy.ts';
import { POLGAR } from './polgar.ts';
import { TAL } from './tal.ts';
import { DING } from './ding.ts';
import { EUWE } from './euwe.ts';
import { GUKESH } from './gukesh.ts';
import { PETROSIAN } from './petrosian.ts';
import { SINDAROV } from './sindarov.ts';
import { SMYSLOV } from './smyslov.ts';
import { SPASSKY } from './spassky.ts';
import { STEINITZ } from './steinitz.ts';
import type { Legend, LegendGame } from './types.ts';

export type { Legend, LegendGame, GameNote, LegendSection } from './types.ts';

export const LEGENDS_BASE = '/world-champions';
// In order of birth.
export const LEGENDS: Legend[] = [
  STEINITZ, MORPHY, LASKER, CAPABLANCA, ALEKHINE, EUWE, BOTVINNIK, SMYSLOV, PETROSIAN, TAL, SPASSKY, FISCHER, KARPOV,
  KASPAROV, ANAND, KRAMNIK, POLGAR, CARLSEN, DING, SINDAROV, GUKESH,
];

/** The players who held the world title, in order of their first reign: the timeline of the index page. */
export const CHAMPIONS: Legend[] = LEGENDS.filter((l) => l.reign?.length).sort((a, b) => a.reign![0][0] - b.reign![0][0]);

export function legendPath(legend: Pick<Legend, 'slug'>): string {
  return `${LEGENDS_BASE}/${legend.slug}`;
}

export function gamePath(legend: Pick<Legend, 'slug'>, game: Pick<LegendGame, 'slug'>): string {
  return `${legendPath(legend)}/${game.slug}`;
}

export type LegendsRoute =
  | { kind: 'index' }
  | { kind: 'player'; legend: Legend }
  | { kind: 'game'; legend: Legend; game: LegendGame; index: number };

/** What a path under /legends shows, or null for an address that is not a page. */
export function legendsRoute(pathname: string): LegendsRoute | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === LEGENDS_BASE) return { kind: 'index' };
  if (!path.startsWith(`${LEGENDS_BASE}/`)) return null;
  const [playerSlug, gameSlug, ...rest] = path.slice(LEGENDS_BASE.length + 1).split('/');
  if (rest.length) return null;
  const legend = LEGENDS.find((l) => l.slug === playerSlug);
  if (!legend) return null;
  if (!gameSlug) return { kind: 'player', legend };
  const index = legend.games.findIndex((g) => g.slug === gameSlug);
  return index < 0 ? null : { kind: 'game', legend, game: legend.games[index], index };
}

/** Players not called by their last name: Chinese names put the family name first, and Gukesh goes by his given name. */
const SHORT_NAMES: Record<string, string> = { 'Ding Liren': 'Ding', 'Gukesh Dommaraju': 'Gukesh' };

/** The name a player is usually called by: "Tal", "Ding", "Gukesh". */
export function shortName(name: string): string {
  return SHORT_NAMES[name] ?? name.split(' ').slice(-1)[0];
}

/** "Tal vs Smyslov": the surnames, for titles and cards. */
export function gameTitle(game: Pick<LegendGame, 'white' | 'black'>): string {
  return `${shortName(game.white)} vs ${shortName(game.black)}`;
}

export interface GamePosition {
  /** The position after the move (ply -1: the start position). */
  fen: string;
  /** The move that led here, as squares (for the highlight). */
  from?: string;
  to?: string;
}

/** Every position of a game: index 0 is the start, index i+1 the position after move i. */
export function gamePositions(moves: string[]): GamePosition[] {
  const board = new Chess();
  const out: GamePosition[] = [{ fen: board.fen() }];
  for (const san of moves) {
    const move = board.move(san);
    out.push({ fen: board.fen(), from: move.from, to: move.to });
  }
  return out;
}

/** "19.Qxf7" or "11...Nxd5": a move with its number. */
export function moveLabel(ply: number, san: string): string {
  const number = Math.floor(ply / 2) + 1;
  return ply % 2 === 0 ? `${number}.${san}` : `${number}...${san}`;
}

/** The game as PGN text, for Board Analysis and for copying. */
export function gamePgn(game: LegendGame): string {
  const parts: string[] = [];
  game.moves.forEach((san, ply) => parts.push(ply % 2 === 0 ? `${ply / 2 + 1}. ${san}` : san));
  return `[White "${game.white}"]\n[Black "${game.black}"]\n\n${parts.join(' ')} ${game.result}`;
}

const SUFFIX = ' | Chess Tactics Guide';

/** The title of each page of the section (the page and the server use the same one). */
export function legendsTitle(route: LegendsRoute): string {
  if (route.kind === 'index') return `Chess World Champions: Lives and Best Games${SUFFIX}`;
  if (route.kind === 'player') {
    const full = `${route.legend.name}: Biography and ${route.legend.games.length} Best Games`;
    // Long names (José Raúl Capablanca) would push the title past what search results show.
    return (full.length <= 48 ? full : `${route.legend.name}: Life and Best Games`) + SUFFIX;
  }
  // The game's own headline says what people search for ("Kasparov's Immortal"); a long one falls back to the number
  // of the game in the match, so two games of one match never share a title.
  const players = `${gameTitle(route.game)} ${route.game.year}`;
  const named = `${players}: ${route.game.headline}`;
  if (named.length <= 48) return named + SUFFIX;
  if (route.game.titleNote) return `${players}: ${route.game.titleNote}${SUFFIX}`;
  const number = /^World Championship, game (\d+)$/.exec(route.game.event)?.[1];
  return (number ? `${players}, Game ${number} Annotated` : `${players}: Annotated Game`) + SUFFIX;
}

export const LEGENDS_INDEX_DESCRIPTION =
  'Every world chess champion on one timeline. Open a champion to read his life story and replay his most beautiful games with notes.';
