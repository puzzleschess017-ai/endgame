import { useEffect } from 'react';
import AppShell from '../components/AppShell';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../components/panelUi';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';

/** An address the site does not have (the server answers it with 404). */
export default function NotFoundPage() {
  useEffect(() => setPageTitle('Page not found | Chess Tactics Guide'), []);
  return (
    <AppShell username={readSavedUsername()}>
      <div className="max-w-[460px] mx-auto pt-4" data-testid="not-found">
        <div className={CARD_CLASS}>
          <h1 className="text-2xl font-bold text-white tracking-tight">Page not found</h1>
          <p className="text-sm font-medium text-white/80 leading-relaxed">
            This page does not exist or has moved to another address.
          </p>
          <a href="/" className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center no-underline`}>Back to Home</a>
          <a href="/daily" className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center no-underline`}>Daily puzzle</a>
        </div>
      </div>
    </AppShell>
  );
}
