import { useEffect, useMemo, useState } from 'react';
import AppShell from '../components/AppShell';
import { supabaseConfig, useAuth } from '../auth';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';
import { setCountingOff } from '../utils/track';
import { funnelTotals, newAccountsSince, sourceRows, dailyRows, type Overview, type AdminUser } from '../utils/adminStats';

const CARD = 'bg-[#16233b] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)]';
const STEPS: { key: 'visit' | 'open' | 'solved' | 'prompt' | 'signup'; label: string }[] = [
  { key: 'visit', label: 'Visits' },
  { key: 'open', label: 'Opened a mode' },
  { key: 'solved', label: 'Solved a puzzle' },
  { key: 'prompt', label: 'Saw "Create account"' },
  { key: 'signup', label: 'Signed up' },
];

type Load = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ok'; data: Overview };

const pct = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : '–');
const date = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '–');

/** /admin: the owner's stats. Counts per day and source, and every account with what it has solved. Not in the menu. */
export default function AdminPage() {
  const { session, status } = useAuth();
  const [username] = useState(() => readSavedUsername());
  const [days, setDays] = useState(7);
  const [load, setLoad] = useState<Load>({ state: 'loading' });

  useEffect(() => setPageTitle('Stats | Chess Tactics Guide'), []);

  useEffect(() => {
    if (!session) return;
    let live = true;
    setLoad({ state: 'loading' });
    fetch(`${supabaseConfig.url}/rest/v1/rpc/admin_overview`, {
      method: 'POST',
      headers: { apikey: supabaseConfig.key, Authorization: `Bearer ${session.accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_days: 60 }),
    })
      .then(async (res) => {
        if (!live) return;
        if (res.status === 401 || res.status === 403) return setLoad({ state: 'error', message: 'This page is only for the site owner.' });
        if (!res.ok) return setLoad({ state: 'error', message: `Could not load the stats (${res.status}). Is the stats part of supabase/schema.sql set up?` });
        // The owner is here: their own visits on this device are not counted from now on.
        setCountingOff(true);
        setLoad({ state: 'ok', data: (await res.json()) as Overview });
      })
      .catch(() => live && setLoad({ state: 'error', message: 'Could not reach the server.' }));
    return () => {
      live = false;
    };
  }, [session]);

  const data = load.state === 'ok' ? load.data : null;
  const totals = useMemo(() => (data ? funnelTotals(data.counts, days) : null), [data, days]);
  const bySource = useMemo(() => (data ? sourceRows(data.counts, days) : []), [data, days]);
  const perDay = useMemo(() => (data ? dailyRows(data.counts, data.users, days) : []), [data, days]);
  const newAccounts = useMemo(() => (data ? newAccountsSince(data.users, days) : 0), [data, days]);

  return (
    <AppShell username={username}>
      <div className="w-full max-w-[1100px] mx-auto flex flex-col gap-6" data-testid="admin">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Site stats</h2>
            <p className="mt-1.5 text-sm font-medium text-white/60">Counts start on the day this page went live. Days are UTC.</p>
            {data && (
              <p className="mt-1 text-sm font-semibold text-[#39ff88]" data-testid="admin-not-counted">
                Your own visits on this device are not counted. Open this page once on each of your devices.
              </p>
            )}
          </div>
          <div className="flex gap-1.5" role="group" aria-label="Period">
            {[1, 7, 30].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`px-3.5 py-2 rounded-xl text-sm font-bold border cursor-pointer ${d === days ? 'bg-[#39ff88] text-[#06140c] border-[#39ff88]' : 'bg-[#16233b] text-white/80 border-white/15 hover:border-white/30'}`}
              >
                {d === 1 ? 'Today' : `${d} days`}
              </button>
            ))}
          </div>
        </div>

        {!session && status !== 'loading' && (
          <div className={`${CARD} p-5`}>
            <p className="text-white/80 font-medium">
              Sign in with the owner&apos;s account to see the stats. <a className="text-[#39ff88] font-bold" href="/login?next=%2Fadmin">Sign in</a>
            </p>
          </div>
        )}
        {session && load.state === 'loading' && <div className={`${CARD} p-5 text-white/70`}>Loading…</div>}
        {load.state === 'error' && <div className={`${CARD} p-5 text-[#ff8a9a] font-semibold`}>{load.message}</div>}

        {data && totals && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3" data-testid="admin-funnel">
              {STEPS.map((step, i) => (
                <div key={step.key} className={`${CARD} p-4`}>
                  <div className="text-xs font-semibold text-white/60">{step.label}</div>
                  <div className="text-3xl font-bold text-white tabular-nums mt-1">{totals[step.key]}</div>
                  <div className="text-xs font-semibold text-[#39ff88] mt-1 tabular-nums">{i === 0 ? ' ' : `${pct(totals[step.key], totals.visit)} of visits`}</div>
                </div>
              ))}
              <div className={`${CARD} p-4`}>
                <div className="text-xs font-semibold text-white/60">New accounts</div>
                <div className="text-3xl font-bold text-amber-300 tabular-nums mt-1">{newAccounts}</div>
                <div className="text-xs font-semibold text-white/50 mt-1">email + Lichess</div>
              </div>
            </div>

            <section className={`${CARD} p-4 overflow-x-auto`}>
              <h3 className="text-base font-bold text-white mb-3">Where they come from</h3>
              <table className="w-full text-sm tabular-nums">
                <thead className="text-white/60 text-xs">
                  <tr>
                    <th className="text-left font-semibold py-1.5">Source</th>
                    {STEPS.map((s) => (
                      <th key={s.key} className="text-right font-semibold py-1.5 px-2">{s.label}</th>
                    ))}
                    <th className="text-right font-semibold py-1.5 pl-2">Solved / visits</th>
                  </tr>
                </thead>
                <tbody>
                  {bySource.map((row) => (
                    <tr key={row.source} className="border-t border-white/10">
                      <td className="py-2 font-bold text-white capitalize">{row.source}</td>
                      {STEPS.map((s) => (
                        <td key={s.key} className="text-right px-2 text-white/85">{row[s.key]}</td>
                      ))}
                      <td className="text-right pl-2 font-bold text-[#39ff88]">{pct(row.solved, row.visit)}</td>
                    </tr>
                  ))}
                  {bySource.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-3 text-white/50">Nothing counted yet in this period.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>

            <section className={`${CARD} p-4 overflow-x-auto`}>
              <h3 className="text-base font-bold text-white mb-3">Day by day</h3>
              <table className="w-full text-sm tabular-nums">
                <thead className="text-white/60 text-xs">
                  <tr>
                    <th className="text-left font-semibold py-1.5">Day</th>
                    {STEPS.map((s) => (
                      <th key={s.key} className="text-right font-semibold py-1.5 px-2">{s.label}</th>
                    ))}
                    <th className="text-right font-semibold py-1.5 pl-2">New accounts</th>
                  </tr>
                </thead>
                <tbody>
                  {perDay.map((row) => (
                    <tr key={row.day} className="border-t border-white/10">
                      <td className="py-2 font-semibold text-white">{row.day}</td>
                      {STEPS.map((s) => (
                        <td key={s.key} className="text-right px-2 text-white/85">{row[s.key]}</td>
                      ))}
                      <td className="text-right pl-2 font-bold text-amber-300">{row.accounts}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className={`${CARD} p-4 overflow-x-auto`}>
              <h3 className="text-base font-bold text-white mb-3">{`Accounts (${data.users.length})`}</h3>
              <table className="w-full text-sm tabular-nums">
                <thead className="text-white/60 text-xs">
                  <tr>
                    <th className="text-left font-semibold py-1.5">Name</th>
                    <th className="text-left font-semibold py-1.5 px-2">Email</th>
                    <th className="text-left font-semibold py-1.5 px-2">Registered</th>
                    <th className="text-left font-semibold py-1.5 px-2">Last active</th>
                    <th className="text-right font-semibold py-1.5 px-2">Puzzles</th>
                    <th className="text-right font-semibold py-1.5 px-2">Accuracy</th>
                    <th className="text-right font-semibold py-1.5 px-2">XP</th>
                    <th className="text-right font-semibold py-1.5 pl-2">Plan</th>
                  </tr>
                </thead>
                <tbody>
                  {data.users.map((u: AdminUser) => (
                    <tr key={`${u.email}-${u.created_at}`} className="border-t border-white/10">
                      <td className="py-2 font-bold text-white">{u.name || '–'}</td>
                      <td className="px-2 text-white/75">{u.email}</td>
                      <td className="px-2 text-white/75 whitespace-nowrap">{date(u.created_at)}</td>
                      <td className="px-2 text-white/75 whitespace-nowrap">{date(u.last_active ?? u.last_sign_in_at)}</td>
                      <td className="text-right px-2 font-bold text-white">{u.puzzles}</td>
                      <td className="text-right px-2 text-white/85">{pct(u.correct, u.correct + u.wrong)}</td>
                      <td className="text-right px-2 text-amber-300 font-semibold">{u.xp}</td>
                      <td className="text-right pl-2 text-white/75 capitalize">{u.tier || 'free'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-xs text-white/45">
                Puzzles are counted on the account when they are synced; a run that is still open on someone&apos;s device is not in yet.
              </p>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
