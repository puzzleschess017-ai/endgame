// The daily puzzle by email: every morning, to everybody who wants it.
//
//   1. "Email me the daily puzzle" is ticked in the form that makes an account (src/pages/LoginPage.tsx). Whoever does not want it takes
//      the tick away; nothing more is asked on the site after that
//   2. the answer is kept with the account in Supabase (`ctg_daily_mail` in its app_metadata), which only the server can write: no
//      table is needed. Beside it stand the language, the time zone and when the player was last here, which the page tells about
//      twice a day (src/utils/dailyMail.ts)
//   3. twice an hour the server looks who gets it now: once a day, from 9 in the morning where the player lives, but not when today's
//      puzzle is solved already, and not to somebody who has not been here for a month (it goes on with the next visit)
//   4. every email has a link that turns them off (src/pages/UnsubscribePage.tsx). It is signed, so nobody can turn off somebody else's
// Needs the two keys of the password email (server/passwordReset.ts). Without them nobody is asked and nothing is sent.
import crypto from 'node:crypto';
import fs from 'node:fs';
import { DATE_LOCALES, isLocalizedLang, localizedPath, type SiteLang } from '../src/i18n/paths.ts';
import { solvePuzzle } from '../src/utils/dailyArchive.ts';
import { boardPng } from './boardImage.ts';
import { dayKey } from './daily.ts';
import { translator } from './i18n.ts';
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
  return { state: 'on', mail: { lang: cleanLang(kept.lang), tz: cleanZone(kept.tz), seen: kept.seen, day: cleanDay(kept.day), solved: cleanDay(kept.solved) } };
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

// ---- The email ----

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A picture inside the email, shown by its content_id. An address of the site instead would show nothing while the server sleeps. */
interface Picture {
  filename: string;
  content: string;
  content_id: string;
  content_type: 'image/png';
}

const picture = (name: string, png: Buffer): Picture => ({ filename: `${name}.png`, content: png.toString('base64'), content_id: name, content_type: 'image/png' });

export interface Email {
  subject: string;
  html: string;
  text: string;
  attachments: Picture[];
}

export interface EmailParts {
  lang: SiteLang;
  siteUrl: string;
  day: string;
  puzzle: { fen: string; moves: string };
  /** Goes behind the # of the link: tells the site that this player was here, also in a browser where nobody is signed in. */
  mark: string;
  /** Turns it off. */
  offUrl: string;
}

export function dailyEmail({ lang, siteUrl, day, puzzle, mark, offUrl }: EmailParts): Email {
  const translate = translator(lang);
  const t = (text: string) => translate(text) ?? text;
  const moves = puzzle.moves.trim().split(/\s+/);
  // The position as the player sees it, after the move of the opponent.
  const { fen, side } = solvePuzzle(puzzle.fen, moves);
  const date = new Date(`${day}T12:00:00Z`).toLocaleDateString(DATE_LOCALES[lang], { day: 'numeric', month: 'long', timeZone: 'UTC' });
  // The day stands in it, so that mail programs do not put the emails of a week together as one conversation.
  const subject = t('Daily puzzle, {date}: mate in 2').replace('{date}', date);
  const title = t('Mate in 2');
  const task = t(side === 'White' ? 'White to play. Can you find the mate?' : 'Black to play. Can you find the mate?');
  const button = t('Solve it');
  const why = t('You get the daily puzzle with your account on Chess Tactics Guide.');
  const off = t('Do not send me any more');
  // The address of the day: today it opens the daily puzzle, later the same puzzle in the archive (server.ts).
  const link = `${siteUrl}${localizedPath(lang, '/daily')}/${day}?utm_source=daily-mail&utm_medium=email#mail=${mark}`;
  const board = boardPng({ fen, last: moves[0].slice(0, 4), flipped: side === 'Black' });
  const logo = fs.readFileSync(new URL('../public/favicon-96.png', import.meta.url));

  const html = `<!doctype html>
<html lang="${lang}" dir="${lang === 'fa' ? 'rtl' : 'ltr'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#eef0f3;font-family:Arial,Helvetica,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(task)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0f3"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:14px"><tr><td style="padding:26px 24px">
<img src="cid:logo" width="44" height="44" alt="Chess Tactics Guide" style="display:block;border:0;border-radius:10px;margin:0 0 18px">
<h1 style="margin:0 0 8px;font-size:23px;line-height:1.3;color:#0d0d0d">${escapeHtml(title)}</h1>
<p style="margin:0 0 18px;font-size:16px;line-height:1.5;color:#3a3f47">${escapeHtml(task)}</p>
<a href="${escapeHtml(link)}" style="display:block;margin:0 0 20px"><img src="cid:board" width="432" alt="${escapeHtml(`${title}. ${task}`)}" style="display:block;width:100%;max-width:432px;height:auto;border:0;border-radius:8px;margin:0 auto"></a>
<p style="margin:0 0 22px;text-align:center"><a href="${escapeHtml(link)}" style="display:inline-block;background:#39ff88;color:#0d0d0d;font-size:17px;font-weight:bold;text-decoration:none;padding:15px 40px;border-radius:10px">${escapeHtml(button)}</a></p>
<p style="margin:0;padding-top:16px;border-top:1px solid #e3e6ea;font-size:13px;line-height:1.6;color:#6b717b;text-align:center">${escapeHtml(why)} <a href="${escapeHtml(offUrl)}" style="color:#1a6b3f;white-space:nowrap">${escapeHtml(off)}</a></p>
</td></tr></table>
</td></tr></table>
</body>
</html>`;
  return { subject, html, text: [title, task, link, why, `${off}: ${offUrl}`].join('\n\n'), attachments: [picture('logo', logo), picture('board', board)] };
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
  const read = async (userId: string) => keptBy(await ask(`/${userId}`));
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

  /** sent: Resend has it, or will never take it (a bad address). stop: it takes nothing now, so the rest waits for the next run. */
  async function send({ id, email, mail }: Reader, day: string, puzzle: { fen: string; moves: string }): Promise<'sent' | 'stop'> {
    const off = `u=${id}&t=${signFor('off', id, serviceKey)}`;
    const parts = { lang: mail.lang, siteUrl, day, puzzle, mark: `${id}.${signFor('mark', id, serviceKey)}`, offUrl: `${siteUrl}/unsubscribe?lang=${mail.lang}#${off}` };
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${settings.mailKey}`,
        'Content-Type': 'application/json',
        // Should two servers run at the same moment (during a deploy), Resend sends it once.
        'Idempotency-Key': `daily-${id}-${day}`,
      },
      body: JSON.stringify({
        from: settings.from,
        to: [email],
        ...dailyEmail(parts),
        // The "Unsubscribe" button of Gmail and others.
        headers: { 'List-Unsubscribe': `<${siteUrl}/api/daily-mail/off?${off}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.ok) return 'sent';
    console.error(`[daily mail] not sent: ${res.status}`);
    // 409: this very email has gone out already.
    return [400, 409, 422].includes(res.status) ? 'sent' : 'stop';
  }

  let running = false;
  let ranAt = 0;

  return {
    /** What the page of a signed-in player says: that the player is here, and with `on` also whether it is wanted. */
    async tell(userId: string, body: Record<string, unknown>): Promise<MailState> {
      if (!USER_ID.test(userId)) return 'new';
      const kept = await read(userId);
      if (body.on === false) {
        if (kept.state !== 'off') await write(userId, null);
        return 'off';
      }
      if (body.on !== true && kept.state !== 'on') return kept.state;
      const tz = cleanZone(body.tz);
      const solved = cleanDay(body.solved);
      const old = kept.mail;
      await write(userId, { lang: cleanLang(body.lang), tz, seen: now(), day: old?.day ?? dayOfStart(tz, now()), solved: solved || (old?.solved ?? '') });
      return 'on';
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
