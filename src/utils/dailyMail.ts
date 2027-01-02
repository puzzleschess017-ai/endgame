// The daily puzzle by email (server/dailyMail.ts), seen from the page: the answer given in the form that makes an account or at the end
// of the daily puzzle and of the free puzzles of the day (RemindByEmail), and telling the server that the player is here.
import { auth, authHeaders } from '../auth';
import { currentLang } from '../i18n';
import { loadDailyResult, puzzleDay } from './daily';
import { PROGRESS_EVENT } from './xp';

/** on or off; new: this account was never asked; closed: the server cannot send emails. */
export type MailState = 'on' | 'off' | 'new' | 'closed';

const KEPT_KEY = 'ctg_daily_mail_v1';
/** The server has said something new. */
const KEPT_EVENT = 'ctg-daily-mail';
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
  window.dispatchEvent(new Event(KEPT_EVENT));
}

const userNow = () => auth.getState().session?.userId ?? null;
/** A sign-in that has just run out is renewed in a moment, and `look` comes again then. */
const isValid = () => (auth.getState().session?.expiresAt ?? 0) * 1000 > Date.now();

/** What the server said last about the signed-in account; null: nothing yet. An answer that is still on its way counts as heard. */
export function dailyMailState(): MailState | null {
  const user = userNow();
  const kept = user ? readKept(user) : null;
  if (!kept) return null;
  return kept.wanted === undefined ? kept.state : kept.wanted ? 'on' : 'off';
}

/** Calls `run` whenever dailyMailState() may have changed. Returns how to stop. */
export function onDailyMailState(run: () => void): () => void {
  const stop = auth.subscribe(run);
  window.addEventListener(KEPT_EVENT, run);
  return () => {
    stop();
    window.removeEventListener(KEPT_EVENT, run);
  };
}

/** Today's puzzle, when it is solved: it is not sent any more. */
function solvedToday(): string {
  const today = puzzleDay();
  return loadDailyResult(today) === 'solved' ? today : '';
}

let failedAt = 0;

/** Says that the player is here, with the answer `on` (or one the server has not heard yet). */
async function tell(on?: boolean): Promise<void> {
  const user = userNow();
  if (!user) return;
  const solved = solvedToday();
  const wanted = on ?? readKept(user)?.wanted;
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
  } catch {
    failedAt = Date.now();
    if (wanted !== undefined) keep({ user, state: 'new', at: 0, solved: '', wanted });
  }
}

let last: Promise<void> = Promise.resolve();
let waiting = 0;

/** One after the other, so that the answer of a new account is never overtaken by an older word. */
function say(on?: boolean): void {
  waiting++;
  last = last.then(() => tell(on)).finally(() => void waiting--);
}

/** Call once. While it is on, the server hears about twice a day that the player is here, and at once when today's puzzle is solved. */
export function watchDailyMail(): void {
  const look = () => {
    const user = userNow();
    if (!user || !isValid() || waiting > 0 || Date.now() - failedAt < RETRY_MS) return;
    const kept = readKept(user);
    // Off, or never asked: it stays so, there is nothing more to tell.
    if (kept && kept.wanted === undefined && (kept.state === 'off' || kept.state === 'new')) return;
    const solved = solvedToday();
    if (!kept || kept.wanted !== undefined || Date.now() - kept.at > TELL_MS || (kept.state === 'on' && solved && kept.solved !== solved)) say();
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
    // storage blocked: the new account is asked on the next screen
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

/** Whether the account that has just signed in has answered before: then it is not new, however short a time ago it was made. */
export async function hasAnswered(): Promise<boolean> {
  await last;
  const user = userNow();
  const state = user ? readKept(user)?.state : undefined;
  return state === 'on' || state === 'off';
}

/** The player answers. Should the server not hear it now, it is told again later (watchDailyMail). */
export const answerDailyMail = (wanted: boolean): void => say(wanted);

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
