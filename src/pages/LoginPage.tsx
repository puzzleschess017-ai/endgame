import { goTo } from '../utils/goTo';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Crown, LogOut, UserRound } from '../components/icons';
import { PIECE_SHAPES } from '../components/iconPaths';
import LogoLoader from '../components/LogoLoader';
import AppShell from '../components/AppShell';
import PasswordField from '../components/PasswordField';
import { CARD_CLASS, LOGIN_BUTTON_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../components/panelUi';
import { auth, supabaseConfig, useAuth } from '../auth';
import type { AuthSession } from '../auth/client';
import { GOOGLE_SIGNIN_ON, googleStartHref, isInAppBrowser, parseOAuthHash } from '../auth/google';
import { lichessProblem, lichessStartHref, parseLichessHash } from '../auth/lichess';
import { askForReset, parseResetHash, resetIsOn } from '../auth/reset';
import { currentLang } from '../i18n';
import { accountReady, useSyncState } from '../sync';
import { signOutToHome } from '../utils/signOut';
import { readSavedUsername } from '../utils/profile';
import { chances, EMPTY_STORE, loadShownGames } from '../utils/ownGames';
import { currentArrival, isNewAccount, saveArrival } from '../utils/arrival';
import { packArrival } from '../utils/arrivalWord';
import { answerDailyMail, hasAnswered, rememberAnswer, takeAnswer } from '../utils/dailyMail';
import { forgetBuying, wantsToBuy, type Buying } from '../utils/planChoice';
import { PREMIUM_MONTHLY_LABEL, PREMIUM_YEARLY_LABEL } from '../utils/premium';
import { nameFromEmail } from '../utils/signup';
import { setPageTitle } from '../utils/pageTitle';
import { loadXp } from '../utils/xp';

type Mode = 'signin' | 'signup';

const INPUT_CLASS =
  'w-full rounded-xl bg-[#0d0d0d] border border-white/20 focus:border-[#39ff88] focus:ring-2 focus:ring-[#39ff88]/25 focus:outline-none px-3.5 py-2 text-[15px] font-semibold text-white placeholder:text-white/40 min-h-[42px]';

/** The card of the Login / Create account form: tighter than the usual card, and more so on a low screen, so the whole form fits on one screen. */
const FORM_CARD_CLASS =
  'bg-[#171717] border border-white/10 rounded-2xl p-5 flex flex-col gap-3 [@media(max-height:700px)]:p-4 [@media(max-height:700px)]:gap-2 shadow-[0_16px_44px_rgba(0,0,0,0.45)]';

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
      ? 'bg-white/15 text-white ring-1 ring-inset ring-white/50'
      : 'bg-[#39ff88]/15 text-[#39ff88] ring-1 ring-inset ring-[#39ff88]/50';
  return `py-1.5 px-2 min-h-[36px] rounded-lg text-sm font-bold leading-tight transition-all duration-150 cursor-pointer fit-text whitespace-nowrap overflow-hidden focus-visible:outline-2 focus-visible:outline-[#39ff88] ${
    active ? on : 'text-white/85 hover:text-white hover:bg-white/10'
  }`;
}

/**
 * "Email me the daily puzzle" (server/dailyMail.ts): empty until the player ticks it. A new account is asked once, here; afterwards the emails are
 * turned off with the link in them.
 */
function DailyMailBox({ checked, onChange }: { checked: boolean; onChange: (wanted: boolean) => void }) {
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

/** Nobody waits longer than this at "Signing you in…" for something that is only good to know. */
const soon = <T,>(answer: Promise<T>, otherwise: T): Promise<T> => Promise.race([answer, new Promise<T>((resolve) => window.setTimeout(resolve, 5000, otherwise))]);

/** What a new account is still asked, on a screen of its own, and where it goes then. */
interface Ask {
  /** The name to suggest ('': the one on the profile), or null when it is not asked: with Lichess it is the username there. */
  name: string | null;
  /** The form had no box for the daily puzzle. */
  mail: boolean;
  next: string;
}

/**
 * Right after a new account is made: "What should we call you?". The sign-up form asks only for the email and the
 * password, and Google gives the full name; the name is asked here, as one field on a screen of its own. Skip keeps the suggested one.
 */
function AskNew({ name, mail, onDone }: { name: string | null; mail: boolean; onDone: (wantsMail: boolean) => void }) {
  const [draft, setDraft] = useState('');
  const [wantsMail, setWantsMail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // It stays on the screen until the next page is ready: a second click must not go there twice.
  const done = useRef(false);
  const finish = () => {
    if (!done.current) onDone(wantsMail);
    done.current = true;
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const next = draft.trim();
    if (!next || next === name) {
      finish();
      return;
    }
    setBusy(true);
    setError(null);
    const result = await auth.rename(next);
    if (result.ok) finish();
    else {
      setBusy(false);
      setError(result.error);
    }
  };

  return (
    <form onSubmit={save} className={FORM_CARD_CLASS} data-testid="ask-name">
      {name === null ? (
        <h1 className="text-xl font-bold text-white tracking-tight">Your account is ready</h1>
      ) : (
        <>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">What should we call you?</h1>
            <p className="mt-1 text-[13px] font-medium text-white/75 leading-snug">Your account is ready. Pick the name shown on your profile.</p>
          </div>
          <input
            id="ask-name-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={name}
            aria-label="Your name"
            autoComplete="nickname"
            autoCapitalize="words"
            maxLength={32}
            autoFocus
            className={INPUT_CLASS}
          />
        </>
      )}
      {mail && <DailyMailBox checked={wantsMail} onChange={setWantsMail} />}
      {error && (
        <p className="text-sm font-semibold text-red-300" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${PRIMARY_BUTTON_CLASS} disabled:opacity-60`} data-testid="ask-name-save">
        {busy ? 'Saving…' : 'Continue'}
      </button>
      {!mail && (
        <button type="button" onClick={finish} className="self-center py-2 text-sm font-semibold text-white/60 hover:text-white" data-testid="ask-name-skip">
          Skip
        </button>
      )}
    </form>
  );
}

/** What comes after the sign-up for somebody who is buying Premium. */
function buyingText({ plan, trialDays }: Buying): string {
  if (trialDays === 0) return 'Step 1 of 2. The payment page comes next.';
  const price = plan === 'monthly' ? `${PREMIUM_MONTHLY_LABEL} a month` : `${PREMIUM_YEARLY_LABEL} a year`;
  return `Step 1 of 2. The payment page comes next: Premium is free for ${trialDays} days, then ${price}. Cancel before that and you pay nothing.`;
}

const ERROR_CLASS = 'text-sm font-semibold text-[#ffd2cc] bg-[#401a22] border border-[#8f3848] rounded-xl px-3.5 py-2.5';
const NOTICE_CLASS = 'text-sm font-semibold text-[#d6ffe6] bg-[#12382a] border border-[#39ff88]/40 rounded-xl px-3.5 py-2.5';

/** "Forgot password?": the address the link goes to. `expired`: the visitor came with a link that does not work any more. */
function AskForLink({ email, onEmail, expired, onBack }: { email: string; onEmail: (email: string) => void; expired: string | null; onBack: () => void }) {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(expired);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const problem = await askForReset(email, currentLang);
    setBusy(false);
    setSent(problem === null);
    setError(problem);
  };

  return (
    <form onSubmit={send} noValidate className={FORM_CARD_CLASS} data-testid="forgot">
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight">Forgot password?</h1>
        <p className="mt-1 text-[13px] font-medium text-white/75 leading-snug">Type the email of your account. We will send you a link to choose a new password.</p>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="forgot-email" className="text-[13px] font-bold text-white">
          Email
        </label>
        <input id="forgot-email" type="email" autoComplete="email" value={email} onChange={(e) => onEmail(e.target.value)} placeholder="you@example.com" className={INPUT_CLASS} />
      </div>
      {error && (
        <p role="alert" data-testid="auth-error" className={ERROR_CLASS}>
          {error}
        </p>
      )}
      {sent && (
        <p role="status" data-testid="auth-notice" className={NOTICE_CLASS}>
          If there is an account with this email, the link is on its way. Look in your spam folder too.
        </p>
      )}
      <button type="submit" disabled={busy} data-testid="forgot-send" className={`${PRIMARY_BUTTON_CLASS} mt-1 !min-h-[44px] !py-2.5`}>
        {busy ? 'Please wait…' : 'Send me the link'}
      </button>
      <button type="button" onClick={onBack} data-testid="forgot-back" className="self-center py-2 text-sm font-semibold text-white/60 hover:text-white cursor-pointer">
        Back to log in
      </button>
    </form>
  );
}

/** Opened from the link in the email: the new password, then the visitor is signed in. */
function NewPassword({ token, onDone, onExpired }: { token: string; onDone: () => void; onExpired: (message: string) => void }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The token works once. The session it gave is kept, so a password that was refused can be typed again.
  const session = useRef<AuthSession | null>(null);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (password.length < 6) {
      setError('The password needs at least 6 characters.');
      return;
    }
    setBusy(true);
    setError(null);
    if (!session.current) {
      const opened = await auth.openResetLink(token);
      if (!opened.ok) {
        setBusy(false);
        if (opened.rejected) onExpired(opened.error);
        else setError(opened.error);
        return;
      }
      session.current = opened.value;
    }
    const saved = await auth.finishReset(session.current, password);
    if (saved.ok) {
      onDone();
      return;
    }
    setBusy(false);
    if (saved.rejected) onExpired(saved.error);
    else setError(saved.error);
  };

  return (
    <form onSubmit={save} noValidate className={FORM_CARD_CLASS} data-testid="new-password">
      <h1 className="text-xl font-bold text-white tracking-tight">Choose a new password</h1>
      <PasswordField id="new-password-field" label="New password" value={password} onChange={setPassword} autoComplete="new-password" inputClass={INPUT_CLASS} autoFocus />
      {error && (
        <p role="alert" data-testid="auth-error" className={ERROR_CLASS}>
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} data-testid="new-password-save" className={`${PRIMARY_BUTTON_CLASS} mt-1 !min-h-[44px] !py-2.5`}>
        {busy ? 'Please wait…' : 'Save and log in'}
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

export default function LoginPage() {
  const state = useAuth();
  const syncState = useSyncState();
  const [mode, setMode] = useState<Mode>(() => (new URLSearchParams(window.location.search).get('tab') === 'signup' ? 'signup' : 'signin'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // A new account was just made.
  const [ask, setAsk] = useState<Ask | null>(null);
  // Signed in and on the way to the next page: the CTG loader, instead of the form or the account card flashing up first. So it is there
  // from the first moment when somebody comes back from Google or Lichess.
  const [leaving, setLeaving] = useState(() => {
    const google = parseOAuthHash(window.location.hash);
    return (google !== null && !('error' in google)) || parseLichessHash(window.location.hash) !== null;
  });
  // Ticked already for a guest who has just asked for tomorrow's puzzle by email (DailyPuzzle.tsx); empty for everybody else.
  const [wantsMail, setWantsMail] = useState(() => new URLSearchParams(window.location.search).get('mail') === '1');
  // The box for the daily puzzle and "Forgot password?" are there when the server can send emails (null: not known yet). `forgot` holds
  // what to say first (the link has expired).
  const [canMail, setCanMail] = useState<boolean | null>(null);
  const [forgot, setForgot] = useState<{ expired: string | null } | null>(null);
  const [resetToken, setResetToken] = useState(() => parseResetHash(window.location.hash));

  useEffect(() => {
    setPageTitle('Sign in | Chess Tactics Guide');
  }, []);

  useEffect(() => {
    void resetIsOn().then(setCanMail);
    // The token is taken out of the address, so it does not stay in the history of the browser.
    if (parseResetHash(window.location.hash)) window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, []);

  // Google refuses to sign in inside the Instagram (and other app) browsers, so the button shows only in a real browser,
  // and only once Google sign-in is switched on in Supabase (VITE_GOOGLE_SIGNIN=1 at build time).
  const arrival = currentArrival();
  const from = arrival ? packArrival(arrival) : '';
  const showGoogle = GOOGLE_SIGNIN_ON && !isInAppBrowser(navigator.userAgent);

  /**
   * Signed in: on to the next page. A new account made with Google is asked for its name first. The answer about the daily puzzle was
   * given in the form, or is asked here as well: the Log in tab, which also makes accounts with Google and Lichess, has no box for it.
   */
  const arrive = async (session: AuthSession, by: 'email' | 'google' | 'lichess', next: string) => {
    void saveArrival(session, by, supabaseConfig);
    const answer = takeAnswer();
    const [isNew, canSend] = await Promise.all([soon(isNewAccount(session, supabaseConfig), false), soon(resetIsOn(), false), accountReady()]);
    // Made with Lichess a moment ago, and now with Google and the same email: that is the same account.
    if (!isNew || (await soon(hasAnswered(), false))) return goTo(next);
    if (canSend && answer !== null) answerDailyMail(answer);
    const askMail = canSend && answer === null && by !== 'email';
    // Nothing stands between somebody who is buying Premium and the payment page.
    if (next !== '/pricing' && (by === 'google' || askMail)) {
      setAsk({ name: by === 'google' ? '' : null, mail: askMail, next });
      setBusy(false);
      setLeaving(false);
      return;
    }
    goTo(next);
  };
  /** Before leaving for Google or Lichess. */
  const beforeLeaving = () => rememberAnswer(mode === 'signup' && canMail ? wantsMail : null);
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
      if (result.ok) return void arrive(result.value, 'google', next);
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
        if (result.ok) return void arrive(result.value, 'lichess', returned.next);
        setBusy(false);
        setLeaving(false);
        setError(result.error);
      });
      return;
    }
    const problem = lichessProblem(window.location.search);
    if (problem) setError(problem);
  }, []);

  // On the way to Premium, from the buy button of the Pricing page: the form says what comes next, and nothing but the account is asked.
  // Whoever is here for another reason is not buying any more: the payment page must not open by itself later.
  const [buying] = useState(() => ((parseLichessHash(window.location.hash)?.next ?? nextPath(window.location.search)) === '/pricing' ? wantsToBuy() : null));
  useEffect(() => {
    if (!buying) forgetBuying();
  }, [buying]);

  const goNext = () => {
    setLeaving(true);
    void accountReady().then(() => goTo(nextPath(window.location.search)));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === 'signin') {
        // The loader from the start: the account card would otherwise show for a moment once the session arrives.
        setLeaving(true);
        const result = await auth.signIn(email, password);
        // An account whose email had to be confirmed first is still new here.
        if (result.ok) void arrive(result.value, 'email', nextPath(window.location.search));
        else {
          setLeaving(false);
          setError(result.error);
        }
      } else {
        if (buying) setLeaving(true);
        const result = await auth.signUp(email, password, nameFromEmail(email));
        if (result.ok && result.value.session) {
          void saveArrival(result.value.session, 'email', supabaseConfig);
          if (canMail) answerDailyMail(wantsMail);
          if (buying) goNext();
          else setAsk({ name: nameFromEmail(email), mail: false, next: nextPath(window.location.search) });
          return;
        }
        setLeaving(false);
        if (!result.ok) setError(result.error);
        else {
          rememberAnswer(canMail ? wantsMail : null);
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
  // Someone who searched their own games as a guest and wants to solve what was found.
  const [waiting] = useState(() => (nextPath(window.location.search) === '/games' ? chances(loadShownGames() ?? EMPTY_STORE).length : 0));

  // Logging in opens the account with its own results (src/sync/engine.ts): someone who has just played as a guest is told so.
  const [playedAsGuest] = useState(() => state.session === null && loadXp().total > 0);

  return (
    <AppShell username={state.name || readSavedUsername()}>
      <div className="max-w-[440px] mx-auto flex flex-col gap-5" data-testid="login">
        {leaving ? (
          <LogoLoader text="Signing you in…" />
        ) : resetToken !== null ? (
          <NewPassword
            token={resetToken}
            onDone={goNext}
            onExpired={(message) => {
              setResetToken(null);
              setForgot({ expired: message });
            }}
          />
        ) : forgot !== null ? (
          <AskForLink email={email} onEmail={setEmail} expired={forgot.expired} onBack={() => setForgot(null)} />
        ) : ask !== null && signedIn ? (
          <AskNew
            name={ask.name === '' ? state.name : ask.name}
            mail={ask.mail}
            onDone={(wanted) => {
              if (ask.mail) answerDailyMail(wanted);
              // The loader only when it takes a while: for a moment it would just flash.
              const wait = window.setTimeout(() => setLeaving(true), 400);
              void accountReady().then(() => {
                window.clearTimeout(wait);
                goTo(ask.next);
              });
            }}
          />
        ) : signedIn && !busy ? (
          // Not while an account is being made: the form stays until the next question is ready.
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
              <p role="status" data-testid="auth-notice" className={NOTICE_CLASS}>
                {notice}
              </p>
            )}
            {error && (
              <p role="alert" data-testid="auth-error" className={ERROR_CLASS}>
                {error}
              </p>
            )}
            <a href="/" className={`${PRIMARY_BUTTON_CLASS} flex items-center justify-center no-underline`}>
              Continue
            </a>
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
              <h1 className="text-xl font-bold text-white tracking-tight">{mode === 'signin' ? 'Welcome' : buying ? 'Create your account' : 'Create your free account'}</h1>
              {waiting > 0 && (
                <p data-testid="auth-waiting" className="mt-2 text-sm font-bold text-[#39ff88] leading-snug">
                  {waiting === 1 ? 'A puzzle from your games is waiting for you.' : `${waiting} puzzles from your games are waiting for you.`}
                </p>
              )}
              <p className="mt-1 text-[13px] font-medium text-white/75 leading-snug">
                {buying
                  ? buyingText(buying)
                  : mode === 'signup'
                  ? 'Your puzzles, streak and XP are saved on every device.'
                  : playedAsGuest && waiting === 0
                    ? 'You will see your account as you left it. What you played as a guest is only kept with a new account.'
                    : 'Log in to keep your results on every device and unlock more training options.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 bg-[#0d0d0d] p-1 rounded-xl border border-white/10" role="group" aria-label="Log in or sign up">
              <button type="button" data-testid="tab-signin" aria-pressed={mode === 'signin'} onClick={() => { setMode('signin'); setError(null); }} className={tabClass(mode === 'signin', 'blue')}>
                Log in
              </button>
              <button type="button" data-testid="tab-signup" aria-pressed={mode === 'signup'} onClick={() => { setMode('signup'); setError(null); setNotice(null); }} className={tabClass(mode === 'signup', 'green')}>
                Sign up
              </button>
            </div>

            <form onSubmit={submit} noValidate className="flex flex-col gap-2.5 [@media(max-height:700px)]:gap-2">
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
              <PasswordField
                id="auth-password"
                label="Password"
                value={password}
                onChange={setPassword}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                inputClass={INPUT_CLASS}
                aside={
                  mode === 'signin' && canMail ? (
                    <button
                      type="button"
                      data-testid="forgot-open"
                      onClick={() => {
                        setError(null);
                        setNotice(null);
                        setForgot({ expired: null });
                      }}
                      className="text-[13px] font-semibold text-white/75 hover:text-white underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#39ff88]"
                    >
                      Forgot password?
                    </button>
                  ) : undefined
                }
              />

              {/* Its place is kept until it is known whether the server can send emails, so that the button does not move. */}
              {mode === 'signup' && canMail !== false && (
                <div className={canMail === null ? 'invisible' : undefined}>
                  <DailyMailBox checked={wantsMail} onChange={setWantsMail} />
                </div>
              )}

              {error && (
                <p role="alert" data-testid="auth-error" className={ERROR_CLASS}>
                  {error}
                </p>
              )}
              {notice && (
                <p role="status" data-testid="auth-notice" className={NOTICE_CLASS}>
                  {notice}
                </p>
              )}

              <button type="submit" data-testid="auth-submit" disabled={busy} className={`${mode === 'signin' ? LOGIN_BUTTON_CLASS : PRIMARY_BUTTON_CLASS} mt-1 !min-h-[44px] !py-2.5`}>
                {busy ? 'Please wait…' : mode === 'signin' ? 'Log in' : 'Create account'}
              </button>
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

            {/* One click, right under the button of the form: no password to think up, and none to forget. */}
            {showGoogle && (
              <a
                href={googleStartHref(supabaseConfig.url, window.location.origin, new URLSearchParams(window.location.search).get('next') ?? '/', from)}
                onClick={beforeLeaving}
                data-testid="google-signin"
                className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2.5 no-underline !bg-white !text-[#1f1f1f] !border-white hover:!bg-white/90`}
              >
                <GoogleMark /> Continue with Google
              </a>
            )}
            <a
              href={lichessStartHref(new URLSearchParams(window.location.search).get('next') ?? '/', from)}
              onClick={beforeLeaving}
              data-testid="lichess-signin"
              className={`${SECONDARY_BUTTON_CLASS} flex items-center justify-center gap-2 no-underline`}
            >
              <svg viewBox="0 0 448 512" fill="currentColor" className="w-[18px] h-[18px] shrink-0" aria-hidden="true"><path d={PIECE_SHAPES.knight[2]} /></svg> Continue with Lichess
            </a>

            {mode === 'signin' && !buying && (
              <p className="text-xs font-medium text-white/60 leading-snug">
                A free account opens the main trainings and keeps your results on every device.
              </p>
            )}
          </div>
        )}
        {!leaving && signedIn && !busy && ask === null && state.status !== 'loading' && state.tier === 'free' && (
          <a
            href="/pricing?from=account"
            data-testid="account-get-premium"
            className="flex items-center justify-center gap-2 rounded-2xl border border-amber-300/30 bg-[#171717] px-5 py-3.5 text-sm font-bold text-amber-300 no-underline hover:bg-[#202020]"
          >
            <Crown className="w-4 h-4" aria-hidden="true" /> Get Premium
          </a>
        )}
      </div>
    </AppShell>
  );
}
