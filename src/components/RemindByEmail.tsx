import { useState, useSyncExternalStore } from 'react';
import { Check, Mail } from './icons';
import { answerDailyMail, dailyMailState, onDailyMailState } from '../utils/dailyMail';

const SHAPE = 'w-full min-w-0 rounded-xl font-bold text-center flex items-center justify-center';
const SIZE = 'min-h-[44px] gap-2 px-3 py-1.5 text-[15px] leading-tight';
/** Beside another button, in one row that stays 42px high when the words take two lines. */
const HALF_SIZE = 'min-h-[42px] gap-1.5 px-2 py-1 text-sm leading-[1.15]';

/**
 * Brings a player back tomorrow: turns the daily puzzle by email on, which also says that the new free puzzles of the day are open
 * (server/emails.ts). Once it is on, the same place says so. Nothing while it is not known, or when the server can not send emails.
 */
export default function RemindByEmail({ half = false, label = 'Remind me by email' }: { /** Beside another button. */ half?: boolean; label?: string }) {
  const state = useSyncExternalStore(onDailyMailState, dailyMailState);
  const [asked, setAsked] = useState(false);
  const size = half ? HALF_SIZE : SIZE;
  if (asked || state === 'on') {
    return (
      <p role="status" data-testid="remind-on" className={`${SHAPE} ${size} !text-sm border border-[#39ff88]/40 text-[#39ff88]`}>
        <Check className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>We'll email you in the morning</span>
      </p>
    );
  }
  if (state !== 'off' && state !== 'new') return null;
  return (
    <button
      type="button"
      data-testid="remind"
      onClick={() => {
        setAsked(true);
        answerDailyMail(true);
      }}
      className={`${SHAPE} ${size} btn-shine bg-[#39ff88] hover:bg-[#5cff9d] text-[#0d0d0d] cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]`}
    >
      <Mail className="w-4 h-4 shrink-0" aria-hidden="true" /> <span>{label}</span>
    </button>
  );
}
