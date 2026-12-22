import type { ReactNode } from 'react';
import type { Key } from 'chessground/types';
import { ArrowRight, Bot, CalendarDays, Lock, MapIcon } from 'lucide-react';
import ChessboardPanel from '../../components/ChessboardPanel';
import { LOCKED_CLASS, LockMark, UnlockNotice, useLocks } from '../../components/locks';
import { SEGMENT_FRAME_CLASS, START_BUTTON_CLASS, segmentClass } from '../../components/panelUi';
import { useAuth } from '../../auth';
import { tierFor, unlockHint } from '../../utils/access';
import { DRILL_KINDS, drillDescription, drillLabel, type DrillKind } from '../../utils/drills';
import type { BoardTheme, PieceSet } from '../../types';

export type BlindfoldMode = 'mate' | 'drills';

/** Checkmate / Drills switch at the top of the panel. */
export function ModeTabs({
  mode,
  onChange,
}: {
  mode: BlindfoldMode;
  onChange: (mode: BlindfoldMode) => void;
}) {
  const items: Array<{ id: BlindfoldMode; label: string }> = [
    { id: 'mate', label: 'Checkmate' },
    { id: 'drills', label: 'Drills' },
  ];
  return (
    <div className="grid grid-cols-2 gap-1.5 bg-[#101b2f] p-1.5 rounded-xl border border-white/10" role="tablist">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={mode === item.id}
          onClick={() => onChange(item.id)}
          className={segmentClass(mode === item.id, true)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

const NOOP = () => undefined;
const NO_DESTS = new Map<Key, Key[]>();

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
  veil,
}: {
  fen: string;
  orientation: 'white' | 'black';
  lastMove?: [Key, Key];
  arrow?: [Key, Key] | null;
  syncToken: number;
  boardTheme: BoardTheme;
  pieceSet: PieceSet;
  overlay?: ReactNode;
  /** Faded pieces or discs instead of the pieces themselves. */
  veil?: 'faded' | 'discs';
}) {
  return (
    <div className={veil ? `veil-${veil}` : undefined}>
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
    </div>
  );
}

/** The choice of drill (with the locks of the visitor's plan), shared by the timed drills and the rebuild drill. */
export function DrillPicker({ kind, onChange }: { kind: DrillKind; onChange: (kind: DrillKind) => void }) {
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
      <p className="text-[13px] font-medium text-white/75 leading-snug">{drillDescription(kind)}</p>
    </div>
  );
}

export interface BlindfoldModeProps {
  username?: string;
  mode: BlindfoldMode;
  onModeChange: (mode: BlindfoldMode) => void;
}

/**
 * What a guest sees in place of the Start button: Blindfold looks the same as for everybody, with every
 * choice locked, and a free account opens it.
 */
export function GuestStart({ tried = false }: { tried?: boolean }) {
  const next = encodeURIComponent('/blindfold');
  return (
    <div className="flex flex-col gap-1.5" data-testid="blindfold-guest">
      {tried && (
        <p className="text-sm font-semibold text-white/80" data-testid="blindfold-trial-used">
          You played your free trial round. A free account keeps your results and opens more rounds.
        </p>
      )}
      <a
        href={`/login?tab=signup&next=${next}`}
        data-testid="blindfold-create"
        className={`${START_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}
      >
        <Lock aria-hidden="true" className="h-4 w-4" /> Create a free account to play
      </a>
      <p className="text-center text-[13px] font-semibold text-white/75">
        Free, no card needed.{' '}
        <a
          href={`/login?next=${next}`}
          data-testid="blindfold-sign-in"
          className="text-white/85 hover:text-white underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]"
        >
          I already have an account
        </a>
      </p>
    </div>
  );
}

/** Says which side the player has and which way the board is turned, so nobody has to read the coordinates. */
export function OrientationNote({ color }: { color: 'white' | 'black' }) {
  const white = color === 'white';
  return (
    <div
      className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#101b2f] px-3.5 py-2.5"
      data-testid="orientation-note"
    >
      <span
        aria-hidden="true"
        className={`h-5 w-5 shrink-0 rounded-full border-2 ${white ? 'bg-white border-white' : 'bg-[#111] border-white/70'}`}
      />
      <p className="text-sm font-semibold text-white leading-snug">
        You play {white ? 'White' : 'Black'}
        <span className="block text-xs font-medium text-white/70">
          {white ? 'White at the bottom (rank 1 at the bottom, a-file on the left)' : 'Black at the bottom: the board is turned (rank 8 at the bottom, h-file on the left)'}
        </span>
      </p>
    </div>
  );
}

export { default as GuestTrialEnd } from '../../components/GuestTrialEnd';

/** Links to the rest of blindfold training: the daily puzzle, a whole game vs the computer and the guide. */
export function BlindfoldMore() {
  const links = [
    { href: '/blindfold/daily', label: 'Daily blindfold puzzle', icon: CalendarDays },
    { href: '/blindfold/play', label: 'Play blindfold vs the computer', icon: Bot },
    { href: '/blindfold/guide', label: 'How to learn blindfold chess', icon: MapIcon },
  ];
  return (
    <nav aria-label="More blindfold training" className="mt-3 rounded-2xl bg-[#101b2f] border border-white/10 p-2" data-testid="blindfold-more">
      {links.map(({ href, label, icon: Icon }) => (
        <a
          key={href}
          href={href}
          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#16233b] no-underline focus-visible:outline-2 focus-visible:outline-[#39ff88]"
        >
          <Icon className="w-4 h-4 text-pink-300 shrink-0" aria-hidden="true" />
          <span className="flex-1">{label}</span>
          <ArrowRight className="w-4 h-4 text-white/50" aria-hidden="true" />
        </a>
      ))}
    </nav>
  );
}
