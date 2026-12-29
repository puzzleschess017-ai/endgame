import { useCallback, useEffect, useState } from 'react';
import AppShell from '../components/AppShell';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS } from '../components/panelUi';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';

type State = 'busy' | 'off' | 'wrong' | 'failed';

const TEXT: Record<State, string> = {
  busy: 'Please wait…',
  off: 'It is off: we will not send you any more.',
  wrong: 'This link does not work. Please use the one in the newest email.',
  failed: 'That did not work. Please try again later.',
};

/**
 * The link at the end of a daily email (server/dailyMail.ts): opening it turns them off, with nothing to press and nobody to sign in.
 * The page does it and not the address itself, because mail programs open links to check them.
 */
export default function UnsubscribePage() {
  useEffect(() => setPageTitle('Daily puzzle by email | Chess Tactics Guide'), []);
  const [state, setState] = useState<State>('busy');
  const turnOff = useCallback(() => {
    setState('busy');
    const given = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const query = new URLSearchParams({ u: given.get('u') ?? '', t: given.get('t') ?? '' });
    fetch(`/api/daily-mail/off?${query}`, { method: 'POST' })
      .then((res) => setState(res.ok ? 'off' : res.status === 400 ? 'wrong' : 'failed'))
      .catch(() => setState('failed'));
  }, []);
  useEffect(turnOff, [turnOff]);
  return (
    <AppShell username={readSavedUsername()}>
      <div className="max-w-[460px] mx-auto pt-4" data-testid="unsubscribe" data-state={state}>
        <div className={CARD_CLASS} role="status">
          <h1 className="text-2xl font-bold text-white tracking-tight">Daily puzzle by email</h1>
          <p className="text-sm font-medium text-white/80 leading-relaxed">{TEXT[state]}</p>
          {state === 'failed' ? (
            <button type="button" onClick={turnOff} className={PRIMARY_BUTTON_CLASS}>
              Try again
            </button>
          ) : (
            <a href="/" className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center no-underline ${state === 'busy' ? 'invisible' : ''}`}>
              Back to Home
            </a>
          )}
        </div>
      </div>
    </AppShell>
  );
}
