// Memory Cards: the pieces on cards, face down, every one twice. One pair more on every level, and only so many misses in each. It goes on with
// the first level that has not been cleared. The rules are in utils/memoryCards.ts.
import { useEffect, useMemo, useRef, useState } from 'react';
import PageFaq from '../components/PageFaq';
import PieceCards, { type CardState } from '../components/PieceCards';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, StatTile } from '../components/panelUi';
import { PhoneTask } from '../components/PhoneBar';
import { RunEnd, RunHead } from '../components/RunPanels';
import TrainerLayout from '../components/TrainerLayout';
import { useAppearance } from '../hooks/useAppearance';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useSyncVersion } from '../sync';
import { recordActivity } from '../utils/activity';
import { CARD_LEVELS, CARD_PIECES, cardsXp, dealCards, loadCardsBest, missesOf, nextLevel, pairsOf, saveCardsBest, type CardPiece } from '../utils/memoryCards';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';
import { playMoveSound } from '../utils/sound';
import { addXp, levelFor, loadXp } from '../utils/xp';

/** play: cards are turned. cleared / lost: shown for a moment, then the next level, or the end, by itself. */
type Phase = 'setup' | 'play' | 'cleared' | 'lost' | 'finished';

const PATH = '/memory-cards';
/** Two different cards stay open this long; turning a third one closes them at once. */
const MISS_MS = 1100;
const CLEARED_MS = 1000;
const LOST_MS = 2400;
/** Before the first level. */
const FIRST_LOOK: CardPiece[] = ['wN', 'bQ', 'wK', 'bQ', 'wR', 'bB', 'wN', 'bB'];
const FIRST_STATES: CardState[] = ['up', 'down', 'down', 'down', 'down', 'down', 'up', 'down'];

export default function MemoryCardsPage() {
  const [appearance, setAppearance] = useAppearance();
  const [username] = useState(() => readSavedUsername());
  const syncVersion = useSyncVersion();
  const wide = useMediaQuery('(min-width: 1024px)');

  const [phase, setPhase] = useState<Phase>('setup');
  const [level, setLevel] = useState(1);
  const [cards, setCards] = useState<CardPiece[]>(FIRST_LOOK);
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<Set<CardPiece>>(() => new Set());
  const [misses, setMisses] = useState(0);
  const [pairs, setPairs] = useState(0);
  const [result, setResult] = useState<{ best: number; isNewBest: boolean } | null>(null);
  const bestBefore = useRef(0);
  const runRef = useRef(0);
  const startedAt = useRef(0);

  useEffect(() => setPageTitle('Chess Memory Game: Match the Pieces | Chess Tactics Guide'), []);
  const best = useMemo(() => loadCardsBest(), [phase, syncVersion]);
  const goOn = nextLevel(best);

  // The pieces are pictures: loaded before the first card is turned.
  useEffect(() => {
    for (const piece of CARD_PIECES) new Image().src = `/pieces/${appearance.pieceSet}/${piece}.svg`;
  }, [appearance.pieceSet]);

  const deal = (at: number) => {
    setLevel(at);
    setCards(dealCards(at));
    setOpen([]);
    setFound(new Set());
    setMisses(0);
    setPhase('play');
  };
  const start = (at: number) => {
    runRef.current += 1;
    startedAt.current = Date.now();
    bestBefore.current = loadCardsBest();
    setPairs(0);
    setResult(null);
    deal(at);
  };
  const finish = () => {
    setResult({ best: loadCardsBest(), isNewBest: loadCardsBest() > bestBefore.current });
    recordActivity({ mode: 'cards', ms: Math.min(Date.now() - startedAt.current, 60 * 60_000), correct: 0, wrong: 0 });
    setPhase('finished');
  };
  const goOnRef = useRef(() => {});
  goOnRef.current = () => (phase === 'cleared' && level < CARD_LEVELS ? deal(level + 1) : finish());

  useEffect(() => {
    if (phase !== 'cleared' && phase !== 'lost') return;
    const id = window.setTimeout(() => goOnRef.current(), phase === 'cleared' ? CLEARED_MS : LOST_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  const isMiss = open.length === 2 && cards[open[0]] !== cards[open[1]];
  // Two different cards are closed again after a moment.
  useEffect(() => {
    if (phase !== 'play' || !isMiss) return;
    const id = window.setTimeout(() => setOpen([]), MISS_MS);
    return () => window.clearTimeout(id);
  }, [phase, isMiss, open]);

  const turn = (index: number) => {
    if (phase !== 'play' || found.has(cards[index])) return;
    // A third card closes the two that did not match; one of those two can be the next one, too.
    const first = open.length === 1 ? open[0] : null;
    if (first === index) return;
    if (first === null) {
      setOpen([index]);
      playMoveSound('move');
      return;
    }
    setOpen([first, index]);
    if (cards[first] !== cards[index]) {
      playMoveSound('error');
      const missed = misses + 1;
      setMisses(missed);
      if (missed >= missesOf(level)) setPhase('lost');
      return;
    }
    const now = new Set(found).add(cards[index]);
    setFound(now);
    setOpen([]);
    setPairs((n) => n + 1);
    if (now.size < pairsOf(level)) {
      playMoveSound('capture');
      return;
    }
    // Saved at once: a run that is left before its end keeps its best level.
    saveCardsBest(level);
    addXp(cardsXp(level));
    setPhase('cleared');
    playMoveSound('success');
  };

  const running = phase === 'play' || phase === 'cleared' || phase === 'lost';
  const states: CardState[] =
    phase === 'setup'
      ? FIRST_STATES
      : cards.map((piece, i) => (found.has(piece) ? 'found' : open.includes(i) ? (isMiss ? 'miss' : 'up') : phase === 'lost' || phase === 'finished' ? 'up' : 'down'));
  const leftMisses = missesOf(level) - misses;
  const status =
    phase === 'cleared'
      ? 'Level cleared!'
      : phase === 'lost'
        ? 'No misses left.'
        : isMiss
          ? 'Not a pair.'
          : open.length === 1
            ? 'Now find the same piece.'
            : 'Turn two cards over.';
  const count = `${found.size}/${pairsOf(level)}`;

  return (
    <TrainerLayout
      setupFirst={phase === 'setup'}
      playing={running}
      username={username}
      appearance={appearance}
      onAppearanceChange={setAppearance}
      footer={phase === 'setup' ? <PageFaq path={PATH} collapsible /> : undefined}
      phoneBar={running ? <PhoneTask text={status} right={count} steady /> : undefined}
      belowBoard={
        running && !wide ? (
          <div className="flex items-center justify-between gap-3 px-1 text-sm font-semibold text-white/75">
            <span>
              <span>Level</span>{' '}
              <span className="tabular-nums" dir="ltr">
                <strong className="text-lg font-bold text-white">{level}</strong> / {CARD_LEVELS}
              </span>
            </span>
            <span className="tabular-nums">{`Misses left: ${leftMisses}`}</span>
          </div>
        ) : undefined
      }
      board={<PieceCards cards={phase === 'setup' ? FIRST_LOOK : cards} states={states} pieceSet={appearance.pieceSet} onTurn={phase === 'play' ? turn : undefined} />}
      panel={
        phase === 'finished' && result ? (
          <RunEnd
            title={level >= CARD_LEVELS && found.size === pairsOf(level) ? 'All levels cleared!' : 'Run over'}
            score={pairs}
            scoreTestId="cards-score"
            label={pairs === 1 ? 'pair found' : 'pairs found'}
            isNewBest={result.isNewBest}
            xpKey={`cards-${runRef.current}`}
            path={PATH}
            onAgain={() => start(nextLevel(result.best) === 1 ? 1 : Math.min(level, nextLevel(result.best)))}
            againLabel={found.size === pairsOf(level) ? undefined : 'Try this level again'}
            back={{ label: 'Settings', onClick: () => setPhase('setup') }}
            share={
              result.best > 0
                ? {
                    text: `I am on level ${Math.min(result.best + 1, CARD_LEVELS)} of ${CARD_LEVELS} in Memory Cards. Can you beat it? https://www.chesstacticsguide.com${PATH}`,
                    card: {
                      kicker: 'Memory Cards',
                      title: result.isNewBest ? 'New best!' : 'Run over',
                      big: `${result.best}/${CARD_LEVELS}`,
                      bigLabel: 'levels cleared',
                      stats: [{ label: 'Level', value: String(levelFor(loadXp().total).level) }],
                      footer: 'Can you beat it?',
                    },
                  }
                : undefined
            }
          >
            <div className="grid grid-cols-2 gap-2.5">
              <StatTile label="Ended at level" value={String(level)} />
              <StatTile label="Levels cleared" value={`${result.best}/${CARD_LEVELS}`} tone="good" />
            </div>
          </RunEnd>
        ) : running ? (
          <div className={CARD_CLASS} data-testid="cards-run">
            <RunHead xpKey={`cards-${runRef.current}`} onEnd={() => setPhase('setup')} endLabel="End run" />
            <p className="flex items-baseline gap-2 text-sm font-semibold text-white/65">
              <span>Level</span>
              <span className="flex items-baseline gap-2 tabular-nums" dir="ltr">
                <strong className="text-5xl font-bold leading-none text-white" data-testid="cards-level">{level}</strong>
                <span>/ {CARD_LEVELS}</span>
              </span>
            </p>
            <p className={`min-h-[28px] text-lg font-bold leading-snug ${phase === 'lost' || isMiss ? 'text-[#ff9a9a]' : phase === 'cleared' ? 'text-[#39ff88]' : 'text-white'}`} role="status" data-testid="cards-status">
              {status}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <StatTile label="Pairs" value={count} tone="good" />
              <StatTile label="Misses left" value={String(leftMisses)} tone={leftMisses <= 2 ? 'bad' : undefined} />
            </div>
          </div>
        ) : (
          <div className={CARD_CLASS} data-testid="cards-setup">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Memory Cards</h2>
              <p className="mt-1.5 text-sm font-medium text-white/75 leading-relaxed">Turn two cards over and find the same piece in the same colour. One pair more on every level.</p>
              <p className="mt-1 text-sm font-medium text-white/75 leading-relaxed">Every level allows only a few misses.</p>
            </div>
            {best > 0 && <p className="text-sm font-semibold text-white/75 tabular-nums">{`Levels cleared: ${best}/${CARD_LEVELS}`}</p>}
            <button type="button" onClick={() => start(goOn)} className={PRIMARY_BUTTON_CLASS} data-testid="cards-start">
              {goOn > 1 ? `Go on with level ${goOn}` : 'Start'}
            </button>
            {goOn > 1 && (
              <button type="button" onClick={() => start(1)} className="self-center py-1 text-sm font-semibold text-white/75 underline underline-offset-4 hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]" data-testid="cards-first">
                From level 1
              </button>
            )}
          </div>
        )
      }
    />
  );
}
