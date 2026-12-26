import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cleanEmail, createResetLimiter, DEFAULT_MAIL_FROM, loadResetSettings, resetEmail, sendPasswordReset } from './passwordReset.ts';
import { LOCALIZED_LANGS } from '../src/i18n/paths.ts';

const SITE = 'https://www.chesstacticsguide.com';
const settings = loadResetSettings({ SUPABASE_SERVICE_ROLE_KEY: 'service', RESEND_API_KEY: 'mail' }, `${SITE}/`, 'https://db.example/')!;

interface Sent {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

/** A Supabase and a Resend that answer what they are told, and remember what was asked. */
function fake(answers: { link?: [number, unknown]; mail?: [number, unknown] }) {
  const calls: Sent[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    calls.push({ url, headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)) });
    const [status, body] = (url.includes('/generate_link') ? answers.link : answers.mail) ?? [200, {}];
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { calls, fetchImpl };
}

describe('forgot password', () => {
  it('is on only with the Supabase key and the Resend key', () => {
    assert.equal(loadResetSettings({}, SITE, 'x'), null);
    assert.equal(loadResetSettings({ SUPABASE_SERVICE_ROLE_KEY: 'a' }, SITE, 'x'), null);
    assert.equal(loadResetSettings({ RESEND_API_KEY: 'a', SUPABASE_SERVICE_ROLE_KEY: ' ' }, SITE, 'x'), null);
    assert.equal(settings.from, DEFAULT_MAIL_FROM);
    assert.equal(loadResetSettings({ SUPABASE_SERVICE_ROLE_KEY: 'a', RESEND_API_KEY: 'b', MAIL_FROM: 'Me <me@x.com>' }, SITE, 'x')!.from, 'Me <me@x.com>');
  });

  it('takes only an email address', () => {
    assert.equal(cleanEmail('  Ana@Example.COM '), 'ana@example.com');
    for (const bad of ['', 'ana', 'ana@example', 'a b@example.com', '<a@b.com>', 7, null, `${'a'.repeat(250)}@b.com`]) assert.equal(cleanEmail(bad), null);
  });

  it('sends the one-time link of the account to its address', async () => {
    const { calls, fetchImpl } = fake({ link: [200, { id: 'u', hashed_token: 'abcDEF_123-456' }] });
    assert.equal(await sendPasswordReset('ana@example.com', 'en', settings, fetchImpl), 'sent');
    const [link, mail] = calls;
    assert.equal(link.url, 'https://db.example/auth/v1/admin/generate_link');
    assert.deepEqual(link.body, { type: 'recovery', email: 'ana@example.com' });
    assert.equal(link.headers.Authorization, 'Bearer service');
    assert.equal(mail.url, 'https://api.resend.com/emails');
    assert.equal(mail.headers.Authorization, 'Bearer mail');
    assert.deepEqual([mail.body.from, mail.body.to, mail.body.subject], [DEFAULT_MAIL_FROM, ['ana@example.com'], 'Choose a new password']);
    // The token stands after the #: it is never sent to a server.
    for (const part of ['html', 'text']) assert.ok(String(mail.body[part]).includes(`${SITE}/login#reset=abcDEF_123-456`), part);
    // The key of the database is not given to the mail service, nor the other way round.
    assert.ok(!JSON.stringify(mail).includes('service'));
  });

  it('writes to nobody when there is no such account, and says when something went wrong', async () => {
    const nobody = fake({ link: [404, { error_code: 'user_not_found' }] });
    assert.equal(await sendPasswordReset('no@example.com', 'en', settings, nobody.fetchImpl), 'unknown');
    assert.equal(nobody.calls.length, 1);
    const quiet = console.error;
    console.error = () => {};
    try {
      assert.equal(await sendPasswordReset('a@b.com', 'en', settings, fake({ link: [500, {}] }).fetchImpl), 'failed');
      assert.equal(await sendPasswordReset('a@b.com', 'en', settings, fake({ link: [200, { hashed_token: 't' }], mail: [403, { name: 'validation_error' }] }).fetchImpl), 'failed');
      assert.equal(await sendPasswordReset('a@b.com', 'en', settings, (async () => { throw new Error('offline'); }) as unknown as typeof fetch), 'failed');
    } finally {
      console.error = quiet;
    }
  });

  it('is written in the language of the page', () => {
    const english = resetEmail('en', 'https://x/#reset=1', SITE);
    for (const lang of LOCALIZED_LANGS) {
      const mail = resetEmail(lang, 'https://x/#reset=1', SITE);
      assert.notEqual(mail.subject, english.subject, lang);
      const lines = english.text.split('\n\n');
      mail.text.split('\n\n').slice(0, 5).forEach((line, i) => i !== 2 && assert.notEqual(line, lines[i], `${lang}: ${line}`));
      assert.match(mail.html, lang === 'fa' ? /dir="rtl"/ : /dir="ltr"/);
    }
  });

  it('one email a minute and five a day to an address, ten an hour for a visitor', () => {
    let now = 0;
    const may = createResetLimiter(() => now);
    assert.deepEqual([may('a@b.com', '1'), may('a@b.com', '1'), may('c@d.com', '1')], [true, false, true]);
    for (let i = 0; i < 4; i++) {
      now += 61_000;
      assert.equal(may('a@b.com', '1'), true);
    }
    now += 61_000;
    assert.equal(may('a@b.com', '1'), false, 'the sixth of the day');
    for (let i = 0; i < 4; i++) assert.equal(may(`x${i}@b.com`, '1'), true);
    assert.equal(may('last@b.com', '1'), false, 'the eleventh of the hour');
    assert.equal(may('last@b.com', '2'), true, 'somebody else');
    now += 24 * 60 * 60_000;
    assert.equal(may('a@b.com', '1'), true, 'the next day');
  });
});
