import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { UciEngine, type WorkerFactory } from '../engine/client';
import { positionAt, type Analysis } from '../utils/analysis';
import type { OpeningBook } from '../utils/openingBook';
import { bookMoves, positionKey, rateMove, type PositionLook, type RatedMove } from '../utils/moveRating';

/** Deep enough to tell a good move from a bad one, shallow enough for a whole game in about a minute. */
const DEPTH = 14;
/** A whole game is shared among this many engines at most, always leaving the page a processor of its own. */
const MOST_ENGINES = 4;

export function enginesFor(positions: number, processors: number | undefined): number {
  return Math.max(1, Math.min(MOST_ENGINES, (processors ?? 2) - 1, positions));
}

export interface MoveRatings {
  /** One for every move of the game, null until both positions of the move have been looked at. */
  moves: Array<RatedMove | null>;
  /** How many of the moves are done. */
  done: number;
  /** The engine did not start: nothing more will come. */
  failed: boolean;
}

const isOver = (fen: string): boolean => {
  try {
    const chess = new Chess(fen);
    return chess.isCheckmate() || chess.isStalemate() || chess.isInsufficientMaterial();
  } catch {
    return true;
  }
};

/**
 * Rates every move of the game while `enabled`, with engines of its own beside the one of the board (useEngine): first the move that is
 * shown, then the others from the start. Positions already looked at are kept, so a new move costs one more look, and so are the marks:
 * to work out all of them again after every position made the page stutter.
 */
export function useMoveRatings(enabled: boolean, analysis: Analysis, factory?: WorkerFactory): MoveRatings {
  const looks = useRef(new Map<string, PositionLook>());
  const [version, setVersion] = useState(0);
  const engines = useRef<UciEngine[]>([]);
  const marks = useRef(new Map<string, RatedMove>());
  const [failed, setFailed] = useState(false);
  const [book, setBook] = useState<OpeningBook | null>(null);

  const fens = useMemo(() => [analysis.startFen, ...analysis.moves.map((m) => m.fen)], [analysis.startFen, analysis.moves]);
  const wanted = useRef({ fens, index: analysis.index });
  wanted.current = { fens, index: analysis.index };

  useEffect(() => () => {
    for (const engine of engines.current) engine.dispose();
    engines.current = [];
  }, []);

  useEffect(() => {
    if (!enabled || book) return;
    let here = true;
    import('../utils/openingBook').then(({ openingBook }) => here && setBook(openingBook()), () => here && setBook({ has: () => false }));
    return () => {
      here = false;
    };
  }, [enabled, book]);

  useEffect(() => {
    if (!enabled) return;
    let here = true;
    /** The positions one of the engines is looking at now. */
    const taken = new Set<string>();
    const next = (): string | undefined => {
      const { fens: all, index } = wanted.current;
      return [all[index - 1], all[index], ...all].find((fen) => fen !== undefined && !looks.current.has(fen) && !taken.has(fen));
    };
    const keep = (fen: string, look: PositionLook) => {
      looks.current.set(fen, look);
      setVersion((v) => v + 1);
    };
    const work = (engine: UciEngine): void => {
      const fen = here && wanted.current.fens.length > 1 ? next() : undefined;
      if (fen === undefined) return;
      taken.add(fen);
      if (isOver(fen)) {
        keep(fen, { lines: [] });
        return work(engine);
      }
      engine.analyse(
        fen,
        DEPTH,
        ({ done, lines }) => {
          if (!done || !here) return;
          keep(fen, { lines });
          work(engine);
        },
        2,
      );
    };
    const missing = new Set(wanted.current.fens.filter((fen) => !looks.current.has(fen))).size;
    const wantedEngines = wanted.current.fens.length > 1 && missing > 0 ? enginesFor(missing, navigator.hardwareConcurrency) : 0;
    while (engines.current.length < wantedEngines) engines.current.push(new UciEngine(factory, 2));
    setFailed(false);
    engines.current.forEach((engine, i) => {
      // The others only help: the first one tells whether there is an engine at all.
      engine.start().then(() => work(engine), () => here && i === 0 && setFailed(true));
    });
    return () => {
      here = false;
      for (const engine of engines.current) engine.stop();
    };
  }, [enabled, fens, factory]);

  return useMemo(() => {
    const moves: Array<RatedMove | null> = [];
    if (!enabled || !book) return { moves: analysis.moves.map(() => null), done: 0, failed };
    const known = bookMoves(analysis.moves.map((move) => positionKey(move.fen)), book);
    analysis.moves.forEach((move, i) => {
      const before = positionAt(analysis, i);
      const inBook = i < known;
      const look = looks.current.get(before);
      const lookAfter = looks.current.get(move.fen);
      const last = i > 0 ? analysis.moves[i - 1] : undefined;
      if (!look || !lookAfter) {
        moves.push(null);
        return;
      }
      const lastDrop = moves[i - 1]?.drop ?? 0;
      const key = `${before} ${move.uci} ${inBook} ${last?.to} ${lastDrop}`;
      let mark = marks.current.get(key);
      if (!mark) {
        mark = rateMove({ before, look, uci: move.uci, after: move.fen, lookAfter, book: inBook, last: last && { to: last.to, drop: lastDrop } });
        marks.current.set(key, mark);
      }
      moves.push(mark);
    });
    return { moves, done: moves.filter(Boolean).length, failed };
    // `version`: a position more has been looked at. The move shown now changes nothing here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, book, analysis.startFen, analysis.moves, version, failed]);
}
