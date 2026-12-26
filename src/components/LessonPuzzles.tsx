// "Try it yourself" at the end of a tactics lesson: three easy puzzles with the lesson's motif, played on the page.
import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import ChessboardPanel from './ChessboardPanel';
import { PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from './panelUi';
import { useAppearance } from '../hooks/useAppearance';
import { usePuzzleSolver, type FailedInfo } from '../hooks/usePuzzleSolver';
import type { Puzzle } from '../types';
import { motifLabel, type Motif } from '../utils/motifs';

const HOW_MANY = 3;
/** The size of the set asked for: the one that is open without an account, since the request carries none. */
export const SET_SIZE = 5;

type Result = 'solved' | 'missed' | null;

export default function LessonPuzzles({ motif }: { motif: Motif }) {
  const name = (motifLabel(motif) ?? 'tactic').toLowerCase();
  const [appearance] = useAppearance();
  const [puzzles, setPuzzles] = useState<Puzzle[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<Result>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [score, setScore] = useState<Result[]>([]);

  const onSolved = useCallback(() => {
    setResult('solved');
    setScore((s) => [...s, 'solved']);
  }, []);
  const onFailed = useCallback((_p: Puzzle, info: FailedInfo) => {
    setResult('missed');
    setAnswer(info.expectedSan);
    setScore((s) => [...s, 'missed']);
  }, []);
  const solver = usePuzzleSolver({ mode: 'review', onSolved, onFailed, recordMistakes: false });

  useEffect(() => {
    let active = true;
    fetch(`/api/puzzles/sample?count=${SET_SIZE}&difficulty=easy&mode=classic&motif=${motif}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { puzzles: Puzzle[] }) => {
        if (!active) return;
        const list = (data.puzzles ?? []).slice(0, HOW_MANY);
        if (list.length === 0) throw new Error('none');
        setPuzzles(list);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [motif]);

  const { loadPuzzle } = solver;
  useEffect(() => {
    if (puzzles && puzzles[index]) loadPuzzle(puzzles[index]);
  }, [puzzles, index, loadPuzzle]);

  if (failed) return null;

  const next = () => {
    setResult(null);
    setAnswer(null);
    setIndex((i) => i + 1);
  };
  const again = () => {
    setResult(null);
    setAnswer(null);
    setScore([]);
    setIndex(0);
  };
  const done = puzzles !== null && index >= puzzles.length - 1 && result !== null;
  const side = solver.playerColor === 'white' ? 'White' : 'Black';

  return (
    <section className="flex flex-col gap-4 border-t border-white/10 pt-6" aria-label="Try it yourself" data-testid="lesson-puzzles">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">Try it yourself</h2>
        <p className="mt-1 text-[15px] font-medium text-white/70">{`${HOW_MANY} easy puzzles with ${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}. Find the best move on the board.`}</p>
      </div>
      <div className="flex flex-col sm:flex-row gap-5 sm:items-start">
        <div className="w-full max-w-[380px] mx-auto sm:mx-0 shrink-0">
          <ChessboardPanel {...solver.boardProps} boardTheme={appearance.boardTheme} pieceSet={appearance.pieceSet} />
        </div>
        <div className="flex flex-col gap-3 min-w-0 flex-1">
          {!puzzles && <p className="text-sm font-medium text-white/60">Loading the puzzles…</p>}
          {puzzles && (
            <>
              <div className="flex items-center gap-2" role="group" aria-label="Progress">
                {puzzles.map((p, i) => (
                  <span
                    key={p.puzzleId}
                    className={`h-2.5 flex-1 rounded-full ${
                      score[i] === 'solved' ? 'bg-[#39ff88]' : score[i] === 'missed' ? 'bg-rose-400' : i === index ? 'bg-white/50' : 'bg-white/15'
                    }`}
                  />
                ))}
              </div>
              <p className="text-sm font-bold text-white">{`Puzzle ${Math.min(index + 1, puzzles.length)} of ${puzzles.length}`}</p>
              {result === null && <p className="text-sm font-medium text-white/75">{`${side} to play. Find the ${name}.`}</p>}
              {result === 'solved' && (
                <p className="flex items-center gap-2 text-base font-bold text-[#39ff88]" role="status">
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" /> Solved!
                </p>
              )}
              {result === 'missed' && (
                <p className="flex items-center gap-2 text-base font-bold text-rose-300" role="status">
                  <XCircle className="w-5 h-5" aria-hidden="true" /> {answer ? `Not quite. The move was ${answer}.` : 'Not quite.'}
                </p>
              )}
              {result !== null && !done && (
                <button type="button" onClick={next} className={`${PRIMARY_BUTTON_CLASS} sm:w-auto px-5 flex items-center justify-center gap-2`}>
                  Next puzzle <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              {done && (
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-semibold text-white">{`You solved ${score.filter((s) => s === 'solved').length} of ${puzzles.length}.`}</p>
                  <a href={`/woodpecker?motif=${motif}`} className={`${PRIMARY_BUTTON_CLASS} sm:w-auto px-5 flex items-center justify-center gap-2 no-underline`}>
                    More puzzles like this <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <button type="button" onClick={again} className={`${SECONDARY_BUTTON_CLASS} sm:w-auto px-5 flex items-center justify-center gap-2`}>
                    <RotateCcw className="w-4 h-4" aria-hidden="true" /> Again
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
