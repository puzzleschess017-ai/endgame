import { useEffect, useState, type FormEvent } from 'react';
import { Crown, LogOut, UserRound } from 'lucide-react';
import AppShell from '../components/AppShell';
import { CARD_CLASS, LOGIN_BUTTON_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../components/panelUi';
import { auth, supabaseConfig, useAuth } from '../auth';
import { googleStartHref, isInAppBrowser, parseOAuthHash } from '../auth/google';
import { lichessNotice, lichessStartHref, parseLichessHash } from '../auth/lichess';
import { signOutAndSync, useSyncState } from '../sync';
import { readSavedUsername } from '../utils/profile';
import { nameFromEmail } from '../utils/signup';
import { setPageTitle } from '../utils/pageTitle';

type Mode = 'signin' | 'signup';

const INPUT_CLASS =
  'w-full rounded-xl bg-[#101b2f] border border-white/20 focus:border-[#39ff88] focus:ring-2 focus:ring-[#39ff88]/25 focus:outline-none px-3.5 py-2 text-[15px] font-semibold text-white placeholder:text-white/40 min-h-[42px]';

/** The card of the Login / Create account form: tighter than the usual card, so the whole form fits on one screen. */
const FORM_CARD_CLASS =
  'bg-[#16233b] border border-white/10 rounded-2xl p-5 flex flex-col gap-3.5 shadow-[0_16px_44px_rgba(4,9,20,0.45)]';

const PLAN_NAME = { free: 'Free', premium: 'Premium' } as const;

/** Where to go after signing in: a path of this site given as ?next=/streak, else Home. */
export function nextPath(search: string): string {
  const next = new URLSearchParams(search).get('next') ?? '';
  return /^\/(?!\/)[A-Za-z0-9/_-]*$/.test(next) ? next : '/';
}

/** Sign in or create an account (needed to play); and, for someone signed in, the account. */
/**
 * The Login / Create account switch: the chosen tab is tinted and outlined (blue for Login, green for Create account),
 * so it never looks like a second copy of the solid button under the form.
 */
function tabClass(active: boolean, tone: 'blue' | 'green'): string {
  const on =
    tone === 'blue'
      ? 'bg-sky-300/15 text-sky-300 ring-1 ring-inset ring-sky-300/50'
      : 'bg-[#39ff88]/15 text-[#39ff88] ring-1 ring-inset ring-[#39ff88]/50';
  return `py-1.5 px-2 min-h-[36px] rounded-lg text-sm font-bold transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
    active ? on : 'text-white/85 hover:text-white hover:bg-white/10'
  }`;
}

/** The four-colour Google "G". */
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export default function LoginPage() {
  const state = useAuth();
  const syncState = useSyncState();
  const [mode, setMode] = useState<Mode>(() => (new URLSearchParams(window.location.search).get('tab') === 'signup' ? 'signup' : 'signin'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Google refuses to sign in inside the Instagram (and other app) browsers, so the button shows only in a real browser.
  const showGoogle = !isInAppBrowser(navigator.userAgent);

  useEffect(() => {
    setPageTitle('Sign in | Chess Tactics Guide');
  }, []);

  // Back from Lichess: the server put a one-time token in the address (after the #), which is traded for a session here.
  // Or Lichess sign-in failed, and the address says why.
  // Back from Google: Supabase put the session after the # (or an error), which is traded for a session here.
  useEffect(() => {
    const google = parseOAuthHash(window.location.hash);
    if (!google) return;
    const next = nextPath(window.location.search);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    if ('error' in google) {
      setError(google.error);
      return;
    }
    setBusy(true);
    setNotice('Signing you in with Google…');
    void auth.signInWithRefreshToken(google.refreshToken).then((result) => {
      if (result.ok) {
        window.location.assign(next);
        return;
      }
      setBusy(false);
      setNotice(null);
      setError(result.error);
    });
  }, []);

  useEffect(() => {
    const returned = parseLichessHash(window.location.hash);
    if (returned) {
      window.history.replaceState(null, '', window.location.pathname);
      setBusy(true);
      setNotice('Signing you in with Lichess…');
      void auth.signInWithTokenHash(returned.token).then((result) => {
        if (result.ok) {
          window.location.assign(returned.next);
          return;
        }
        setBusy(false);
        setNotice(null);
        setError(result.error);
      });
      return;
    }
    const said = lichessNotice(window.location.search);
    if (said?.tone === 'error') setError(said.text);
    else if (said) setNotice(said.text);
  }, []);

  // Links the Lichess account to this account: the server checks the sign-in and gives back the address of Lichess.
  const linkLichess = async () => {
    const token = state.session?.accessToken;
    if (!token || busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch('/api/auth/lichess/link', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      const body = (await response.json().catch(() => null)) as { url?: string; error?: string } | null;
      if (response.ok && typeof body?.url === 'string' && body.url.startsWith('https://lichess.org/oauth?')) {
        window.location.assign(body.url);
        return;
      }
      setError(body?.error ?? 'Could not reach Lichess. Please try again.');
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
    }
    setBusy(false);
  };

  const goNext = () => window.location.assign(nextPath(window.location.search));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === 'signin') {
        const result = await auth.signIn(email, password);
        if (result.ok) goNext();
        else setError(result.error);
      } else {
        const result = await auth.signUp(email, password, nameFromEmail(email));
        if (!result.ok) setError(result.error);
        else if (result.value.session) goNext();
        else {
          setMode('signin');
          setPassword('');
          setNotice(`We sent a confirmation link to ${email.trim()}. Open it, then come back here and sign in.`);
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const signedIn = state.session !== null;

  return (
    <AppShell username={state.name || readSavedUsername()}>
      <div className="max-w-[440px] mx-auto flex flex-col gap-5" data-testid="login">
        {signedIn ? (
          <div className={CARD_CLASS} data-testid="account">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-xl bg-[#39ff88]/15 flex items-center justify-center shrink-0">
                <UserRound className="w-6 h-6 text-[#39ff88]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-white tracking-tight truncate" data-testid="account-name">
                  {state.name}
                </h2>
                <p className="text-sm font-medium text-white/70 truncate" data-testid="account-email">
                  {state.session?.email}
                </p>
              </div>
            </div>
            <p className="text-sm font-semibold text-white/85">
              Plan:{' '}
              <span
                data-testid="account-plan"
                className={state.tier === 'premium' ? 'text-amber-300' : 'text-[#39ff88]'}
              >
                {state.status === 'loading' ? '…' : PLAN_NAME[state.tier === 'premium' ? 'premium' : 'free']}
              </span>
            </p>
            <p
              data-testid="sync-status"
              data-status={syncState.status}
              className={`text-sm font-medium leading-snug ${syncState.status === 'error' ? 'text-[#ffd2cc]' : 'text-white/70'}`}
            >
              {syncState.status === 'saved'
                ? 'Your results are saved on this account and follow you to every device.'
                : syncState.status === 'error'
                  ? `Your results could not be saved on the account yet (${syncState.error}) They stay in this browser and we will try again.`
                  : 'Saving your results on the account…'}
            </p>
            {notice && (
              <p role="status" data-testid="auth-notice" className="text-sm font-semibold text-[#d6ffe6] bg-[#12382a] border border-[#39ff88]/40 rounded-xl px-3.5 py-2.5">
                {notice}
              </p>
            )}
            {error && (
              <p role="alert" data-testid="auth-error" className="text-sm font-semibold text-[#ffd2cc] bg-[#401a22] border border-[#8f3848] rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}
            <a href="/" className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center no-underline`}>
              Continue
            </a>
            <button type="button" data-testid="lichess-link" disabled={busy} onClick={() => void linkLichess()} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2`}>
              <span aria-hidden="true">♞</span> Link my Lichess account
            </button>
            <button
              type="button"
              data-testid="sign-out"
              onClick={() => void signOutAndSync()}
              className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2`}
            >
              <LogOut className="w-4 h-4" aria-hidden="true" /> Sign out
            </button>
          </div>
        ) : (
          <div className={FORM_CARD_CLASS}>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">{mode === 'signup' ? 'Create your free account' : 'Welcome'}</h2>
              <p className="mt-1 text-[13px] font-medium text-white/75 leading-snug">
                {mode === 'signup'
                  ? 'Only an email and a password. Your puzzles, streak and XP are saved on every device.'
                  : 'Login to keep your results on every device and unlock more training options.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 bg-[#101b2f] p-1 rounded-xl border border-white/10" role="group" aria-label="Login or create an account">
              <button type="button" data-testid="tab-signin" aria-pressed={mode === 'signin'} onClick={() => { setMode('signin'); setError(null); }} className={tabClass(mode === 'signin', 'blue')}>
                Login
              </button>
              <button type="button" data-testid="tab-signup" aria-pressed={mode === 'signup'} onClick={() => { setMode('signup'); setError(null); setNotice(null); }} className={tabClass(mode === 'signup', 'green')}>
                Create account
              </button>
            </div>

            <form onSubmit={submit} noValidate className="flex flex-col gap-2.5">
              <div className="flex flex-col gap-1">
                <label htmlFor="auth-email" className="text-[13px] font-bold text-white">
                  Email
                </label>
                <input
                  id="auth-email"
                  data-testid="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="auth-password" className="text-[13px] font-bold text-white">
                  Password
                </label>
                <input
                  id="auth-password"
                  data-testid="auth-password"
                  type="password"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className={INPUT_CLASS}
                />
              </div>

              {error && (
                <p role="alert" data-testid="auth-error" className="text-sm font-semibold text-[#ffd2cc] bg-[#401a22] border border-[#8f3848] rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}
              {notice && (
                <p role="status" data-testid="auth-notice" className="text-sm font-semibold text-[#d6ffe6] bg-[#12382a] border border-[#39ff88]/40 rounded-xl px-3.5 py-2.5">
                  {notice}
                </p>
              )}

              <button type="submit" data-testid="auth-submit" disabled={busy} className={`${mode === 'signin' ? LOGIN_BUTTON_CLASS : PRIMARY_BUTTON_CLASS} mt-1 !min-h-[44px] !py-2.5`}>
                {busy ? 'Please wait…' : mode === 'signin' ? 'Login' : 'Create account'}
              </button>
            </form>

            <div className="flex items-center gap-3 text-xs font-semibold text-white/50" aria-hidden="true">
              <span className="h-px flex-1 bg-white/15" /> or <span className="h-px flex-1 bg-white/15" />
            </div>

            {showGoogle && (
              <a
                href={googleStartHref(supabaseConfig.url, window.location.origin, new URLSearchParams(window.location.search).get('next') ?? '/')}
                data-testid="google-signin"
                className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2.5 no-underline !bg-white !text-[#1f1f1f] !border-white hover:!bg-white/90`}
              >
                <GoogleMark /> Continue with Google
              </a>
            )}

            <a
              href={lichessStartHref(new URLSearchParams(window.location.search).get('next') ?? '/')}
              data-testid="lichess-signin"
              className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}
            >
              <span aria-hidden="true">♞</span> Continue with Lichess
            </a>

            <p className="text-xs font-medium text-white/60 leading-snug">
              Woodpecker and Blindfold Training need an account. It is free. Puzzle Streak, Puzzle Survival and the
              other modes can be played without one.
            </p>
          </div>
        )}
        {signedIn && state.status !== 'loading' && state.tier === 'free' && (
          <a
            href="/pricing"
            data-testid="account-get-premium"
            className="flex items-center justify-center gap-2 rounded-2xl border border-amber-300/30 bg-[#16233b] px-5 py-3.5 text-sm font-bold text-amber-300 no-underline hover:bg-[#1b2b47]"
          >
            <Crown className="w-4 h-4" aria-hidden="true" /> Get Premium
          </a>
        )}
      </div>
    </AppShell>
  );
}
