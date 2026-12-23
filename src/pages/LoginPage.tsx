import { goTo } from '../utils/goTo';
import { useEffect, useState, type FormEvent } from 'react';
import { Crown, KeyRound, LogOut, UserRound } from 'lucide-react';
import LogoLoader from '../components/LogoLoader';
import AppShell from '../components/AppShell';
import { CARD_CLASS, LOGIN_BUTTON_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../components/panelUi';
import { auth, supabaseConfig, useAuth } from '../auth';
import { GOOGLE_SIGNIN_ON, googleStartHref, isInAppBrowser, parseOAuthHash } from '../auth/google';
import { parseRecoveryHash } from '../auth/recovery';
import { lichessNotice, lichessStartHref, parseLichessHash } from '../auth/lichess';
import { useSyncState } from '../sync';
import { signOutToHome } from '../utils/signOut';
import { readSavedUsername } from '../utils/profile';
import { nameFromEmail } from '../utils/signup';
import { setPageTitle } from '../utils/pageTitle';

type Mode = 'signin' | 'signup' | 'forgot';

const INPUT_CLASS =
  'w-full rounded-xl bg-[#101b2f] border border-white/20 focus:border-[#39ff88] focus:ring-2 focus:ring-[#39ff88]/25 focus:outline-none px-3.5 py-2 text-[15px] font-semibold text-white placeholder:text-white/40 min-h-[42px]';

/** A quiet link under the main button of the form. */
const TEXT_BUTTON_CLASS =
  'self-center py-1.5 px-2 text-[13px] font-semibold text-white/70 hover:text-white underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]';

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
  return `py-1.5 px-2 min-h-[36px] rounded-lg text-sm font-bold leading-tight transition-all duration-150 cursor-pointer fit-text whitespace-nowrap overflow-hidden focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
    active ? on : 'text-white/85 hover:text-white hover:bg-white/10'
  }`;
}

/**
 * Right after a new account is made: "What should we call you?". The sign-up form asks only for the email and the
 * password; the name is asked here, as one field on a screen of its own. Skip keeps the name taken from the email.
 */
function AskName({ suggestion, onDone }: { suggestion: string; onDone: () => void }) {
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const next = draft.trim();
    if (!next || next === suggestion) {
      onDone();
      return;
    }
    setBusy(true);
    setError(null);
    const result = await auth.rename(next);
    if (result.ok) onDone();
    else {
      setBusy(false);
      setError(result.error);
    }
  };

  return (
    <form onSubmit={save} className={FORM_CARD_CLASS} data-testid="ask-name">
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight">What should we call you?</h1>
        <p className="mt-1 text-[13px] font-medium text-white/75 leading-snug">Your account is ready. Pick the name shown on your profile.</p>
      </div>
      <input
        id="ask-name-input"
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={suggestion}
        aria-label="Your name"
        autoComplete="nickname"
        autoCapitalize="words"
        maxLength={32}
        autoFocus
        className={INPUT_CLASS}
      />
      {error && (
        <p className="text-sm font-semibold text-red-300" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${PRIMARY_BUTTON_CLASS} disabled:opacity-60`} data-testid="ask-name-save">
        {busy ? 'Saving…' : 'Continue'}
      </button>
      <button type="button" onClick={onDone} className="self-center py-2 text-sm font-semibold text-white/60 hover:text-white" data-testid="ask-name-skip">
        Skip
      </button>
    </form>
  );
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

/** The form for a new password: after the link in the "forgot password" email, or from the account page. */
function NewPassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await auth.updatePassword(password);
    setBusy(false);
    if (result.ok) onDone();
    else setError(result.error);
  };

  return (
    <form onSubmit={save} noValidate className={FORM_CARD_CLASS} data-testid="new-password">
      <h1 className="text-xl font-bold text-white tracking-tight">Choose a new password</h1>
      <div className="flex flex-col gap-1">
        <label htmlFor="new-password" className="text-[13px] font-bold text-white">
          New password
        </label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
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
      <button type="submit" disabled={busy} className={PRIMARY_BUTTON_CLASS} data-testid="new-password-save">
        {busy ? 'Saving…' : 'Save password'}
      </button>
    </form>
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
  // A new account was just made: ask for the name (holds the name taken from the email, shown as the suggestion).
  const [askName, setAskName] = useState<string | null>(null);
  // Signed in and on the way to the next page: the CTG loader, instead of the account card flashing up first.
  const [leaving, setLeaving] = useState(false);
  const [newPassword, setNewPassword] = useState(false);

  useEffect(() => {
    setPageTitle('Sign in | Chess Tactics Guide');
  }, []);

  // Back from the "forgot password" email: signed in with the link, then a new password is chosen. The other ways back
  // (Google, Lichess) read the same place after the #, so this one is first and empties it.
  useEffect(() => {
    const recovery = parseRecoveryHash(window.location.hash);
    if (!recovery) return;
    window.history.replaceState(null, '', window.location.pathname);
    if ('error' in recovery) {
      setError(recovery.error);
      return;
    }
    setBusy(true);
    setLeaving(true);
    void auth.signInWithRefreshToken(recovery.refreshToken).then((result) => {
      setBusy(false);
      setLeaving(false);
      if (result.ok) setNewPassword(true);
      else setError('This link has expired or was already used. Please ask for a new one.');
    });
  }, []);

  // Google refuses to sign in inside the Instagram (and other app) browsers, so the button shows only in a real browser,
  // and only once Google sign-in is switched on in Supabase (VITE_GOOGLE_SIGNIN=1 at build time).
  const showGoogle = GOOGLE_SIGNIN_ON && !isInAppBrowser(navigator.userAgent);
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
    setLeaving(true);
    void auth.signInWithRefreshToken(google.refreshToken).then((result) => {
      if (result.ok) {
        goTo(next);
        return;
      }
      setBusy(false);
      setLeaving(false);
      setError(result.error);
    });
  }, []);

  // Back from Lichess: the server put a one-time token in the address (after the #), which is traded for a session here.
  // Or Lichess sign-in failed, and the address says why.
  useEffect(() => {
    const returned = parseLichessHash(window.location.hash);
    if (returned) {
      window.history.replaceState(null, '', window.location.pathname);
      setBusy(true);
      setLeaving(true);
      void auth.signInWithTokenHash(returned.token).then((result) => {
        if (result.ok) {
          goTo(returned.next);
          return;
        }
        setBusy(false);
        setLeaving(false);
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

  const goNext = () => {
    setLeaving(true);
    goTo(nextPath(window.location.search));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === 'forgot') {
        const result = await auth.requestPasswordReset(email, `${window.location.origin}/login`);
        if (result.ok) setNotice('If this email has an account, a link for a new password is on its way. Look in the spam folder too.');
        else setError(result.error);
      } else if (mode === 'signin') {
        // The loader from the start: the account card would otherwise show for a moment once the session arrives.
        setLeaving(true);
        const result = await auth.signIn(email, password);
        if (result.ok) goNext();
        else {
          setLeaving(false);
          setError(result.error);
        }
      } else {
        const result = await auth.signUp(email, password, nameFromEmail(email));
        if (!result.ok) setError(result.error);
        else if (result.value.session) setAskName(nameFromEmail(email));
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
        {leaving ? (
          <LogoLoader text="Signing you in…" />
        ) : askName !== null && signedIn ? (
          <AskName suggestion={askName} onDone={goNext} />
        ) : newPassword && signedIn ? (
          <NewPassword
            onDone={() => {
              setNewPassword(false);
              setNotice('Your new password is saved.');
            }}
          />
        ) : signedIn ? (
          <div className={CARD_CLASS} data-testid="account">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-xl bg-[#39ff88]/15 flex items-center justify-center shrink-0">
                <UserRound className="w-6 h-6 text-[#39ff88]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h1 className="text-xl font-bold text-white tracking-tight truncate" data-testid="account-name">
                  {state.name}
                </h1>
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
            <button type="button" data-testid="change-password" onClick={() => { setNotice(null); setError(null); setNewPassword(true); }} className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2`}>
              <KeyRound className="w-4 h-4" aria-hidden="true" /> Change password
            </button>
            <button
              type="button"
              data-testid="sign-out"
              onClick={() => void signOutToHome()}
              className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2`}
            >
              <LogOut className="w-4 h-4" aria-hidden="true" /> Sign out
            </button>
          </div>
        ) : (
          <div className={FORM_CARD_CLASS}>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">{mode === 'signup' ? 'Create your free account' : mode === 'forgot' ? 'Forgot your password?' : 'Welcome'}</h1>
              <p className="mt-1 text-[13px] font-medium text-white/75 leading-snug">
                {mode === 'signup'
                  ? 'Only an email and a password. Your puzzles, streak and XP are saved on every device.'
                  : mode === 'forgot'
                    ? 'Type the email of your account. We send you a link to choose a new password.'
                    : 'Log in to keep your results on every device and unlock more training options.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 bg-[#101b2f] p-1 rounded-xl border border-white/10" role="group" aria-label="Log in or sign up">
              <button type="button" data-testid="tab-signin" aria-pressed={mode === 'signin'} onClick={() => { setMode('signin'); setError(null); setNotice(null); }} className={tabClass(mode === 'signin', 'blue')}>
                Log in
              </button>
              <button type="button" data-testid="tab-signup" aria-pressed={mode === 'signup'} onClick={() => { setMode('signup'); setError(null); setNotice(null); }} className={tabClass(mode === 'signup', 'green')}>
                Sign up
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
              {mode !== 'forgot' && (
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
              )}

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
                {busy ? 'Please wait…' : mode === 'signin' ? 'Log in' : mode === 'forgot' ? 'Send the link' : 'Create account'}
              </button>
              {mode === 'signin' && (
                <button type="button" data-testid="forgot-password" onClick={() => { setMode('forgot'); setError(null); setNotice(null); }} className={TEXT_BUTTON_CLASS}>
                  Forgot password?
                </button>
              )}
              {mode === 'forgot' && (
                <button type="button" data-testid="back-to-login" onClick={() => { setMode('signin'); setError(null); setNotice(null); }} className={TEXT_BUTTON_CLASS}>
                  Back to log in
                </button>
              )}
              {mode === 'signup' && (
                <p className="text-center text-xs font-medium text-white/60" data-testid="signup-terms">
                  <span>By signing up you accept:</span>{' '}
                  <a href="/terms" className="text-white/80 underline underline-offset-2 hover:text-white">Terms</a>
                  {' · '}
                  <a href="/privacy" className="text-white/80 underline underline-offset-2 hover:text-white">Privacy</a>
                </p>
              )}
            </form>

            <div className="flex items-center gap-3 text-xs font-semibold text-white/50" aria-hidden="true">
              <span className="h-px flex-1 bg-white/15" /> or <span className="h-px flex-1 bg-white/15" />
            </div>

            <a
              href={lichessStartHref(new URLSearchParams(window.location.search).get('next') ?? '/')}
              data-testid="lichess-signin"
              className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}
            >
              <span aria-hidden="true">♞</span> Continue with Lichess
            </a>
            {showGoogle && (
              <a
                href={googleStartHref(supabaseConfig.url, window.location.origin, new URLSearchParams(window.location.search).get('next') ?? '/')}
                data-testid="google-signin"
                className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2.5 no-underline !bg-white !text-[#1f1f1f] !border-white hover:!bg-white/90`}
              >
                <GoogleMark /> Continue with Google
              </a>
            )}

            <p className="text-xs font-medium text-white/60 leading-snug">
              You can try every mode without an account. A free account keeps your results and opens more options in
              Woodpecker and Blindfold Training.
            </p>
          </div>
        )}
        {!leaving && signedIn && askName === null && state.status !== 'loading' && state.tier === 'free' && (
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
