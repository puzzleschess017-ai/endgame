import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGifts, findGift, fingerprint, GIFTS, type Gift } from './gifts.ts';

const DAY = 86_400_000;
const START = Date.parse('2027-01-05T12:00:00Z');
const GIFT: Gift = { id: 'g1', hash: fingerprint('CTG-TEST'), most: 2, until: '2027-01-31T23:00:00Z', days: 30 };
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** A Supabase with these accounts: the plan, and what only the server writes. */
function setup(people: number, gift: Gift = GIFT) {
  const users = new Map(Array.from({ length: people }, (_, i) => [id(i + 1), { tier: 'free' as 'free' | 'premium', meta: { provider: 'email' } as Record<string, unknown> }]));
  const at = { now: START, tierFails: false };
  const fetchImpl = (async (input: string, init: RequestInit = {}) => {
    const url = new URL(String(input));
    const who = url.pathname.split('/')[5];
    await new Promise((done) => setTimeout(done, 1));
    if (!who) {
      const [page, size] = [Number(url.searchParams.get('page')), Number(url.searchParams.get('per_page'))];
      return Response.json({ users: [...users].slice((page - 1) * size, page * size).map(([key, u]) => ({ id: key, app_metadata: u.meta })) });
    }
    const user = users.get(who)!;
    if (init.method === 'PUT') Object.assign(user.meta, (JSON.parse(String(init.body)) as { app_metadata: object }).app_metadata);
    return Response.json({ id: who, app_metadata: { ...user.meta } });
  }) as typeof fetch;
  const gifts = createGifts({
    supabaseUrl: 'https://x.supabase.co',
    serviceKey: 'k',
    gifts: [gift],
    fetchImpl,
    now: () => at.now,
    setTier: async (userId, tier) => {
      if (at.tierFails) throw new Error('no answer');
      users.get(userId)!.tier = tier;
    },
  });
  const take = (n: number, code = 'CTG-TEST') => gifts.take(code, { userId: id(n), tier: users.get(id(n))!.tier });
  return { users, at, gifts, take, user: (n: number) => users.get(id(n))! };
}

test('a gift turns Premium on for thirty days, and then it ends by itself', async () => {
  const { take, user, gifts, at } = setup(1);
  assert.deepEqual(await gifts.look('ctg-test ', { tier: 'guest' }), { state: 'open', days: 30 }, 'small letters and a space do no harm');
  assert.deepEqual(await take(1), { state: 'on', until: new Date(START + 30 * DAY).toISOString() });
  assert.equal(user(1).tier, 'premium');
  assert.equal(user(1).meta.provider, 'email', 'the rest of the account stays');
  at.now = START + 30 * DAY - 1;
  assert.deepEqual(await gifts.expire(), []);
  at.now = START + 30 * DAY;
  assert.deepEqual(await gifts.expire(), [id(1)]);
  assert.equal(user(1).tier, 'free');
  // Premium given later in another way is not taken away by the old gift.
  user(1).tier = 'premium';
  assert.deepEqual(await gifts.expire(), []);
  assert.equal(user(1).tier, 'premium');
});

test('one account takes it once', async () => {
  const { take, user, gifts, at } = setup(3);
  const first = await take(1);
  at.now += DAY;
  assert.deepEqual(await take(1), first, 'pressed again, the days do not start again');
  at.now = START + 31 * DAY;
  await gifts.expire();
  assert.deepEqual(await take(1), { state: 'used' });
  assert.equal(user(1).tier, 'free');
});

test('no more people than it is for, also when they press at the same moment', async () => {
  const { take, users } = setup(5);
  const answers = await Promise.all([1, 2, 3, 4, 5].map((n) => take(n)));
  assert.deepEqual(answers.map((a) => a.state).sort(), ['full', 'full', 'full', 'on', 'on']);
  assert.equal([...users.values()].filter((u) => u.tier === 'premium').length, 2);
});

test('not after its last day, and not with another code', async () => {
  const { take, gifts, at, user } = setup(1);
  assert.deepEqual(await take(1, 'CTG-OTHER'), { state: 'unknown' });
  at.now = Date.parse(GIFT.until);
  assert.deepEqual(await take(1), { state: 'over' });
  assert.deepEqual(await gifts.look('CTG-TEST', { tier: 'guest' }), { state: 'over' });
  assert.equal(user(1).tier, 'free');
});

test('somebody who pays is left alone', async () => {
  const { take, user, gifts, at, users } = setup(2);
  user(1).tier = 'premium';
  assert.deepEqual(await take(1), { state: 'premium' });
  assert.equal(user(1).meta.ctg_gift, undefined, 'it is not counted');
  // Buys Premium while the gift runs: it stays when the gift ends.
  await take(2);
  user(2).meta.dodo_subscription_id = 'sub_1';
  at.now = START + 31 * DAY;
  assert.deepEqual(await gifts.expire(), []);
  assert.equal(users.get(id(2))!.tier, 'premium');
});

test('when the plan could not be changed, pressing again gives it, with the same end', async () => {
  const { take, user, gifts, at } = setup(1);
  at.tierFails = true;
  await assert.rejects(take(1));
  assert.equal(user(1).tier, 'free');
  at.tierFails = false;
  at.now += DAY;
  assert.deepEqual(await gifts.look('CTG-TEST', { userId: id(1), tier: 'free' }), { state: 'open', days: 30 });
  assert.deepEqual(await take(1), { state: 'on', until: new Date(START + 30 * DAY).toISOString() });
  assert.equal(user(1).tier, 'premium');
});

test('the gifts of the site have a fingerprint, an end and a limit, and no name twice', () => {
  for (const gift of GIFTS) {
    assert.match(gift.hash, /^[0-9a-f]{64}$/);
    assert.ok(gift.most > 0 && gift.most <= 200 && gift.days > 0 && gift.days <= 60 && !Number.isNaN(Date.parse(gift.until)));
  }
  assert.equal(new Set(GIFTS.map((gift) => gift.id)).size, GIFTS.length);
  assert.equal(findGift(''), null);
  assert.equal(findGift(undefined), null);
});
