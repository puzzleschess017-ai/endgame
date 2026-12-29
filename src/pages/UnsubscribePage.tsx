import { useEffect, useState } from 'react';
import AppShell from '../components/AppShell';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS } from '../components/panelUi';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';

/**
 * The link at the end of a daily email (server/dailyMail.ts): opening it turns them off, with nothing to press and nobody to sign in.
 * The page does it and not the address itself, because mail programs open links to check them.
 */
export default function UnsubscribePage() {
  useEffect(() => setPageTitle('Daily puzzle by email | Chess Tactics Guide'), []);
  const [state, setState] = useState<'busy' | 'off' | 'failed'>('busy');
  useEffect(() => {
    const given = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const query = new URLSearchParams({ u: given.get('u') ?? '', t: given.get('t') ?? '' });
    fetch(`/api/daily-mail/off?${query}`, { method: 'POST' })
      .then((res) => setState(res.ok ? 'off' : 'failed'))
      .catch(() => setState('failed'));
  }, []);
  return (
    <AppShell username={readSavedUsername()}>
      <div className="max-w-[460px] mx-auto pt-4" data-testid="unsubscribe" data-state={state}>
        <div className={CARD_CLASS} role="status">
          <h1 className="text-2xl font-bold text-white tracking-tight">Daily puzzle by email</h1>
          <p className="text-sm font-medium text-white/80 leading-relaxed">
            {state === 'busy'
              ? 'Please wait…'
              : state === 'off'
                ? 'It is off: we will not send you any more. You can turn it on again on the page of your account.'
                : 'This link does not work. You can turn it off on the page of your account.'}
          </p>
          {state !== 'busy' && (
            <a href={state === 'off' ? '/' : '/login'} className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center no-underline`}>
              {state === 'off' ? 'Back to Home' : 'Your account'}
            </a>
          )}
        </div>
      </div>
    </AppShell>
  );
}
