// "Forgot password?": a link by email to choose a new password.
//
//   1. the login page sends the address to POST /api/auth/reset
//   2. the server asks Supabase for a one-time recovery token and sends the link with Resend (https://resend.com). Supabase
//      does not send it itself: without a mail server of ours it only writes to the people of the project
//   3. the link opens /login#reset=<token>, where the page trades the token for a session and saves the new password
// The answer is the same whether an account with that address exists or not.
// Needs SUPABASE_SERVICE_ROLE_KEY (the same one the payment webhook uses) and RESEND_API_KEY; without them the login page does
// not show "Forgot password?".
import { translator } from './i18n.ts';
import type { SiteLang } from '../src/i18n/paths.ts';

export interface ResetSettings {
  supabaseUrl: string;
  serviceKey: string;
  mailKey: string;
  /** Who the email comes from. The domain has to be verified at Resend. */
  from: string;
  siteUrl: string;
}

type Env = Record<string, string | undefined>;

const clean = (value: string | undefined) => (value ?? '').trim();

/** What the visitor reads when the link could not be sent. */
export const RESET_FAILED = 'The email could not be sent. Please try again later.';

export const DEFAULT_MAIL_FROM = 'Chess Tactics Guide <no-reply@chesstacticsguide.com>';

/** On only when both keys are there. */
export function loadResetSettings(env: Env, siteUrl: string, supabaseUrl: string): ResetSettings | null {
  const serviceKey = clean(env.SUPABASE_SERVICE_ROLE_KEY);
  const mailKey = clean(env.RESEND_API_KEY);
  if (!serviceKey || !mailKey) return null;
  return { supabaseUrl: supabaseUrl.replace(/\/+$/, ''), serviceKey, mailKey, from: clean(env.MAIL_FROM) || DEFAULT_MAIL_FROM, siteUrl: siteUrl.replace(/\/+$/, '') };
}

/** The address as Supabase keeps it, or null when it is not one. */
export function cleanEmail(value: unknown): string | null {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return email.length <= 254 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email) ? email : null;
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** One email a minute and five a day to one address; ten an hour for one visitor (a school or a family shares an address). */
const LIMITS = { email: [{ most: 1, within: MINUTE }, { most: 5, within: DAY }], visitor: [{ most: 10, within: 60 * MINUTE }] };

/** Remembers in memory who asked and when: true when this one may go through (and is counted). */
export function createResetLimiter(now: () => number = Date.now) {
  const asked = new Map<string, number[]>();
  const allows = (key: string, limits: { most: number; within: number }[]) => {
    const at = now();
    const times = (asked.get(key) ?? []).filter((time) => at - time < DAY);
    return limits.every(({ most, within }) => times.filter((time) => at - time < within).length < most);
  };
  const count = (key: string) => {
    const at = now();
    asked.set(key, [...(asked.get(key) ?? []).filter((time) => at - time < DAY), at]);
    // Never grows without end: the oldest askers are forgotten first.
    if (asked.size > 5000) asked.delete(asked.keys().next().value!);
  };
  return (email: string, visitor: string): boolean => {
    if (!allows(`email:${email}`, LIMITS.email) || !allows(`visitor:${visitor}`, LIMITS.visitor)) return false;
    count(`email:${email}`);
    count(`visitor:${visitor}`);
    return true;
  };
}

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The email in the language of the page it was asked from (English where a sentence has no translation). */
export function resetEmail(lang: SiteLang, link: string, siteUrl: string): { subject: string; html: string; text: string } {
  const translate = translator(lang);
  const t = (text: string) => translate(text) ?? text;
  const title = t('Choose a new password');
  const why = t('Someone asked for a new password for your account on Chess Tactics Guide. If it was you, press the button and choose it.');
  const once = t('The link works once and only for a short time. If the button does not work, copy this address into your browser:');
  const ignore = t('If you did not ask for it, do nothing: your password stays as it is.');
  const p = 'margin:0 0 16px;font-size:16px;line-height:1.5;color:#3a3f47';
  const small = 'margin:0 0 12px;font-size:13px;line-height:1.5;color:#6b717b';
  const html = `<!doctype html>
<html lang="${lang}" dir="${lang === 'fa' ? 'rtl' : 'ltr'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#eef0f3;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0f3"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:14px"><tr><td style="padding:28px">
<img src="${escapeHtml(siteUrl)}/icon-192.png" width="52" height="52" alt="Chess Tactics Guide" style="display:block;border:0;border-radius:12px;margin:0 0 20px">
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#0d0d0d">${escapeHtml(title)}</h1>
<p style="${p}">${escapeHtml(why)}</p>
<p style="margin:0 0 24px"><a href="${escapeHtml(link)}" style="display:inline-block;background:#39ff88;color:#0d0d0d;font-size:16px;font-weight:bold;text-decoration:none;padding:14px 24px;border-radius:10px">${escapeHtml(title)}</a></p>
<p style="${small}">${escapeHtml(once)}</p>
<p style="${small};word-break:break-all" dir="ltr"><a href="${escapeHtml(link)}" style="color:#1a6b3f">${escapeHtml(link)}</a></p>
<p style="${small};margin-bottom:0">${escapeHtml(ignore)}</p>
</td></tr></table>
</td></tr></table>
</body>
</html>`;
  return { subject: title, html, text: [title, why, link, once.replace(/:$/, '.'), ignore, 'Chess Tactics Guide', siteUrl].join('\n\n') };
}

const TIMEOUT_MS = 10_000;

/** sent: the email is on its way; unknown: nobody has an account with this address; failed: Supabase or Resend did not do it. */
export type ResetOutcome = 'sent' | 'unknown' | 'failed';

export async function sendPasswordReset(email: string, lang: SiteLang, settings: ResetSettings, fetchImpl: typeof fetch = fetch): Promise<ResetOutcome> {
  try {
    const made = await fetchImpl(`${settings.supabaseUrl}/auth/v1/admin/generate_link`, {
      method: 'POST',
      headers: { apikey: settings.serviceKey, Authorization: `Bearer ${settings.serviceKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'recovery', email }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = (await made.json().catch(() => null)) as { hashed_token?: unknown; properties?: { hashed_token?: unknown }; error_code?: unknown } | null;
    if (!made.ok) {
      if (made.status === 404 || body?.error_code === 'user_not_found') return 'unknown';
      console.error(`[reset] no recovery token: ${made.status} ${String(body?.error_code ?? '')}`);
      return 'failed';
    }
    const token = body?.hashed_token ?? body?.properties?.hashed_token;
    if (typeof token !== 'string' || !token) return 'failed';
    // After the #, so the one-time token is never sent to a server or written in a log.
    const link = `${settings.siteUrl}/login#reset=${encodeURIComponent(token)}`;
    const sent = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${settings.mailKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: settings.from, to: [email], ...resetEmail(lang, link, settings.siteUrl) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (sent.ok) return 'sent';
    const why = (await sent.json().catch(() => null)) as { name?: unknown; message?: unknown } | null;
    console.error(`[reset] the email was not sent: ${sent.status} ${String(why?.name ?? '')} ${String(why?.message ?? '')}`.trim());
    return 'failed';
  } catch (err) {
    console.error('[reset] failed:', err instanceof Error ? err.message : err);
    return 'failed';
  }
}
