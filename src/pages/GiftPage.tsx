import { useCallback, useEffect, useState } from 'react';
import AppShell from '../components/AppShell';
import { GuestButtons } from '../components/GuestTrialEnd';
import { Check, Crown } from '../components/icons';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS, START_BUTTON_CLASS } from '../components/panelUi';
import { auth, authHeaders, useAuth } from '../auth';
import { appPathname } from '../i18n/paths';
import { MATE2_COUNT } from '../matein2/progress';
import { giftCode, parseGift, type GiftAnswer } from '../utils/gift';
import { setPageTitle } from '../utils/pageTitle';
import { ENDGAMES_COUNT } from '../utils/pricing';
import { readSavedUsername } from '../utils/profile';
import { formatLongDate } from '../utils/subscription';

/** What stands there when there is nothing to take. */
const TEXT = {
  used: 'This account has already had its gift.',
  premium: 'You have Premium already, so there is nothing to turn on. Thank you!',
  over: 'This gift is over. You can still try Premium for free from the Pricing page.',
  full: 'All the gifts are taken. You can still try Premium for free from the Pricing page.',
  unknown: 'This link does not work. Please check that you have copied all of it.',
} as const;

const WITH_PREMIUM = [`All ${MATE2_COUNT} mates in 2, as many a day as you like`, 'Longer Woodpecker sets, saved for later', `All ${ENDGAMES_COUNT} endgames and every blindfold drill`];

/**
 * /gift/<code>: Premium as a gift (server/gifts.ts). The link is sent by hand, mostly on Instagram. A guest makes an account and comes back
 * here; one button turns Premium on. It is a button and not the opening of the page, because apps open links by themselves to show them.
 */
export default function GiftPage() {
  useEffect(() => setPageTitle('A gift for you: Premium for 30 days | Chess Tactics Guide'), []);
  const { status, tier, session } = useAuth();
  const userId = session?.userId;
  const [code] = useState(() => giftCode(appPathname()));
  const [answer, setAnswer] = useState<GiftAnswer | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const ask = useCallback(
    async (method: 'GET' | 'POST') => {
      setFailed(false);
      try {
        const res = await fetch(`/api/gift/${encodeURIComponent(code)}`, { method, headers: authHeaders() });
        const told = res.ok ? parseGift(await res.json()) : null;
        if (!told) return setFailed(true);
        // The locks of the site open at once.
        if (method === 'POST' && told.state === 'on') await auth.refreshPlan();
        setAnswer(told);
      } catch {
        setFailed(true);
      }
    },
    [code],
  );

  useEffect(() => {
    if (status !== 'ready') return;
    if (!code) return setAnswer({ state: 'unknown' });
    void ask('GET');
  }, [status, userId, code, ask]);

  const take = async () => {
    setBusy(true);
    await ask('POST');
    setBusy(false);
  };

  return (
    <AppShell username={readSavedUsername()}>
      <div className="max-w-[460px] mx-auto pt-4" data-testid="gift" data-state={failed ? 'failed' : (answer?.state ?? 'busy')}>
        <div className={CARD_CLASS}>
          <span className="tile-gold inline-flex h-12 w-12 items-center justify-center rounded-2xl" aria-hidden="true">
            <Crown className="h-6 w-6" />
          </span>

          {(failed || !answer) && (
            <>
              <h1 className="text-2xl font-bold text-white tracking-tight">A gift for you</h1>
              <p role="status" key={failed ? 'failed' : 'busy'} className="text-sm font-medium text-white/80 leading-relaxed">
                {failed ? 'That did not work. Please try again in a moment.' : 'Please wait…'}
              </p>
              {failed && (
                <button type="button" onClick={() => void ask('GET')} className={PRIMARY_BUTTON_CLASS}>
                  Try again
                </button>
              )}
            </>
          )}

          {!failed && answer?.state === 'open' && (
            <>
              <h1 className="text-2xl font-bold text-white tracking-tight">{`Premium free for ${answer.days} days`}</h1>
              <p className="text-[15px] font-medium text-white/80 leading-relaxed">A gift for you. No card needed, and it ends by itself.</p>
              <ul className="flex flex-col gap-2">
                {WITH_PREMIUM.map((text) => (
                  <li key={text} className="flex items-start gap-2 text-[15px] font-semibold text-white leading-snug">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#39ff88]" aria-hidden="true" /> <span>{text}</span>
                  </li>
                ))}
              </ul>
              {tier === 'guest' ? (
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-semibold text-white/80">First make a free account, then you come back here.</p>
                  <GuestButtons path={`/gift/${code}`} />
                </div>
              ) : (
                <button type="button" data-testid="gift-take" disabled={busy} onClick={() => void take()} className={START_BUTTON_CLASS}>
                  <span key={busy ? 'busy' : 'take'}>{busy ? 'Please wait…' : 'Turn Premium on'}</span>
                </button>
              )}
            </>
          )}

          {!failed && answer?.state === 'on' && (
            <>
              <h1 className="text-2xl font-bold text-white tracking-tight">Premium is on!</h1>
              <p role="status" className="text-[15px] font-medium text-white/80 leading-relaxed">
                <span>{`You have it until ${formatLongDate(answer.until)}.`}</span> <span>Then your account goes back to Free by itself, and you keep all your results.</span>
              </p>
              <a href="/mate-in-2" className={`${START_BUTTON_CLASS} flex items-center justify-center text-center no-underline`}>
                Play Mate in 2
              </a>
              <a href="/woodpecker" className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center text-center no-underline`}>
                Start a Woodpecker set
              </a>
            </>
          )}

          {!failed && answer && answer.state !== 'open' && answer.state !== 'on' && (
            <>
              <h1 className="text-2xl font-bold text-white tracking-tight">A gift for you</h1>
              <p role="status" className="text-[15px] font-medium text-white/80 leading-relaxed">
                {TEXT[answer.state]}
              </p>
              {(answer.state === 'over' || answer.state === 'full') && (
                <a href="/pricing?from=gift" className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center text-center no-underline`}>
                  See Premium
                </a>
              )}
              <a href="/" className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center text-center no-underline`}>
                Back to Home
              </a>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
