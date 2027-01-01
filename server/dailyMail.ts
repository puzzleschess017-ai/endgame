// The emails to a player: thanks for signing up, once, and the daily puzzle every morning, to everybody who wants it.
//
//   1. "Email me the daily puzzle" is ticked in the form that makes an account (src/pages/LoginPage.tsx); with the answer the thanks go
//      out, whatever it was. "Remind me by email" at the end of the free puzzles of the day (Mate in 2) turns it on too
//   2. the answer is kept with the account in Supabase (`ctg_daily_mail` in its app_metadata), which only the server can write: no
//      table is needed. Beside it stand the language, the time zone and when the player was last here, which the page tells about
//      twice a day (src/utils/dailyMail.ts)
//   3. twice an hour the server looks who gets it now: once a day, from 9 in the morning where the player lives, but not when today's
//      puzzle is solved already, and not to somebody who has not been here for a month (it goes on with the next visit)
//   4. every email has a link that turns them off (src/pages/UnsubscribePage.tsx). It is signed, so nobody can turn off somebody else's
// Needs the two keys of the password email (server/passwordReset.ts). Without them nobody is asked and nothing is sent.
import crypto from 'node:crypto';
import { isLocalizedLang, type SiteLang } from '../src/i18n/paths.ts';
import { ACCESS } from '../src/utils/access.ts';
import { dayKey } from './daily.ts';
import { dailyEmail, welcomeEmail, type Email } from './emails.ts';
import type { ResetSettings } from './passwordReset.ts';

/** The key in the app_metadata of an account. */
export const DAILY_MAIL_KEY = 'ctg_daily_mail';

export interface DailyMail {
  lang: SiteLang;
  /** The time zone of the browser. */
  tz: string;
  /** When the player was last here, ms. */
  seen: number;
  /** The day of the last puzzle that was sent, or the day it was turned on ("2026-12-30"). */
  day: string;
  /** The last daily puzzle the player solved on the site. */
  solved: string;
  /** Had Premium at the last visit: it has no free puzzles of the day to come back for. */
  premium?: true;
}

/** new: this account was never asked. */
export type MailState = 'on' | 'off' | 'new';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** The hours of the day, where the player lives, in which it is sent. */
const [FROM, TO] = [9, 21];
/** Somebody who has not been here for this long gets no more, until the next visit. */
const GONE_AFTER = 30 * DAY;
/** Resend sends 100 emails a day for free; the rest is for the password emails. */
export const MOST_A_DAY = 90;
const TIMEOUT_MS = 10_000;
const USER_ID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const A_DAY = /^\d{4}-\d{2}-\d{2}$/;

// ---- What is kept with the account ----

function cleanZone(value: unknown): string {
  try {
    return new Intl.DateTimeFormat('en-GB', { timeZone: String(value).slice(0, 60) }).resolvedOptions().timeZone;
  } catch {
    return 'UTC';
  }
}

const cleanLang = (value: unknown): SiteLang => (typeof value === 'string' && isLocalizedLang(value) ? value : 'en');
const cleanDay = (value: unknown): string => (typeof value === 'string' && A_DAY.test(value) ? value : '');

export function parseDailyMail(value: unknown): { state: MailState; mail: DailyMail | null } {
  const kept = value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
  if (!kept) return { state: 'new', mail: null };
  if (kept.on !== true || typeof kept.seen !== 'number' || !cleanDay(kept.day)) return { state: 'off', mail: null };
  return { state: 'on', mail: { lang: cleanLang(kept.lang), tz: cleanZone(kept.tz), seen: kept.seen, day: cleanDay(kept.day), solved: cleanDay(kept.solved), ...(kept.premium === true ? { premium: true as const } : {}) } };
}

// ---- When ----

/** The day and the hour on the clock of the player. */
function clock(tz: string, now: number): { day: string; hour: number } {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { day: `${part('year')}-${part('month')}-${part('day')}`, hour: Number(part('hour')) };
}

/**
 * The day whose puzzle this player gets now, or null. A new puzzle comes at midnight UTC: it is sent on the day it is for, on both
 * clocks, so far in the east it waits for a new puzzle (Sydney: 11 o'clock).
 */
export function dueDay(mail: DailyMail, now: number): string | null {
  const day = dayKey(new Date(now));
  const here = clock(mail.tz, now);
  if (here.day !== day || here.hour < FROM || here.hour >= TO) return null;
  return mail.day >= day || mail.solved === day || now - mail.seen > GONE_AFTER ? null : day;
}

/** Turned on now: the first one comes on the next morning. */
function dayOfStart(tz: string, now: number): string {
  return [dayKey(new Date(now)), clock(tz, now).day].sort()[0];
}

// ---- The accounts and the sending ----

/** off: turns the emails off; mark: says that the player was here. Only the server can make them for an account. */
export function signFor(what: 'off' | 'mark', userId: string, serviceKey: string): string {
  return crypto.createHmac('sha256', serviceKey).update(`${DAILY_MAIL_KEY}:${what}:${userId.toLowerCase()}`).digest('base64url').slice(0, 32);
}

function isSigned(what: 'off' | 'mark', userId: unknown, token: unknown, serviceKey: string): userId is string {
  if (typeof userId !== 'string' || typeof token !== 'string' || !USER_ID.test(userId)) return false;
  const right = Buffer.from(signFor(what, userId, serviceKey));
  const given = Buffer.from(token);
  return right.length === given.length && crypto.timingSafeEqual(right, given);
}

export interface DailyMailParts {
  settings: ResetSettings;
  /** The daily puzzle of a day. */
  puzzleOf: (day: string) => { fen: string; moves: string } | null;
  /** How many go out in a day (DAILY_MAIL_LIMIT, for a paid plan of Resend). */
  limit?: number;
  fetchImpl?: typeof fetch;
  now?: () => number;
  pause?: (ms: number) => Promise<void>;
}

interface Reader {
  id: string;
  email: string;
  mail: DailyMail;
}

export function createDailyMails({ settings, puzzleOf, limit = MOST_A_DAY, fetchImpl = fetch, now = Date.now, pause = (ms) => new Promise((done) => setTimeout(done, ms)) }: DailyMailParts) {
  const { supabaseUrl, serviceKey, siteUrl } = settings;
  // A legacy service role key is a JWT and is also sent as the bearer token; a new "sb_secret_..." key only goes in apikey.
  const headers: Record<string, string> = { apikey: serviceKey, 'Content-Type': 'application/json', ...(serviceKey.startsWith('eyJ') ? { Authorization: `Bearer ${serviceKey}` } : {}) };

  async function ask(path: string, init: { method?: string; body?: unknown } = {}): Promise<Record<string, unknown>> {
    const method = init.method ?? 'GET';
    const res = await fetchImpl(`${supabaseUrl}/auth/v1/admin/users${path}`, {
      method,
      headers,
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Supabase answered ${res.status} for ${method} users${path.startsWith('/') ? '/:id' : ''}`);
    return ((await res.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  }

  const keptBy = (user: Record<string, unknown>) => parseDailyMail((user.app_metadata as Record<string, unknown> | undefined)?.[DAILY_MAIL_KEY]);
  const read = async (userId: string) => {
    const user = await ask(`/${userId}`);
    return { ...keptBy(user), email: typeof user.email === 'string' ? user.email : '', made: Date.parse(String(user.created_at)) };
  };
  /** Supabase changes only the keys it is given: the rest of the app_metadata (the subscription) stays as it is. */
  const write = (userId: string, mail: DailyMail | null) => ask(`/${userId}`, { method: 'PUT', body: { app_metadata: { [DAILY_MAIL_KEY]: mail ? { on: true, ...mail } : { on: false } } } });

  /** Everybody who wants it. */
  async function readers(): Promise<Reader[]> {
    const list: Reader[] = [];
    for (let page = 1; page <= 200; page++) {
      const { users } = (await ask(`?page=${page}&per_page=200`)) as { users?: Record<string, unknown>[] };
      for (const user of users ?? []) {
        const { mail } = keptBy(user);
        if (mail && typeof user.id === 'string' && USER_ID.test(user.id) && typeof user.email === 'string' && user.email) list.push({ id: user.id, email: user.email, mail });
      }
      // Supabase may give fewer on a page than asked for, but never fewer than 50 while there are more.
      if ((users ?? []).length < 50) break;
    }
    return list;
  }

  /** What the links of an email to this player are made of. */
  const linksOf = (id: string, lang: SiteLang) => ({
    lang,
    siteUrl,
    mark: `${id}.${signFor('mark', id, serviceKey)}`,
    offUrl: `${siteUrl}/unsubscribe?lang=${lang}#u=${id}&t=${signFor('off', id, serviceKey)}`,
  });

  /** Gives an email to Resend and says what it answered. `key`: given twice, the same one goes out once. */
  async function deliver(id: string, to: string, key: string, email: Email, daily: boolean): Promise<Response> {
    // The "Unsubscribe" button of Gmail and others.
    const off = { 'List-Unsubscribe': `<${siteUrl}/api/daily-mail/off?u=${id}&t=${signFor('off', id, serviceKey)}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' };
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${settings.mailKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify({ from: settings.from, to: [to], ...email, ...(daily ? { headers: off } : {}) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) console.error(`[mail] ${key.split('-')[0]} not sent: ${res.status}`);
    return res;
  }

  /** sent: Resend has it, or will never take it (a bad address). stop: it takes nothing now, so the rest waits for the next run. */
  async function send({ id, email, mail }: Reader, day: string, puzzle: { fen: string; moves: string }): Promise<'sent' | 'stop'> {
    // Should two servers run at the same moment (during a deploy), Resend sends it once; 409: this very email has gone out already.
    const mates = mail.premium ? undefined : ACCESS.free.mate2.most;
    const res = await deliver(id, email, `daily-${id}-${day}`, dailyEmail({ ...linksOf(id, mail.lang), day, puzzle, mates }), true);
    return res.ok || [400, 409, 422].includes(res.status) ? 'sent' : 'stop';
  }

  let thanked: number[] = [];

  /** The thanks for signing up. It is not tried again: it only makes sense at that moment. */
  async function thank(id: string, email: string, parts: { lang: SiteLang; daily: boolean; solved: boolean }): Promise<void> {
    // Should somebody make accounts by the hundred, there are still emails left for the others.
    thanked = thanked.filter((at) => now() - at < DAY);
    if (!email || thanked.length >= limit / 2) return;
    thanked.push(now());
    try {
      await deliver(id, email, `welcome-${id}`, welcomeEmail({ ...linksOf(id, parts.lang), ...parts }), parts.daily);
    } catch (err) {
      console.error('[mail] welcome not sent:', err instanceof Error ? err.message : err);
    }
  }

  let running = false;
  let ranAt = 0;

  return {
    /** What the page of a signed-in player says: that the player is here, and with `on` (an answer) also whether it is wanted. */
    async tell(userId: string, body: Record<string, unknown>, premium = false): Promise<MailState> {
      if (!USER_ID.test(userId)) return 'new';
      const kept = await read(userId);
      const on = typeof body.on === 'boolean' ? body.on : kept.state === 'on';
      if (typeof body.on !== 'boolean' && !on) return kept.state;
      const [lang, tz, solved, old] = [cleanLang(body.lang), cleanZone(body.tz), cleanDay(body.solved), kept.mail];
      if (on) await write(userId, { lang, tz, seen: now(), day: old?.day ?? dayOfStart(tz, now()), solved: solved || (old?.solved ?? ''), ...(premium ? { premium } : {}) });
      else if (kept.state !== 'off') await write(userId, null);
      // The first answer of an account comes when it is made. An older one, never asked before, is not thanked for signing up.
      if (kept.state === 'new' && !(now() - kept.made > DAY)) await thank(userId, kept.email, { lang, daily: on, solved: solved === dayKey(new Date(now())) });
      return on ? 'on' : 'off';
    },

    /** From the link in an email. False when the link is not one of ours. */
    async off(userId: unknown, token: unknown): Promise<boolean> {
      if (!isSigned('off', userId, token, serviceKey)) return false;
      await write(userId, null);
      return true;
    },

    /** The puzzle was opened from an email. */
    async opened(userId: unknown, token: unknown): Promise<boolean> {
      if (!isSigned('mark', userId, token, serviceKey)) return false;
      const { mail } = await read(userId);
      if (mail && now() - mail.seen > HOUR) await write(userId, { ...mail, seen: now() });
      return true;
    },

    /** Sends what is due. At most once in five minutes, however often it is asked. */
    async run(): Promise<number> {
      if (running || now() - ranAt < 5 * 60_000) return 0;
      running = true;
      ranAt = now();
      let sent = 0;
      try {
        const everybody = await readers();
        const today = dayKey(new Date(now()));
        let room = limit - everybody.filter(({ mail }) => mail.day === today).length;
        // Should there be more readers than emails in a day, those who were here last come first.
        const due = everybody.filter(({ mail }) => dueDay(mail, now())).sort((a, b) => b.mail.seen - a.mail.seen);
        for (const reader of due) {
          if (room <= 0) break;
          // Read again: the player may have turned it off, or solved today's, since the list was made.
          const { mail } = await read(reader.id);
          const day = mail && dueDay(mail, now());
          const puzzle = day && puzzleOf(day);
          if (!puzzle) continue;
          if ((await send({ ...reader, mail }, day, puzzle)) === 'stop') break;
          // Turned off while it was being sent: it stays off.
          const after = (await read(reader.id)).mail;
          if (after) await write(reader.id, { ...after, day });
          sent++;
          room--;
          // Resend takes a few requests a second.
          await pause(600);
        }
        if (sent > 0) console.log(`[daily mail] ${sent} sent`);
      } catch (err) {
        console.error('[daily mail] failed:', err instanceof Error ? err.message : err);
      } finally {
        running = false;
      }
      return sent;
    },
  };
}
