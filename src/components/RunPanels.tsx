import type { ReactNode } from 'react';
import { useAuth } from '../auth';
import type { ShareCardSpec } from '../utils/shareCard';
import type { Challenge } from '../utils/challenge';
import { nearBest } from '../utils/nearBest';
import { ChallengeButton } from './Challenge';
import GuestTrialEnd from './GuestTrialEnd';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from './panelUi';
import SessionXp, { SessionRating } from './SessionXp';
import ShareButton from './ShareButton';

// The panel beside the board during a run and at its end, the same in every mode (Streak, Sprint, Coordinates,
// Blindfold, the drills). Kept low on purpose: at the end of a run "Play again" has to be on the screen without scrolling,
// also on a laptop with a window of 680 px, and also for a guest, who sees the invitation to keep the result. On a phone the
// panel is under the board: there the page goes down to it by itself (`data-way-on`, TrainerLayout).

/** What a guest reads at the end of a run. */
const GUEST_TEXT =
  'Your XP and your best results are only saved in this browser. Create a free account to keep them on every device.';

/** The first line of the panel while playing: the XP of this run, and the way out of it. */
export function RunHead({ xpKey, rated, onEnd, endLabel }: { xpKey: string; /** The puzzles of this run change the puzzle rating. */ rated?: boolean; onEnd: () => void; endLabel: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <SessionXp sessionKey={xpKey} />
        {rated && <SessionRating sessionKey={xpKey} />}
      </div>
      <button
        type="button"
        onClick={onEnd}
        className="py-1.5 text-[13px] font-semibold text-white/65 hover:text-white underline underline-offset-4 cursor-pointer text-right focus-visible:outline-2 focus-visible:outline-[#39ff88]"
        data-testid="run-end"
      >
        {endLabel}
      </button>
    </div>
  );
}

interface RunEndProps {
  title: string;
  subtitle?: string;
  /** The big number, or "9/10". */
  score: ReactNode;
  scoreTestId: string;
  /** What the number counts: "puzzles solved". */
  label: ReactNode;
  isNewBest?: boolean;
  /** This run and the best one, where it is no new best: a run that came near it says how near. */
  toBeat?: { mine: number; best: number };
  /** The key of the run for SessionXp (the same one RunHead had); left out where a run gives no XP pill. */
  xpKey?: string;
  /** The puzzles of this run changed the puzzle rating: it stands beside the XP. */
  rated?: boolean;
  /** The small tiles under the number, and any note. */
  children?: ReactNode;
  /** For a guest: where to come back to after signing up. */
  path: string;
  guestText?: string;
  guestCta?: string;
  /** Left out when there is no next run (a guest's one trial round). */
  onAgain?: () => void;
  againLabel?: string;
  back?: { label: string; onClick: () => void };
  offer?: ReactNode;
  /** This run as a challenge for a friend (Sprint and Streak). */
  challenge?: Challenge;
  share?: { text: string; card: ShareCardSpec };
}

/** The end of a run: the result in one line, its numbers, then what comes next. */
export function RunEnd(p: RunEndProps) {
  const guest = useAuth().tier === 'guest';
  const near = !p.isNewBest && p.toBeat ? nearBest(p.toBeat.mine, p.toBeat.best) : null;
  return (
    <div className={CARD_CLASS} role="status" aria-live="polite" data-testid="run-result">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight leading-tight">{p.title}</h2>
          {p.subtitle && <p className="text-sm font-semibold text-white/60">{p.subtitle}</p>}
        </div>
        {p.xpKey && (
          <div className="shrink-0 flex flex-wrap items-center justify-end gap-2">
            <SessionXp sessionKey={p.xpKey} />
            {p.rated && <SessionRating sessionKey={p.xpKey} />}
          </div>
        )}
      </div>

      <div className="flex max-sm:flex-wrap items-end gap-x-3 gap-y-1">
        <span className="text-6xl font-bold text-[#39ff88] leading-none tabular-nums" data-testid={p.scoreTestId}>
          {p.score}
        </span>
        <span className="min-w-0 max-sm:flex-1 max-sm:basis-28 pb-1 text-sm font-semibold text-white/70 leading-snug">{p.label}</span>
        {p.isNewBest && (
          <span className="ms-auto shrink-0 mb-1 px-3 py-1 rounded-full bg-[#39ff88]/15 border border-[#39ff88] text-[#39ff88] text-xs font-bold">
            New best!
          </span>
        )}
        {near && (
          <span className="ms-auto shrink-0 mb-1 px-3 py-1 rounded-full bg-amber-300/10 border border-amber-300/60 text-amber-200 text-xs font-bold tabular-nums" data-testid="near-best">
            {near}
          </span>
        )}
      </div>

      {p.children}

      {/* A guest keeps the result in this browser only: the end of a run is the moment to say so. */}
      {guest && <GuestTrialEnd path={p.path} cta={p.guestCta ?? 'Create account and save your XP'} text={p.guestText ?? GUEST_TEXT} />}

      {(p.onAgain || p.back) && (
        // One green button in a panel: for a guest that is "Create account".
        <div className="flex gap-2.5" data-way-on>
          {p.onAgain && (
            <button type="button" onClick={p.onAgain} className={guest ? SECONDARY_BUTTON_CLASS : PRIMARY_BUTTON_CLASS}>
              {p.againLabel ?? 'Play again'}
            </button>
          )}
          {p.back && (
            <button type="button" onClick={p.back.onClick} className={SECONDARY_BUTTON_CLASS}>
              {p.back.label}
            </button>
          )}
        </div>
      )}

      {p.challenge && <ChallengeButton challenge={p.challenge} />}
      {p.offer}
      {p.share && <ShareButton text={p.share.text} card={p.share.card} compact />}
    </div>
  );
}
