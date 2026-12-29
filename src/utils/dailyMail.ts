// The daily puzzle by email (server/dailyMail.ts), seen from the page: the answer given in the form that makes an account, turning it
// on and off, and telling the server that the player is here.
import { auth, authHeaders } from '../auth';
import { currentLang } from '../i18n';
import { loadDailyResult, puzzleDay } from './daily';
import { PROGRESS_EVENT } from './xp';

/** on or off; new: this account was never asked; closed: the server cannot send emails, or cannot be reached. */
export type MailState = 'on' | 'off' | 'new' | 'closed';

const KEPT_KEY = 'ctg_daily_mail_v1';
/** How often the server hears that the player is here. */
const TELL_MS = 12 * 3_600_000;
const RETRY_MS = 5 * 60_000;

/** What the server said last, in this browser. */
interface Kept {
  user: string;
  state: MailState;
  /** When it said so, ms. */
  at: number;
  /** The last solved daily puzzle it has heard of. */
  solved: string;
  /** An answer that has not reached the server yet. */
  wanted?: boolean;
}

function readKept(user: string): Kept | null {
  try {
    const kept = JSON.parse(localStorage.getItem(KEPT_KEY) ?? 'null') as Kept | null;
    return kept?.user === user ? kept : null;
  } catch {
    return null;
  }
}

function keep(kept: Kept): void {
  try {
    localStorage.setItem(KEPT_KEY, JSON.stringify(kept));
  } catch {
    // storage blocked: the server is simply told more often
  }
}

const userNow = () => auth.getState().session?.userId ?? null;
/** A sign-in that has just run out is renewed in a moment, and `look` comes again then. */
const isValid = () => (auth.getState().session?.expiresAt ?? 0) * 1000 > Date.now();

/** Today's puzzle, when it is solved: it is not sent any more. */
function solvedToday(): string {
  const today = puzzleDay();
  return loadDailyResult(today) === 'solved' ? today : '';
}

let failedAt = 0;

/** Says that the player is here, with the answer `on` (or one the server has not heard yet). */
async function tell(on?: boolean): Promise<MailState> {
  const user = userNow();
  if (!user) return 'closed';
  const solved = solvedToday();
  const before = readKept(user);
  const wanted = on ?? before?.wanted;
  if (wanted !== undefined) keep({ user, state: before?.state ?? 'new', at: 0, solved: '', wanted });
  try {
    const res = await fetch('/api/daily-mail', {
      method: 'POST',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang: currentLang, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, solved, ...(wanted === undefined ? {} : { on: wanted }) }),
      keepalive: true,
    });
    if (!res.ok) throw new Error(String(res.status));
    const { state } = (await res.json()) as { state: MailState };
    keep({ user, state, at: Date.now(), solved });
    return state;
  } catch {
    failedAt = Date.now();
    return 'closed';
  }
}

let last: Promise<unknown> = Promise.resolve();
let waiting = 0;

/** One after the other, so that an answer is never overtaken by an older word. */
function say(on?: boolean): Promise<MailState> {
  waiting++;
  const said = last.then(() => tell(on)).finally(() => waiting--);
  last = said;
  return said;
}

/** Turns it on or off; false when the server could not do it. */
export async function setDailyMail(on: boolean): Promise<boolean> {
  const done = (await say(on)) === (on ? 'on' : 'off');
  const user = userNow();
  const kept = user && readKept(user);
  // Pressed by hand and seen to fail: it is pressed again, not done later behind the back.
  if (!done && kept) keep({ ...kept, wanted: undefined });
  return done;
}

/** How it stands for the player who is signed in. */
export async function dailyMailState(): Promise<MailState> {
  await last;
  const user = userNow();
  if (!user) return 'closed';
  const kept = readKept(user);
  return kept && kept.wanted === undefined && Date.now() - kept.at < TELL_MS ? kept.state : say();
}

/** Call once: tells the server about twice a day that the player is here, and at once when today's puzzle is solved. */
export function watchDailyMail(): void {
  const look = () => {
    const user = userNow();
    if (!user || !isValid() || waiting > 0 || Date.now() - failedAt < RETRY_MS) return;
    const kept = readKept(user);
    const solved = solvedToday();
    const told = kept !== null && kept.wanted === undefined && Date.now() - kept.at < TELL_MS && (kept.state !== 'on' || !solved || kept.solved === solved);
    if (!told) void say();
  };
  auth.subscribe(look);
  window.addEventListener(PROGRESS_EVENT, look);
  look();
}

// ---- The form that makes an account ----

/** The answer of the form, until the account is there: signing up with Google or Lichess leaves the site and comes back. */
const ANSWER_KEY = 'ctg_daily_mail_answer_v1';

export function rememberAnswer(wanted: boolean | null): void {
  try {
    if (wanted === null) localStorage.removeItem(ANSWER_KEY);
    else localStorage.setItem(ANSWER_KEY, wanted ? 'on' : 'off');
  } catch {
    // storage blocked: the account is asked under the daily puzzle
  }
}

/** The answer given before the account was made, or null when there was none. It is taken only once. */
export function takeAnswer(): boolean | null {
  try {
    const answer = localStorage.getItem(ANSWER_KEY);
    localStorage.removeItem(ANSWER_KEY);
    return answer === null ? null : answer === 'on';
  } catch {
    return null;
  }
}

/** The new account answers. Should the server not hear it now, it is told again later (watchDailyMail). */
export function answerDailyMail(wanted: boolean): void {
  const user = userNow();
  if (user) keep({ user, state: 'new', at: 0, solved: '', wanted });
  void say(wanted);
}

// ---- Opened from an email ----

/**
 * The link of an email carries a signed mark behind the # (#mail=...): the server then knows that this player still comes, also in a
 * browser where nobody is signed in. It is taken out of the address, so it is not shared with it.
 */
export function noteMailVisit(): void {
  const mark = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('mail');
  if (!mark) return;
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  const [u, t] = mark.split('.');
  void fetch(`/api/daily-mail/opened?${new URLSearchParams({ u: u ?? '', t: t ?? '' })}`, { method: 'POST' }).catch(() => undefined);
}
