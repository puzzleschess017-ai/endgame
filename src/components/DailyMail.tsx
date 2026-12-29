import { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import { useAuth } from '../auth';
import { dailyMailState, setDailyMail, type MailState } from '../utils/dailyMail';

// The daily puzzle by email (server/dailyMail.ts): the box in the form that makes an account, the switch on the page of the account,
// and the button under a solved daily puzzle for an account that was never asked.

/** One line of the form. */
export function DailyMailBox({ checked, onChange }: { checked: boolean; onChange: (wanted: boolean) => void }) {
  return (
    <label className="flex items-center gap-2.5 py-0.5 text-[13px] font-semibold leading-snug text-white cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        data-testid="daily-mail-box"
        className="w-[18px] h-[18px] shrink-0 accent-[#39ff88] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39ff88]"
      />
      <span>Email me the daily puzzle</span>
    </label>
  );
}

function useDailyMail() {
  // A sign-in that has run out is renewed: then it is asked again.
  const user = useAuth().session?.accessToken ?? null;
  const [state, setState] = useState<MailState | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!user) return;
    let active = true;
    void dailyMailState().then((now) => active && setState(now));
    return () => {
      active = false;
      setState(null);
    };
  }, [user]);
  const set = async (on: boolean) => {
    setBusy(true);
    setFailed(false);
    const done = await setDailyMail(on);
    setBusy(false);
    setFailed(!done);
    if (done) setState(on ? 'on' : 'off');
    return done;
  };
  return { state: user ? state : null, set, busy, failed };
}

const FAILED = (
  <p role="alert" className="text-[13px] font-semibold text-[#ffd2cc]">
    That did not work. Please try again later.
  </p>
);

/** On the page of the account. */
export function DailyMailSwitch() {
  const { state, set, busy, failed } = useDailyMail();
  if (state === null || state === 'closed') return null;
  const on = state === 'on';
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => void set(!on)}
        disabled={busy}
        data-testid="daily-mail-switch"
        className="flex items-center gap-3 rounded-xl border border-white/20 hover:border-white bg-[#0d0d0d] px-3.5 py-2 min-h-[48px] text-start cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[#39ff88]"
      >
        <Mail className="w-5 h-5 shrink-0 text-[#39ff88]" aria-hidden="true" />
        <span className="flex-1 min-w-0 text-sm font-bold leading-snug text-white">Daily puzzle by email</span>
        <span className={`w-10 h-6 shrink-0 rounded-full p-0.5 transition-colors duration-150 ${on ? 'bg-[#39ff88]' : 'bg-white/20'}`} aria-hidden="true">
          <span className={`block w-5 h-5 rounded-full bg-white shadow transition-transform duration-150 ${on ? 'translate-x-4 rtl:-translate-x-4' : ''}`} />
        </span>
      </button>
      {failed && FAILED}
    </div>
  );
}

/** Under a solved daily puzzle. Once it is answered, nothing stands there any more. */
export function DailyMailOffer() {
  const { state, set, busy, failed } = useDailyMail();
  const [added, setAdded] = useState(false);
  if (added) {
    return (
      <p role="status" className="flex items-center gap-2.5 rounded-xl border border-[#39ff88]/35 bg-[#39ff88]/[0.07] px-3.5 py-2.5 text-sm font-semibold leading-snug text-white" data-testid="daily-mail-added">
        <Mail className="w-4 h-4 shrink-0 text-[#39ff88]" aria-hidden="true" /> The next puzzle comes to your email.
      </p>
    );
  }
  if (state !== 'new') return null;
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={() => void set(true).then(setAdded)}
        disabled={busy}
        data-testid="daily-mail-offer"
        className="flex items-center justify-center gap-2 rounded-xl border border-white/20 hover:border-white bg-[#0d0d0d] px-3.5 py-2 min-h-[42px] text-sm font-semibold text-white cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[#39ff88]"
      >
        <Mail className="w-4 h-4 shrink-0 text-[#39ff88]" aria-hidden="true" /> Email me the daily puzzle
      </button>
      {failed && FAILED}
    </div>
  );
}
