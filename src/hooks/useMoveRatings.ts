import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { UciEngine, type WorkerFactory } from '../engine/client';
import { positionAt, type Analysis } from '../utils/analysis';
import { positionKey, rateMove, type PositionLook, type RatedMove } from '../utils/moveRating';

/** Deep enough to tell a good move from a bad one, shallow enough for a whole game in about a minute. */
const DEPTH = 14;

export interface MoveRatings {
  /** One for every move of the game, null until both positions of the move have been looked at. */
  moves: Array<RatedMove | null>;
  /** How many of the moves are done. */
  done: number;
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
 * Rates every move of the game while `enabled`, with an engine of its own beside the one of the board (useEngine): first the move that is
 * shown, then the others from the start. Positions already looked at are kept, so a new move costs one more look.
 */
export function useMoveRatings(enabled: boolean, analysis: Analysis, factory?: WorkerFactory): MoveRatings {
  const looks = useRef(new Map<string, PositionLook>());
  const [version, setVersion] = useState(0);
  const engine = useRef<UciEngine | null>(null);
  const [book, setBook] = useState<ReadonlySet<string> | null>(null);

  const fens = useMemo(() => [analysis.startFen, ...analysis.moves.map((m) => m.fen)], [analysis.startFen, analysis.moves]);
  const wanted = useRef({ fens, index: analysis.index });
  wanted.current = { fens, index: analysis.index };

  useEffect(() => () => {
    engine.current?.dispose();
    engine.current = null;
  }, []);

  useEffect(() => {
    if (!enabled || book) return;
    let here = true;
    import('../utils/openingBook').then(({ bookPositions }) => here && setBook(bookPositions()), () => here && setBook(new Set()));
    return () => {
      here = false;
    };
  }, [enabled, book]);

  useEffect(() => {
    if (!enabled) return;
    let here = true;
    const next = (): string | undefined => {
      const { fens: all, index } = wanted.current;
      return [all[index - 1], all[index], ...all].find((fen) => fen !== undefined && !looks.current.has(fen));
    };
    const keep = (fen: string, look: PositionLook) => {
      looks.current.set(fen, look);
      setVersion((v) => v + 1);
    };
    const work = (): void => {
      const fen = here && wanted.current.fens.length > 1 ? next() : undefined;
      if (fen === undefined) return;
      if (isOver(fen)) {
        keep(fen, { lines: [] });
        return work();
      }
      engine.current!.analyse(
        fen,
        DEPTH,
        ({ done, lines }) => {
          if (!done || !here) return;
          keep(fen, { lines });
          work();
        },
        2,
      );
    };
    engine.current ??= new UciEngine(factory, 2);
    // A failure to start is told by the engine of the board.
    engine.current.start().then(work, () => {});
    return () => {
      here = false;
      engine.current?.stop();
    };
  }, [enabled, fens, factory]);

  return useMemo(() => {
    const moves: Array<RatedMove | null> = [];
    if (!enabled || !book) return { moves: analysis.moves.map(() => null), done: 0 };
    let inBook = true;
    analysis.moves.forEach((move, i) => {
      const before = positionAt(analysis, i);
      inBook = inBook && book.has(positionKey(move.fen));
      const look = looks.current.get(before);
      const lookAfter = looks.current.get(move.fen);
      const last = i > 0 ? analysis.moves[i - 1] : undefined;
      moves.push(look && lookAfter ? rateMove({ before, look, uci: move.uci, after: move.fen, lookAfter, book: inBook, last: last && { to: last.to, drop: moves[i - 1]?.drop ?? 0 } }) : null);
    });
    return { moves, done: moves.filter(Boolean).length };
    // `version`: a position more has been looked at. The move shown now changes nothing here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, book, analysis.startFen, analysis.moves, version]);
}
