import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LOCALIZED_LANGS, type SiteLang } from '../src/i18n/paths.ts';
import { boardPng } from './boardImage.ts';
import { createDailyMails, DAILY_MAIL_KEY, dueDay, parseDailyMail, signFor, type DailyMail } from './dailyMail.ts';
import { dailyEmail, welcomeEmail } from './emails.ts';
import { loadResetSettings } from './passwordReset.ts';

const SITE = 'https://www.chesstacticsguide.com';
const settings = loadResetSettings({ SUPABASE_SERVICE_ROLE_KEY: 'service', RESEND_API_KEY: 'mail' }, SITE, 'https://db.example')!;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ANA = 'aaaaaaaa-1111-4111-8111-111111111111';
const BO = 'bbbbbbbb-1111-4111-8111-111111111111';

/** A mate in 2 of Black; the move of the opponent comes first. */
const PUZZLE = { fen: '5rk1/1p3ppp/pq3b2/8/8/1P1Q1N2/P4PPP/3R2K1 w - - 2 27', moves: 'd3d6 f8d8 d6d8 f6d8' };
/** 5 January 2026, 20:00 in Belgrade. */
const EVENING = Date.UTC(2026, 0, 5, 19);

const wants = (more: Partial<DailyMail> = {}): DailyMail => ({ lang: 'en', tz: 'Europe/Belgrade', seen: EVENING, day: '2026-01-05', solved: '', ...more });

interface User {
  id: string;
  email: string;
  created_at?: string;
  app_metadata: Record<string, unknown>;
}

const account = (id: string, email: string, mail?: DailyMail): User => ({ id, email, app_metadata: { provider: 'email', ctg_subscription: 'sub_1', ...(mail ? { [DAILY_MAIL_KEY]: { on: true, ...mail } } : {}) } });

/** A Supabase with these accounts and a Resend that takes everything (or answers with `mailStatus`), and a clock that is moved by hand. */
function world(users: User[], limit?: number) {
  const w = { now: EVENING, mails: [] as { headers: Record<string, string>; body: Record<string, any> }[], mailStatus: 200, listed: users, whileSending: () => {} };
  const fetchImpl = (async (url: string, init: RequestInit) => {
    const headers = init.headers as Record<string, string>;
    const body = init.body ? JSON.parse(String(init.body)) : null;
    if (url === 'https://api.resend.com/emails') {
      if (w.mailStatus === 200) w.mails.push({ headers, body });
      w.whileSending();
      return Response.json({ id: 'm' }, { status: w.mailStatus });
    }
    assert.equal(headers.apikey, 'service');
    const { pathname, searchParams } = new URL(url);
    if (pathname === '/auth/v1/admin/users') {
      const [page, size] = [Number(searchParams.get('page')), Number(searchParams.get('per_page'))];
      return Response.json({ users: w.listed.slice((page - 1) * size, page * size) });
    }
    const user = users.find((u) => pathname === `/auth/v1/admin/users/${u.id}`);
    if (!user) return Response.json({}, { status: 404 });
    // Like Supabase: only the keys that are given change.
    if (init.method === 'PUT') Object.assign(user.app_metadata, body.app_metadata);
    return Response.json(user);
  }) as unknown as typeof fetch;
  const mails = createDailyMails({ settings, limit, puzzleOf: () => PUZZLE, fetchImpl, now: () => w.now, pause: async () => {} });
  return { w, mails, users };
}

const kept = (user: User) => parseDailyMail(user.app_metadata[DAILY_MAIL_KEY]);

/** The hours after EVENING at which something goes out, when the server looks every half hour. */
async function hoursSent(mail: DailyMail, days: number, each?: (w: { now: number }) => void): Promise<number[]> {
  const { w, mails } = world([account(ANA, 'ana@example.com', mail)]);
  const hours: number[] = [];
  for (; w.now < EVENING + days * DAY; w.now += HOUR / 2) {
    each?.(w);
    if (await mails.run()) hours.push((w.now - EVENING) / HOUR);
  }
  return hours;
}

const quiet = console.log;
console.log = () => {};
process.on('exit', () => (console.log = quiet));

describe('when the daily puzzle goes out', () => {
  it('every morning at 9 where the player lives', async () => {
    assert.deepEqual(await hoursSent(wants(), 4), [13, 37, 61, 85]);
    // New York: 9 o'clock there.
    assert.deepEqual(await hoursSent(wants({ tz: 'America/New_York' }), 3), [19, 43, 67]);
  });

  it('is the puzzle of the day on both clocks, never at night', () => {
    for (const tz of ['Europe/Belgrade', 'America/Los_Angeles', 'Pacific/Honolulu', 'Asia/Kolkata', 'Asia/Tokyo', 'Australia/Sydney', 'Pacific/Auckland', 'UTC']) {
      const sent: string[] = [];
      let day = '2026-01-05';
      for (let now = EVENING; now < EVENING + 3 * DAY; now += HOUR / 2) {
        const due = dueDay(wants({ tz, day }), now);
        if (!due) continue;
        const here = new Date(now).toLocaleString('sv-SE', { timeZone: tz });
        assert.equal(here.slice(0, 10), due, tz);
        assert.equal(new Date(now).toISOString().slice(0, 10), due, tz);
        const hour = Number(here.slice(11, 13));
        assert.ok(hour >= 9 && hour < 21, `${tz} at ${hour}`);
        sent.push((day = due));
      }
      assert.deepEqual(sent.slice(0, 2), ['2026-01-06', '2026-01-07'], tz);
    }
  });

  it('not when it is solved already, and not after a month without a visit', async () => {
    const morning = EVENING + 13 * HOUR;
    assert.equal(dueDay(wants(), morning), '2026-01-06');
    assert.equal(dueDay(wants({ solved: '2026-01-06' }), morning), null);
    assert.equal(dueDay(wants({ solved: '2026-01-05' }), morning), '2026-01-06');
    assert.equal((await hoursSent(wants(), 60)).length, 30);
  });
});

describe('what is kept with the account', () => {
  it('is on, off, or was never asked', () => {
    assert.deepEqual(parseDailyMail({ on: true, ...wants({ lang: 'sr' }) }), { state: 'on', mail: wants({ lang: 'sr' }) });
    for (const off of [{ on: false }, {}, { on: true }, { on: true, seen: 5, day: 'x' }]) assert.deepEqual(parseDailyMail(off), { state: 'off', mail: null });
    for (const none of [undefined, null, 'x']) assert.deepEqual(parseDailyMail(none), { state: 'new', mail: null });
    // A language or a time zone there is not.
    assert.deepEqual(parseDailyMail({ on: true, ...wants(), lang: 'xx', tz: 'Mars/Base' }).mail, wants({ tz: 'UTC' }));
  });

  it('is answered once and stays, and the rest of the account is not touched', async () => {
    const { w, mails, users } = world([account(ANA, 'ana@example.com')]);
    const page = { lang: 'sr', tz: 'Europe/Belgrade', solved: '' };
    // The page says that the player is here: nobody has asked for anything.
    assert.equal(await mails.tell(ANA, page), 'new');
    assert.equal(users[0].app_metadata[DAILY_MAIL_KEY], undefined);
    assert.equal(await mails.tell(ANA, { ...page, on: true }), 'on');
    assert.deepEqual(users[0].app_metadata, { provider: 'email', ctg_subscription: 'sub_1', [DAILY_MAIL_KEY]: { on: true, ...wants({ lang: 'sr' }) } });
    // The first one comes in the morning, not at once.
    assert.equal(await mails.run(), 0);
    w.now += 13 * HOUR;
    assert.equal(await mails.run(), 1);
    // Here again, in another language, with today's solved: no second one today.
    w.now += HOUR;
    assert.equal(await mails.tell(ANA, { ...page, lang: 'de', solved: '2026-01-06' }), 'on');
    assert.deepEqual(kept(users[0]).mail, wants({ lang: 'de', seen: w.now, day: '2026-01-06', solved: '2026-01-06' }));
    w.now += HOUR;
    assert.equal(await mails.run(), 0);
    assert.equal(await mails.tell(ANA, { ...page, on: false }), 'off');
    assert.equal(await mails.tell(ANA, page), 'off');
    w.now += DAY;
    assert.equal(await mails.run(), 0);
    assert.deepEqual(users[0].app_metadata, { provider: 'email', ctg_subscription: 'sub_1', [DAILY_MAIL_KEY]: { on: false } });
    // Whoever takes the tick away when the account is made is not asked again.
    const other = world([account(BO, 'bo@example.com')]);
    assert.equal(await other.mails.tell(BO, { ...page, on: false }), 'off');
    assert.equal(kept(other.users[0]).state, 'off');
    // An id that is none is never put into an address.
    assert.equal(await mails.tell('../../x', { ...page, on: true }), 'new');
  });

  it('begins on the next morning, also when it is turned on after midnight', async () => {
    for (const [at, tz, first] of [
      [Date.UTC(2026, 0, 5, 23, 30), 'Europe/Belgrade', '2026-01-06T08:00'], // 00:30 there
      [Date.UTC(2026, 0, 6, 2), 'America/Los_Angeles', '2026-01-06T17:00'], // 18:00 there, on the 5th
      [Date.UTC(2026, 0, 6, 7), 'Europe/Belgrade', '2026-01-07T08:00'], // 8:00 there
    ] as const) {
      const { w, mails } = world([account(ANA, 'ana@example.com')]);
      w.now = at;
      await mails.tell(ANA, { lang: 'en', tz, on: true });
      while (!(await mails.run())) w.now += HOUR / 2;
      assert.equal(new Date(w.now).toISOString().slice(0, 16), first, tz);
    }
  });

  it('is changed from an email only with a link made for that account', async () => {
    const { w, mails, users } = world([account(ANA, 'ana@example.com', wants()), account(BO, 'bo@example.com', wants())]);
    w.now += 5 * DAY;
    for (const [u, t] of [[BO, signFor('off', ANA, 'service')], [ANA, ''], [ANA, 'x'.repeat(32)], [ANA, signFor('off', ANA, 'other key')], [ANA, signFor('mark', ANA, 'service')], [undefined, undefined], [[ANA], signFor('off', ANA, 'service')]]) {
      assert.equal(await mails.off(u, t), false);
    }
    assert.equal(await mails.opened(ANA, signFor('off', ANA, 'service')), false);
    assert.ok(users.every((user) => kept(user).mail?.seen === EVENING));
    // Opened in a browser where nobody is signed in: the player still comes.
    assert.equal(await mails.opened(ANA, signFor('mark', ANA, 'service')), true);
    assert.equal(kept(users[0]).mail?.seen, w.now);
    assert.equal(await mails.off(ANA, signFor('off', ANA, 'service')), true);
    assert.deepEqual(users.map((user) => kept(user).state), ['off', 'on']);
    // A mark does not turn it on again.
    assert.equal(await mails.opened(ANA, signFor('mark', ANA, 'service')), true);
    assert.equal(kept(users[0]).state, 'off');
  });
});

describe('the sending', () => {
  it('writes in the language of the player, with links that only this player has', async () => {
    const { w, mails } = world([account(ANA, 'ana@example.com', wants({ lang: 'sr' })), account(BO, 'bo@example.com')]);
    w.now += 13 * HOUR;
    assert.equal(await mails.run(), 1);
    const { headers, body } = w.mails[0];
    assert.deepEqual([body.from, body.to, body.subject], [settings.from, ['ana@example.com'], 'Dnevni zadatak, 6. januar: mat u 2']);
    assert.equal(headers.Authorization, 'Bearer mail');
    assert.equal(headers['Idempotency-Key'], `daily-${ANA}-2026-01-06`);
    // The button of the mail program and the link in the text both turn it off.
    const off = `u=${ANA}&t=${signFor('off', ANA, 'service')}`;
    assert.deepEqual(body.headers, { 'List-Unsubscribe': `<${SITE}/api/daily-mail/off?${off}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' });
    assert.ok(body.text.includes(`${SITE}/unsubscribe?lang=sr#${off}`));
    assert.ok(body.text.includes(`${SITE}/sr/daily/2026-01-06?utm_source=daily-mail&utm_medium=email#mail=${ANA}.${signFor('mark', ANA, 'service')}`));
    // The keys stay on the server.
    assert.ok(!JSON.stringify(body).includes('service'));
  });

  it('tells an account without Premium that its new free puzzles are open', async () => {
    const { w, mails, users } = world([account(ANA, 'ana@example.com', wants()), account(BO, 'bo@example.com', wants())]);
    const page = { lang: 'en', tz: 'Europe/Belgrade', solved: '' };
    await mails.tell(ANA, page);
    await mails.tell(BO, page, true);
    assert.deepEqual(users.map((user) => kept(user).mail?.premium), [undefined, true]);
    w.now += 13 * HOUR;
    assert.equal(await mails.run(), 2);
    const [ana, bo] = ['ana@example.com', 'bo@example.com'].map((to) => w.mails.find((mail) => mail.body.to[0] === to)!.body.text as string);
    assert.ok(ana.includes(`Mate in 2: 10 new puzzles are waiting today: ${SITE}/mate-in-2?utm_source=daily-mail&utm_medium=email#mail=${ANA}.`));
    assert.ok(!bo.includes('/mate-in-2'));
    // It stays so when the puzzle has gone out, until a visit without Premium.
    assert.equal(kept(users[1]).mail?.premium, true);
    await mails.tell(BO, page);
    assert.equal(kept(users[1]).mail?.premium, undefined);
  });

  it('runs at most once in five minutes, and does not pass the limit of a day: who was here last comes first', async () => {
    const people = Array.from({ length: 230 }, (_, i) => account(`${String(i).padStart(8, '0')}-1111-4111-8111-111111111111`, `u${i}@example.com`, wants({ seen: EVENING - (i % 100) * HOUR })));
    const { w, mails } = world(people, 90);
    w.now += 13 * HOUR;
    assert.equal(await mails.run(), 90);
    assert.equal(await mails.run(), 0);
    w.now += HOUR;
    assert.equal(await mails.run(), 0);
    const seen = (mail: { body: Record<string, any> }) => Number(String(mail.body.to[0]).match(/\d+/)) % 100;
    assert.ok(Math.max(...w.mails.map(seen)) <= 30);
  });

  it('tries again later when Resend is full, but not an address it does not take', async () => {
    const loud = console.error;
    console.error = () => {};
    try {
      const { w, mails, users } = world([account(ANA, 'ana@example.com', wants()), account(BO, 'bo@example.com', wants())]);
      const days = () => users.map((user) => kept(user).mail?.day);
      w.now += 13 * HOUR;
      w.mailStatus = 429;
      await mails.run();
      assert.deepEqual(days(), ['2026-01-05', '2026-01-05']);
      w.now += HOUR;
      w.mailStatus = 200;
      await mails.run();
      assert.deepEqual(days(), ['2026-01-06', '2026-01-06']);
      w.now += DAY;
      w.mailStatus = 422;
      await mails.run();
      assert.deepEqual(days(), ['2026-01-07', '2026-01-07']);
      assert.equal(w.mails.length, 2);
    } finally {
      console.error = loud;
    }
  });

  it('writes nothing to somebody who turned it off a moment ago, and never turns it on again', async () => {
    const { w, mails, users } = world([account(ANA, 'ana@example.com', wants()), account(BO, 'bo@example.com', wants())]);
    w.now += 13 * HOUR;
    // The list was read a moment before Ana turned it off; Bo does it while his is being sent.
    w.listed = structuredClone(users);
    users[0].app_metadata[DAILY_MAIL_KEY] = { on: false };
    w.whileSending = () => (users[1].app_metadata[DAILY_MAIL_KEY] = { on: false });
    assert.equal(await mails.run(), 1);
    assert.deepEqual(w.mails.map((mail) => mail.body.to[0]), ['bo@example.com']);
    assert.deepEqual(users.map((user) => kept(user).state), ['off', 'off']);
  });
});

describe('the thanks for signing up', () => {
  const page = { lang: 'sr', tz: 'Europe/Belgrade', solved: '' };

  it('go out at once and only once, to everybody who makes an account', async () => {
    const { w, mails } = world([account(ANA, 'ana@example.com'), account(BO, 'bo@example.com')]);
    // Only here: an old account, or a new one that has not answered yet.
    await mails.tell(ANA, page);
    assert.equal(w.mails.length, 0);
    await mails.tell(ANA, { ...page, on: true });
    // Bo took the tick away and has solved today's puzzle.
    await mails.tell(BO, { ...page, on: false, solved: '2026-01-05' });
    const [ana, bo] = w.mails.map((mail) => mail.body);
    assert.deepEqual([ana.to, bo.to, ana.subject, bo.subject], [['ana@example.com'], ['bo@example.com'], 'Hvala na registraciji!', 'Hvala na registraciji!']);
    assert.match(ana.text, /Od sutra ti svakog jutra/);
    assert.ok(ana.text.includes(`${SITE}/sr/daily?utm_source=welcome-mail`) && ana.text.includes(`#u=${ANA}&t=${signFor('off', ANA, 'service')}`) && ana.headers['List-Unsubscribe']);
    // Nothing more comes to Bo: there is nothing to turn off, and nothing is promised.
    assert.ok(!/Od sutra/.test(bo.text) && !bo.text.includes('unsubscribe') && bo.headers === undefined);
    assert.ok(bo.text.includes(`${SITE}/sr/woodpecker?utm_source=welcome-mail`));
    for (const on of [false, true, undefined]) await mails.tell(ANA, { ...page, on });
    assert.equal(w.mails.length, 2);
    // The first puzzle still comes in the morning.
    w.now += 13 * HOUR;
    assert.equal(await mails.run(), 1);
  });

  it('do not go to an account that is older than a day: it turns the reminder on later', async () => {
    const made = (hours: number) => new Date(EVENING - hours * HOUR).toISOString();
    const { w, mails, users } = world([{ ...account(ANA, 'ana@example.com'), created_at: made(25) }, { ...account(BO, 'bo@example.com'), created_at: made(1) }]);
    for (const { id } of users) assert.equal(await mails.tell(id, { ...page, on: true }), 'on');
    assert.deepEqual(w.mails.map((mail) => mail.body.to), [['bo@example.com']]);
    w.now += 13 * HOUR;
    assert.equal(await mails.run(), 2);
  });

  it('never stand in the way of the answer, and leave emails for the others', async () => {
    const loud = console.error;
    console.error = () => {};
    try {
      const { w, mails, users } = world([account(ANA, 'ana@example.com')]);
      w.mailStatus = 500;
      assert.equal(await mails.tell(ANA, { ...page, on: true }), 'on');
      assert.equal(kept(users[0]).state, 'on');
    } finally {
      console.error = loud;
    }
    const people = Array.from({ length: 60 }, (_, i) => account(`${String(i).padStart(8, '0')}-1111-4111-8111-111111111111`, `u${i}@example.com`));
    const { w, mails } = world(people, 90);
    for (const { id } of people.slice(0, 50)) assert.equal(await mails.tell(id, { ...page, on: true }), 'on');
    assert.equal(w.mails.length, 45);
    w.now += DAY;
    for (const { id } of people.slice(50)) await mails.tell(id, { ...page, on: true });
    assert.equal(w.mails.length, 55);
  });
});

describe('the emails', () => {
  const parts = { lang: 'en' as SiteLang, siteUrl: SITE, day: '2026-01-06', puzzle: PUZZLE, mark: 'id.sign', offUrl: `${SITE}/unsubscribe?lang=en#u=1&t=2` };
  const plain = (html: string) => html.replace(/&amp;/g, '&');

  it('shows the position after the move of the opponent, from the side of the player', () => {
    const email = dailyEmail(parts);
    assert.equal(email.subject, 'Daily puzzle, 6 January: mate in 2');
    assert.match(email.html, /Black to play\. Can you find the mate\?/);
    // The pictures are in the email itself: nothing is loaded from the site, which may be asleep.
    assert.deepEqual([...email.html.matchAll(/src="([^"]+)"/g)].map((m) => m[1]), ['cid:logo', 'cid:board']);
    assert.deepEqual(email.attachments.map((p) => [p.content_id, p.filename]), [['logo', 'logo.png'], ['board', 'board.png']]);
    assert.equal(email.attachments[1].content, boardPng({ fen: '5rk1/1p3ppp/pq1Q1b2/8/8/1P3N2/P4PPP/3R2K1 b - - 3 27', last: 'd3d6', flipped: true }).toString('base64'));
    assert.ok(JSON.stringify(email).length < 90_000);
    const link = `${SITE}/daily/2026-01-06?utm_source=daily-mail&utm_medium=email#mail=id.sign`;
    // The picture and the button go to the same place.
    assert.equal(plain(email.html).split(`href="${link}"`).length, 3);
    for (const part of [plain(email.html), email.text]) assert.ok(part.includes(link) && part.includes(parts.offUrl));
    // The new free puzzles, only when there are any.
    const more = `${SITE}/mate-in-2?utm_source=daily-mail&utm_medium=email#mail=id.sign`;
    const both = dailyEmail({ ...parts, mates: 10 });
    for (const part of [plain(both.html), both.text]) assert.ok(part.includes(link) && part.includes(more) && part.includes('Mate in 2: 10 new puzzles are waiting today'));
    for (const part of [plain(email.html), email.text]) assert.ok(!part.includes(more) && !part.includes('waiting today'));
  });

  it('is written in every language of the site, every word of it', () => {
    const lines = (lang: SiteLang) =>
      [dailyEmail({ ...parts, lang, mates: 10 }), welcomeEmail({ ...parts, lang, daily: true, solved: false }), welcomeEmail({ ...parts, lang, daily: false, solved: true })].flatMap((email) => {
        const button = email.html.match(/border-radius:10px">([^<]+)<\/a>/)![1];
        return [email.subject, button, ...email.text.split('\n\n').filter((line) => !line.startsWith('http')).map((line) => line.replace(/: http.*/, ''))];
      });
    for (const lang of LOCALIZED_LANGS) {
      const [mine, english] = [lines(lang), lines('en')];
      assert.equal(mine.length, english.length);
      mine.forEach((line, i) => assert.ok(line !== english[i] && !line.includes('{'), `${lang}: ${line}`));
      assert.ok(dailyEmail({ ...parts, lang }).html.includes(`<html lang="${lang}" dir="${lang === 'fa' ? 'rtl' : 'ltr'}">`));
    }
  });
});
