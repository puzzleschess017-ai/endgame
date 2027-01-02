// Chess Eval: ten positions from real games, and for each one the player says who stands better. After every answer the bar beside the
// board, the arrow and one line show what Stockfish says. The rules are in utils/chessEval.ts.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Key } from 'chessground/types';
import { ArrowRight, Check, X } from '../components/icons';
import { useAuth } from '../auth';
import ChessboardPanel from '../components/ChessboardPanel';
import EvalBar from '../components/EvalBar';
import GuestTrialEnd from '../components/GuestTrialEnd';
import NextPuzzleClock from '../components/NextPuzzleClock';
import PageFaq from '../components/PageFaq';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, StatTile } from '../components/panelUi';
import { PhoneTask, SideDisc } from '../components/PhoneBar';
import PremiumOffer from '../components/PremiumOffer';
import { RunEnd, RunHead } from '../components/RunPanels';
import TrainerLayout from '../components/TrainerLayout';
import { formatScore, pvToSan } from '../engine/uci';
import { useAppearance } from '../hooks/useAppearance';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useSyncVersion } from '../sync';
import { markTrainingStart, recordRunEnd, recordSolvedOther } from '../utils/activity';
import {
  canStartRound,
  classOf,
  EVAL_CLOSE_POINTS,
  EVAL_LABELS,
  EVAL_MAX,
  EVAL_POINTS,
  EVAL_ROUND,
  EVAL_XP,
  loadEvalBest,
  loadEvalSeen,
  loadEvalToday,
  pickRound,
  pointsFor,
  saveEvalAnswer,
  saveEvalBest,
  type EvalClass,
  type EvalPosition,
} from '../utils/chessEval';
import { puzzleDay } from '../utils/daily';
import { EVAL_POSITIONS } from '../utils/evalPositions';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';
import type { ShareCardSpec } from '../utils/shareCard';
import { playMoveSound } from '../utils/sound';
import { addXp, levelFor, loadXp } from '../utils/xp';

type Phase = 'setup' | 'running' | 'finished';

/** White on the left, Black on the right, what is equal between them. */
const ANSWERS: EvalClass[] = [2, -2, 1, -1, 0];
/** The board before the first round: a position to think about. */
const FIRST_LOOK = 'r1bq1rk1/pp2bppp/2n1pn2/3p4/2PP4/2N2N2/PP2BPPP/R1BQ1RK1 w - - 0 9';
const NO_MOVES = new Map<Key, Key[]>();
const PATH = '/chess-eval';

function evalCard(points: number, right: number, best: number, isNewBest: boolean): ShareCardSpec {
  return {
    kicker: 'Chess Eval',
    title: isNewBest ? 'New best!' : 'Round over',
    big: String(points),
    bigLabel: `points out of ${EVAL_MAX}`,
    stats: [
      { label: 'Right', value: `${right}/${EVAL_ROUND}` },
      { label: 'Best', value: String(best) },
      { label: 'Level', value: String(levelFor(loadXp().total).level) },
    ],
    footer: 'Can you beat it?',
  };
}

/** "24. Nd5 Qd8 25. Qg4": the best line with the numbers of the moves. */
function numbered(fen: string, line: string[]): string {
  const [, turn, , , , full] = fen.split(' ');
  let ply = (Number(full) - 1) * 2 + (turn === 'b' ? 1 : 0);
  return pvToSan(fen, line, 5)
    .map((san, i) => {
      const number = Math.floor(ply / 2) + 1;
      const text = ply % 2 === 0 ? `${number}. ${san}` : i === 0 ? `${number}... ${san}` : san;
      ply += 1;
      return text;
    })
    .join(' ');
}

export default function ChessEvalPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const { tier } = useAuth();
  const syncVersion = useSyncVersion();
  const wide = useMediaQuery('(min-width: 1024px)');

  const [phase, setPhase] = useState<Phase>('setup');
  const [round, setRound] = useState<EvalPosition[]>([]);
  const [answers, setAnswers] = useState<EvalClass[]>([]);
  /** The position on the board: it stays there after its answer, until "Next". */
  const [at, setAt] = useState(0);
  const [runId, setRunId] = useState(0);
  const [result, setResult] = useState<{ best: number; isNewBest: boolean } | null>(null);
  const areaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPageTitle('Guess the Eval: Chess Evaluation Trainer | Chess Tactics Guide');
  }, []);

  const position = phase === 'setup' ? null : (round[at] ?? null);
  const right = position ? classOf(position) : null;
  const answer = answers[at];
  const answered = answer !== undefined;
  const points = answers.reduce<number>((sum, given, i) => sum + pointsFor(given, classOf(round[i])), 0);
  const rightCount = answers.filter((given, i) => given === classOf(round[i])).length;
  const closeCount = answers.filter((given, i) => pointsFor(given, classOf(round[i])) === EVAL_CLOSE_POINTS).length;
  // Looked at again after every round and after the results of the account came in.
  const open = useMemo(() => canStartRound(tier, loadEvalSeen(), loadEvalToday(), puzzleDay()), [tier, phase, syncVersion]);
  const best = useMemo(() => loadEvalBest(), [phase, syncVersion]);

  const start = useCallback(() => {
    setRound(pickRound(EVAL_POSITIONS, new Set(Object.keys(loadEvalSeen()))));
    setAnswers([]);
    setAt(0);
    setResult(null);
    setRunId((id) => id + 1);
    markTrainingStart();
    setPhase('running');
  }, []);

  const give = (given: EvalClass) => {
    if (!position || right === null || answered) return;
    setAnswers([...answers, given]);
    saveEvalAnswer(position.id, given === right, tier, puzzleDay());
    if (given === right) {
      addXp(EVAL_XP);
      recordSolvedOther();
    }
    playMoveSound(given === right ? 'success' : 'error');
  };

  const next = () => {
    if (at + 1 < round.length) {
      setAt(at + 1);
      return;
    }
    recordRunEnd('eval', 0);
    setResult(saveEvalBest(points));
    setPhase('finished');
    playMoveSound('success');
  };

  // The button that was pressed is gone after an answer: the keyboard goes on with "Next", and then with the answers of the next position.
  useEffect(() => {
    if (phase === 'running' && (answered || at > 0)) areaRef.current?.querySelector<HTMLElement>(answered ? '[data-next]' : 'button')?.focus({ preventScroll: true });
  }, [answered, at, phase]);

  const side = position?.fen.split(' ')[1] === 'b' ? 'black' : 'white';
  const toMove = side === 'white' ? 'White to move' : 'Black to move';
  const line = position ? { cp: position.cp, mate: position.mate } : null;
  const shown = answered || phase === 'finished';
  const last = at + 1 >= round.length;

  const buttons = (
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Who is better?" data-testid="eval-answers">
      {ANSWERS.map((value) => {
        const good = answered && value === right;
        const bad = answered && value === answer && value !== right;
        return (
          <button
            key={value}
            type="button"
            disabled={answered}
            onClick={() => give(value)}
            data-testid={`eval-${value}`}
            className={`${value === 0 ? 'col-span-2' : ''} min-h-[46px] rounded-xl border px-2.5 py-1.5 text-[15px] font-bold leading-tight text-white flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
              good
                ? 'border-[#39ff88] bg-[#39ff88]/15'
                : bad
                  ? 'border-[#ff7a7a] bg-[#ff7a7a]/15'
                  : answered
                    ? 'border-white/10 bg-[#0d0d0d] opacity-50'
                    : 'border-white/20 bg-[#0d0d0d] hover:border-white cursor-pointer'
            }`}
          >
            {good ? <Check className="w-4 h-4 shrink-0 text-[#39ff88]" aria-hidden="true" /> : bad ? <X className="w-4 h-4 shrink-0 text-[#ff7a7a]" aria-hidden="true" /> : value !== 0 && <SideDisc side={value > 0 ? 'white' : 'black'} />}
            <span>{EVAL_LABELS[`${value}`]}</span>
          </button>
        );
      })}
    </div>
  );

  const verdict = position && right !== null && answered && (
    <div className="flex flex-col gap-2.5" data-testid="eval-verdict">
      <div role="status" className="flex flex-col gap-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-[17px] font-bold leading-snug text-white">
          <span className={answer === right ? 'text-[#39ff88]' : pointsFor(answer, right) > 0 ? 'text-amber-300' : 'text-[#ff7a7a]'}>
            {answer === right ? 'Right!' : pointsFor(answer, right) > 0 ? 'Almost!' : 'Wrong.'}
          </span>
          <span>{EVAL_LABELS[`${right}`]}</span>
          <span className="tabular-nums text-white/70" translate="no" dir="ltr" data-testid="eval-score">{formatScore({ cp: position.cp, mate: position.mate })}</span>
        </p>
        <p className="text-sm font-medium leading-snug text-white/75">
          <span>Best line:</span>{' '}
          <span className="font-semibold text-white" translate="no" dir="ltr" data-testid="eval-line">{numbered(position.fen, position.line)}</span>
        </p>
      </div>
      <button type="button" onClick={next} data-next data-testid="eval-next" className={`${PRIMARY_BUTTON_CLASS} !py-3 flex items-center justify-center gap-2`}>
        {last ? 'See your result' : 'Next position'}
        <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
      </button>
    </div>
  );

  const lockedText = 'You have played your free round for today.';
  const closed =
    tier === 'guest' ? (
      <GuestTrialEnd path={PATH} text="You have played your round. With a free account you get a new one every day." />
    ) : (
      <>
        <p className="text-sm font-semibold text-white/80">
          <span>{lockedText}</span> <span>The next one is in</span> <NextPuzzleClock className="font-bold text-white" testId="eval-clock" />
        </p>
        <PremiumOffer from="eval" text="Premium opens as many rounds as you like." />
      </>
    );

  return (
    <TrainerLayout
      setupFirst={phase === 'setup'}
      playing={phase === 'running'}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      footer={phase === 'setup' ? <PageFaq path={PATH} collapsible /> : undefined}
      phoneBar={phase === 'running' ? <PhoneTask side={side} text={toMove} right={<span>{`${at + 1}/${round.length}`}</span>} /> : undefined}
      belowBoard={
        phase === 'running' && !wide ? (
          <div ref={areaRef} className="min-h-[154px]">
            {verdict || buttons}
          </div>
        ) : undefined
      }
      board={
        <div className="flex items-stretch gap-1.5 sm:gap-2">
          {phase !== 'setup' &&
            (shown ? (
              <EvalBar line={line} orientation="white" />
            ) : (
              <div className="w-5 sm:w-6 shrink-0 self-stretch rounded-md border border-white/10 bg-[#2e2e2e] flex items-center justify-center text-sm font-bold text-white/70" aria-hidden="true" data-testid="eval-hidden">
                ?
              </div>
            ))}
          <div className="flex-1 min-w-0">
            <ChessboardPanel
              fen={position?.fen ?? FIRST_LOOK}
              orientation="white"
              turnColor={side}
              dests={NO_MOVES}
              check={false}
              hintArrow={shown && position ? [position.line[0].slice(0, 2) as Key, position.line[0].slice(2, 4) as Key] : null}
              viewOnly
              syncToken={runId * 100 + at}
              boardTheme={appearance.boardTheme}
              pieceSet={appearance.pieceSet}
              onUserMove={() => undefined}
              pendingPromotion={null}
              onSelectPromotion={() => undefined}
              onCancelPromotion={() => undefined}
            />
          </div>
        </div>
      }
      panel={
        phase === 'finished' && result ? (
          <RunEnd
            title="Round over"
            score={points}
            scoreTestId="eval-points"
            label={`points out of ${EVAL_MAX}`}
            isNewBest={result.isNewBest}
            toBeat={{ mine: points, best: result.best }}
            xpKey={`eval-${runId}`}
            path={PATH}
            guestText="You have played your round. With a free account you get a new one every day."
            guestCta="Create a free account"
            onAgain={open && tier !== 'guest' ? start : undefined}
            offer={tier === 'free' && !open ? closed : undefined}
            share={points > 0 ? { text: `I got ${points} of ${EVAL_MAX} points in Chess Eval. Can you beat it? https://www.chesstacticsguide.com${PATH}`, card: evalCard(points, rightCount, result.best, result.isNewBest) } : undefined}
          >
            <div className="grid grid-cols-3 gap-2.5">
              <StatTile label="Right" value={`${rightCount}/${EVAL_ROUND}`} tone="good" />
              <StatTile label="Almost" value={String(closeCount)} />
              <StatTile label="Best" value={String(result.best)} />
            </div>
          </RunEnd>
        ) : phase === 'running' ? (
          <div className={CARD_CLASS} data-testid="eval-run">
            <RunHead xpKey={`eval-${runId}`} onEnd={() => setPhase('setup')} endLabel="End round" />
            {/* In one line, so that "Next position" is on the screen of a low laptop too. */}
            <p className="flex items-baseline justify-between gap-3 text-sm font-semibold text-white/65">
              <span>
                <span>Position</span> <strong className="text-lg font-bold text-white tabular-nums" translate="no" dir="ltr">{`${at + 1}/${round.length}`}</strong>
              </span>
              <span>
                <span>Points</span> <strong className="text-lg font-bold text-[#39ff88] tabular-nums" data-testid="eval-sum">{points}</strong>
              </span>
            </p>
            {wide && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <h2 className="text-xl font-bold tracking-tight text-white">Who is better?</h2>
                  <p className="flex items-center gap-2 text-sm font-semibold text-white/75">
                    <SideDisc side={side} /> <span>{toMove}</span>
                  </p>
                </div>
                <div ref={areaRef} className="flex flex-col gap-4">
                  {buttons}
                  <div className="min-h-[132px]">{verdict}</div>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className={CARD_CLASS} data-testid="eval-setup">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Chess Eval</h2>
              <p className="mt-1.5 text-sm font-medium text-white/75 leading-relaxed">
                Look at a position from a real game and say who is better. After every answer you see what Stockfish says and the best line.
              </p>
            </div>
            <ul className="flex flex-col gap-1.5 text-sm font-medium text-white/80">
              <li>{`${EVAL_ROUND} positions, no clock.`}</li>
              <li>{`${EVAL_POINTS} points for the right answer, ${EVAL_CLOSE_POINTS} when you are one step away.`}</li>
              <li>A bit better is about one to two pawns, winning is more than three.</li>
            </ul>
            <p className="text-sm font-semibold text-white/75 tabular-nums">{best > 0 ? `Your best: ${best}` : 'No record yet.'}</p>
            {open ? (
              <button type="button" onClick={start} className={PRIMARY_BUTTON_CLASS} data-testid="eval-start">
                Start
              </button>
            ) : (
              closed
            )}
          </div>
        )
      }
    />
  );
}
