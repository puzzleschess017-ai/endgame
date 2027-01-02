// Spot the Blunder: ten positions from real games with two moves drawn on the board. One of them loses, and the player says which.
// After every answer the board plays the blunder and how it is punished. The rules are in utils/spotBlunder.ts.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Key } from 'chessground/types';
import { Chess } from 'chess.js';
import { ArrowRight, Check, RotateCcw, X } from '../components/icons';
import { useAuth } from '../auth';
import ChessboardPanel, { type BoardArrow } from '../components/ChessboardPanel';
import GuestTrialEnd from '../components/GuestTrialEnd';
import NextPuzzleClock from '../components/NextPuzzleClock';
import PageFaq from '../components/PageFaq';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, StatTile } from '../components/panelUi';
import { PhoneTask, SideDisc } from '../components/PhoneBar';
import PremiumOffer from '../components/PremiumOffer';
import { RunEnd, RunHead } from '../components/RunPanels';
import TrainerLayout from '../components/TrainerLayout';
import { numberMoves, pvToSan } from '../engine/uci';
import { useAppearance } from '../hooks/useAppearance';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useSyncVersion } from '../sync';
import { markTrainingStart, recordRunEnd, recordSolvedOther } from '../utils/activity';
import { BLUNDER_POSITIONS } from '../utils/blunderPositions';
import { puzzleDay } from '../utils/daily';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';
import type { ShareCardSpec } from '../utils/shareCard';
import { playMoveSound } from '../utils/sound';
import {
  BLUNDER_ROUND,
  BLUNDER_XP,
  canStartRound,
  loadBlunderBest,
  loadBlunderSeen,
  loadBlunderToday,
  pickRound,
  saveBlunderAnswer,
  saveBlunderBest,
  type BlunderQuestion,
} from '../utils/spotBlunder';
import { addXp, levelFor, loadXp } from '../utils/xp';

type Phase = 'setup' | 'running' | 'finished';

const NO_MOVES = new Map<Key, Key[]>();
const PATH = '/spot-the-blunder';
/** The colours of the two arrows, as chessground draws them; the buttons have the same. */
const BRUSHES = ['blue', 'yellow'] as const;
const DOTS = ['#003088', '#e68f00'];
/** The two moves stay on the board for a moment before the blunder is played, then the moves follow one by one. */
const LOOK_MS = 1200;
const MOVE_MS = 950;

const squares = (uci: string): [Key, Key] => [uci.slice(0, 2) as Key, uci.slice(2, 4) as Key];

interface Frame {
  fen: string;
  move?: [Key, Key];
  check: 'white' | 'black' | false;
}

/** The position before the blunder, after it, and after every move of the punishment; and the two moves in notation. */
function framesOf(question: BlunderQuestion): Frame[] {
  const chess = new Chess(question.fen);
  const frames: Frame[] = [{ fen: question.fen, check: false }];
  for (const uci of [question.bad, ...question.line]) {
    chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    frames.push({ fen: chess.fen(), move: squares(uci), check: chess.inCheck() ? (chess.turn() === 'w' ? 'white' : 'black') : false });
  }
  return frames;
}

function sanOf(fen: string, uci: string): string {
  return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
}

function blunderCard(right: number, best: number, isNewBest: boolean): ShareCardSpec {
  return {
    kicker: 'Spot the Blunder',
    title: isNewBest ? 'New best!' : 'Round over',
    big: String(right),
    bigLabel: `right out of ${BLUNDER_ROUND}`,
    stats: [
      { label: 'Best', value: String(best) },
      { label: 'Level', value: String(levelFor(loadXp().total).level) },
    ],
    footer: 'Can you beat it?',
  };
}

export default function SpotBlunderPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const { tier } = useAuth();
  const syncVersion = useSyncVersion();
  const wide = useMediaQuery('(min-width: 1024px)');

  const [phase, setPhase] = useState<Phase>('setup');
  // A round is ready from the start: its first position is on the board before "Start", without the arrows.
  const [round, setRound] = useState<BlunderQuestion[]>(() => pickRound(BLUNDER_POSITIONS, new Set(Object.keys(loadBlunderSeen()))));
  const [answers, setAnswers] = useState<string[]>([]);
  /** The position on the board: it stays there after its answer, until "Next". */
  const [at, setAt] = useState(0);
  /** How far the punishment has been played on the board. */
  const [step, setStep] = useState(0);
  const [runId, setRunId] = useState(0);
  const [result, setResult] = useState<{ best: number; isNewBest: boolean } | null>(null);
  const areaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPageTitle('Spot the Blunder: Which Chess Move Loses? | Chess Tactics Guide');
  }, []);

  const question = round[at];
  const answer = answers[at];
  const answered = answer !== undefined;
  const isRight = answer === question.bad;
  const rightCount = answers.filter((given, i) => given === round[i].bad).length;
  const frames = useMemo(() => framesOf(question), [question]);
  const names = useMemo(() => question.moves.map((uci) => sanOf(question.fen, uci)), [question]);
  const frame = frames[Math.min(step, frames.length - 1)];
  // Looked at again after every round and after the results of the account came in.
  const open = useMemo(() => canStartRound(tier, loadBlunderSeen(), loadBlunderToday(), puzzleDay()), [tier, phase, syncVersion]);
  const best = useMemo(() => loadBlunderBest(), [phase, syncVersion]);

  const start = useCallback(() => {
    if (runId > 0) setRound(pickRound(BLUNDER_POSITIONS, new Set(Object.keys(loadBlunderSeen()))));
    setAnswers([]);
    setAt(0);
    setStep(0);
    setResult(null);
    setRunId((id) => id + 1);
    markTrainingStart();
    setPhase('running');
  }, [runId]);

  const give = (given: string) => {
    if (phase !== 'running' || answered) return;
    const good = given === question.bad;
    setAnswers([...answers, given]);
    saveBlunderAnswer(question.id, good, tier, puzzleDay());
    if (good) {
      addXp(BLUNDER_XP);
      recordSolvedOther();
    }
    playMoveSound(good ? 'success' : 'error');
  };

  // After the answer the board shows why: the blunder, and then its punishment.
  useEffect(() => {
    if (phase !== 'running' || !answered || step >= frames.length - 1) return;
    const id = window.setTimeout(() => {
      playMoveSound('move');
      setStep(step + 1);
    }, step === 0 ? LOOK_MS : MOVE_MS);
    return () => window.clearTimeout(id);
  }, [phase, answered, step, frames]);

  const next = () => {
    if (at + 1 < round.length) {
      setAt(at + 1);
      setStep(0);
      return;
    }
    recordRunEnd('blunder', 0);
    setResult(saveBlunderBest(rightCount));
    setPhase('finished');
    playMoveSound('success');
  };

  // The button that was pressed is gone after an answer: the keyboard goes on with "Next", and then with the moves of the next position.
  useEffect(() => {
    if (phase === 'running' && (answered || at > 0)) areaRef.current?.querySelector<HTMLElement>(answered ? '[data-next]' : 'button')?.focus({ preventScroll: true });
  }, [answered, at, phase]);

  const side = question.fen.split(' ')[1] === 'b' ? 'black' : 'white';
  const toMove = side === 'white' ? 'White to move' : 'Black to move';
  const last = at + 1 >= round.length;
  const badName = names[question.moves.indexOf(question.bad)];

  const arrows = useMemo<BoardArrow[]>(() => {
    if (phase === 'setup' || step > 0) return [];
    return question.moves.map((uci, i) => {
      const [from, to] = squares(uci);
      return { from, to, brush: answered ? (uci === question.bad ? 'red' : 'green') : BRUSHES[i] };
    });
  }, [phase, step, question, answered]);

  const buttons = (
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Which move is the blunder?" data-testid="blunder-answers">
      {question.moves.map((uci, i) => {
        const bad = answered && uci === question.bad;
        const missed = answered && uci === answer && !isRight;
        return (
          <button
            key={uci}
            type="button"
            disabled={answered}
            onClick={() => give(uci)}
            data-testid={`blunder-${i}`}
            data-move={uci}
            className={`min-h-[58px] rounded-xl border px-3 py-2 text-xl font-bold leading-tight text-white flex items-center justify-center gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
              bad && isRight
                ? 'border-[#39ff88] bg-[#39ff88]/15'
                : missed
                  ? 'border-[#ff7a7a] bg-[#ff7a7a]/15'
                  : answered
                    ? 'border-white/10 bg-[#0d0d0d] opacity-50'
                    : 'border-white/20 bg-[#0d0d0d] hover:border-white cursor-pointer'
            }`}
          >
            {bad && isRight ? (
              <Check className="w-5 h-5 shrink-0 text-[#39ff88]" aria-hidden="true" />
            ) : missed ? (
              <X className="w-5 h-5 shrink-0 text-[#ff7a7a]" aria-hidden="true" />
            ) : (
              <span className="w-4 h-4 shrink-0 rounded-full border-2 border-white/60" style={{ backgroundColor: DOTS[i] }} aria-hidden="true" />
            )}
            <span translate="no" dir="ltr">{names[i]}</span>
          </button>
        );
      })}
    </div>
  );

  const verdict = answered && (
    <div className="flex flex-col gap-2.5" data-testid="blunder-verdict">
      <div role="status" className="flex flex-col gap-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-[17px] font-bold leading-snug text-white">
          <span className={isRight ? 'text-[#39ff88]' : 'text-[#ff7a7a]'}>{isRight ? 'Right!' : 'Wrong.'}</span>
          <span>
            <span>The blunder is</span> <span translate="no" dir="ltr" data-testid="blunder-name">{badName}</span>
          </span>
        </p>
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-medium leading-snug text-white/75">
            <span>It is punished by:</span>{' '}
            <span className="font-semibold text-white" translate="no" dir="ltr" data-testid="blunder-line">{numberMoves(frames[1].fen, pvToSan(frames[1].fen, question.line))}</span>
          </p>
          <button
            type="button"
            onClick={() => setStep(0)}
            disabled={step < frames.length - 1}
            aria-label="Show it again"
            title="Show it again"
            data-testid="blunder-replay"
            className="shrink-0 w-9 h-9 rounded-lg border border-white/20 text-white flex items-center justify-center cursor-pointer hover:border-white disabled:opacity-30 disabled:cursor-default focus-visible:outline-2 focus-visible:outline-[#39ff88]"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      <button type="button" onClick={next} data-next data-testid="blunder-next" className={`${PRIMARY_BUTTON_CLASS} !py-3 flex items-center justify-center gap-2`}>
        {last ? 'See your result' : 'Next position'}
        <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
      </button>
    </div>
  );

  const guestText = 'You have played your round. With a free account you get a new one every day.';
  const closed =
    tier === 'guest' ? (
      <GuestTrialEnd path={PATH} text={guestText} />
    ) : (
      <>
        <p className="text-sm font-semibold text-white/80">
          <span>You have played your free round for today.</span> <span>The next one is in</span> <NextPuzzleClock className="font-bold text-white" testId="blunder-clock" />
        </p>
        <PremiumOffer from="blunder" text="Premium opens as many rounds as you like." />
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
      phoneBar={phase === 'running' ? <PhoneTask side={side} text="Which move is the blunder?" right={<span>{`${at + 1}/${round.length}`}</span>} /> : undefined}
      belowBoard={
        phase === 'running' && !wide ? (
          <div ref={areaRef} className="min-h-[132px]">
            {verdict || buttons}
          </div>
        ) : undefined
      }
      board={
        <ChessboardPanel
          fen={frame.fen}
          orientation={side}
          turnColor={frame.fen.split(' ')[1] === 'b' ? 'black' : 'white'}
          dests={NO_MOVES}
          lastMove={frame.move}
          check={frame.check}
          hintArrow={null}
          arrows={arrows}
          viewOnly
          syncToken={runId * 1000 + at * 20 + step}
          boardTheme={appearance.boardTheme}
          pieceSet={appearance.pieceSet}
          onUserMove={() => undefined}
          pendingPromotion={null}
          onSelectPromotion={() => undefined}
          onCancelPromotion={() => undefined}
        />
      }
      panel={
        phase === 'finished' && result ? (
          <RunEnd
            title="Round over"
            score={rightCount}
            scoreTestId="blunder-score"
            label={`right out of ${BLUNDER_ROUND}`}
            isNewBest={result.isNewBest}
            toBeat={{ mine: rightCount, best: result.best }}
            xpKey={`blunder-${runId}`}
            path={PATH}
            guestText={guestText}
            guestCta="Create a free account"
            onAgain={open && tier !== 'guest' ? start : undefined}
            offer={tier === 'free' && !open ? closed : undefined}
            share={rightCount > 0 ? { text: `I found ${rightCount} of ${BLUNDER_ROUND} blunders in Spot the Blunder. Can you beat it? https://www.chesstacticsguide.com${PATH}`, card: blunderCard(rightCount, result.best, result.isNewBest) } : undefined}
          >
            <div className="grid grid-cols-2 gap-2.5">
              <StatTile label="Right" value={`${rightCount}/${BLUNDER_ROUND}`} tone="good" />
              <StatTile label="Best" value={String(result.best)} />
            </div>
          </RunEnd>
        ) : phase === 'running' ? (
          <div className={CARD_CLASS} data-testid="blunder-run">
            <RunHead xpKey={`blunder-${runId}`} onEnd={() => {
                setPhase('setup');
                setStep(0);
              }} endLabel="End round" />
            <p className="flex items-baseline justify-between gap-3 text-sm font-semibold text-white/65">
              <span>
                <span>Position</span> <strong className="text-lg font-bold text-white tabular-nums" translate="no" dir="ltr">{`${at + 1}/${round.length}`}</strong>
              </span>
              <span>
                <span>Right</span> <strong className="text-lg font-bold text-[#39ff88] tabular-nums" data-testid="blunder-sum">{rightCount}</strong>
              </span>
            </p>
            {wide && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <h2 className="text-xl font-bold tracking-tight text-white">Which move is the blunder?</h2>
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
          <div className={CARD_CLASS} data-testid="blunder-setup">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Spot the Blunder</h2>
              <p className="mt-1.5 text-sm font-medium text-white/75 leading-relaxed">
                Two moves are drawn on the board. One is fine, the other loses. Find the one you must not play.
              </p>
            </div>
            <ul className="flex flex-col gap-1.5 text-sm font-medium text-white/80">
              <li>{`${BLUNDER_ROUND} positions, no clock.`}</li>
              <li>Every blunder was played in a real game.</li>
              <li>After every answer the board shows how it is punished.</li>
            </ul>
            <p className="text-sm font-semibold text-white/75 tabular-nums">{best > 0 ? `Your best: ${best}` : 'No record yet.'}</p>
            {open ? (
              <button type="button" onClick={start} className={PRIMARY_BUTTON_CLASS} data-testid="blunder-start">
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
