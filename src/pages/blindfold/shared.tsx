import type { ReactNode } from 'react';
import type { Key } from 'chessground/types';
import { Lock } from '../../components/icons';
import ChessboardPanel from '../../components/ChessboardPanel';
import { LOCKED_CLASS, LockMark, UnlockNotice, useLocks } from '../../components/locks';
import { SEGMENT_FRAME_CLASS, START_BUTTON_CLASS, segmentClass } from '../../components/panelUi';
import { useAuth } from '../../auth';
import { tierFor, unlockHint } from '../../utils/access';
import { DRILL_KINDS, drillDescription, drillLabel, type DrillKind } from '../../utils/drills';
import type { BoardTheme, PieceSet } from '../../types';

const NOOP = () => undefined;
const NO_DESTS = new Map<Key, Key[]>();

/**
 * The `ref` of "Next puzzle" after an answer: the button has the focus, so Enter goes on. On a phone the focus does not move the
 * page (it would put the button in the middle and the board off the screen): there TrainerLayout does it, by `data-way-on`.
 */
export function focusNext(button: HTMLButtonElement | null) {
  button?.focus({ preventScroll: window.matchMedia('(max-width: 1023px)').matches });
}

/** A board that only shows a position (nobody moves on it). */
export function ViewBoard({
  fen,
  orientation,
  lastMove,
  arrow,
  syncToken,
  boardTheme,
  pieceSet,
  overlay,
}: {
  fen: string;
  orientation: 'white' | 'black';
  lastMove?: [Key, Key];
  arrow?: [Key, Key] | null;
  syncToken: number;
  boardTheme: BoardTheme;
  pieceSet: PieceSet;
  overlay?: ReactNode;
}) {
  return (
    <ChessboardPanel
      fen={fen}
      orientation={orientation}
      turnColor={orientation}
      dests={NO_DESTS}
      lastMove={lastMove}
      check={false}
      hintArrow={arrow ?? null}
      viewOnly
      syncToken={syncToken}
      boardTheme={boardTheme}
      pieceSet={pieceSet}
      onUserMove={NOOP}
      pendingPromotion={null}
      onSelectPromotion={NOOP}
      onCancelPromotion={NOOP}
      overlay={overlay}
    />
  );
}

/** The choice of drill (with the locks of the visitor's plan), shared by the timed drills and the rebuild drill. */
export function DrillPicker({ kind, onChange, describe = true }: { kind: DrillKind; onChange: (kind: DrillKind) => void; describe?: boolean }) {
  const { tier } = useAuth();
  const locks = useLocks(tier);
  return (
    <div className="space-y-1">
      <span className="text-sm font-semibold text-white">Drill</span>
      <div className={`grid grid-cols-2 ${SEGMENT_FRAME_CLASS}`}>
        {DRILL_KINDS.map((k) => {
          const needs = tierFor((a) => a.blindfold.drills, k);
          const locked = locks.isLocked(needs);
          return (
            <button
              key={k}
              type="button"
              data-testid={`drill-${k}`}
              aria-pressed={kind === k}
              aria-disabled={locked || undefined}
              title={locked ? unlockHint(tier, needs) : undefined}
              onClick={locks.choose(`The “${drillLabel(k)}” drill`, needs, () => onChange(k))}
              className={`${segmentClass(kind === k, true, true)} ${locked ? LOCKED_CLASS : ''} !whitespace-normal !text-[13px] leading-tight`}
            >
              {drillLabel(k)}
              {locked && <LockMark small />}
            </button>
          );
        })}
      </div>
      <UnlockNotice notice={locks.notice} />
      {describe && <p className="text-[13px] font-medium text-white/75 leading-snug">{drillDescription(kind)}</p>}
    </div>
  );
}

export interface BlindfoldModeProps {
  username?: string;
}

/**
 * What a guest sees in place of the Start button: Blindfold looks the same as for everybody, with every
 * choice locked, and a free account opens it.
 */
export function GuestStart({ path = '/blindfold/tactics' }: { path?: string }) {
  const next = encodeURIComponent(path);
  return (
    <div className="flex flex-col gap-1.5" data-testid="blindfold-guest">
      <a
        href={`/login?tab=signup&next=${next}`} rel="nofollow"
        data-testid="blindfold-create"
        className={`${START_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}
      >
        <Lock aria-hidden="true" className="h-4 w-4" /> Create a free account to play
      </a>
      <p className="text-center text-[13px] font-semibold text-white/75">
        Free, no card needed.{' '}
        <a
          href={`/login?next=${next}`} rel="nofollow"
          data-testid="blindfold-sign-in"
          className="text-white/85 hover:text-white underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]"
        >
          I already have an account
        </a>
      </p>
    </div>
  );
}

/**
 * Says which side the player has and which way the board is turned, so nobody has to read the coordinates. `plain`: only
 * the way the board stands, where nobody plays a side (rebuilding a position).
 */
export function OrientationNote({ color, plain = false }: { color: 'white' | 'black'; plain?: boolean }) {
  const white = color === 'white';
  return (
    <div
      className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0d0d0d] px-3.5 py-2.5"
      data-testid="orientation-note"
    >
      <span
        aria-hidden="true"
        className={`h-5 w-5 shrink-0 rounded-full border-2 ${white ? 'bg-white border-white' : 'bg-[#111] border-white/70'}`}
      />
      <p className="text-sm font-semibold text-white leading-snug">
        {!plain && (white ? 'You play White' : 'You play Black')}
        <span className="block text-xs font-medium text-white/70">
          {white ? 'White at the bottom (rank 1 at the bottom, a-file on the left)' : 'Black at the bottom: the board is turned (rank 8 at the bottom, h-file on the left)'}
        </span>
      </p>
    </div>
  );
}
