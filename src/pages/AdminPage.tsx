import { useEffect, useMemo, useState } from 'react';
import AppShell from '../components/AppShell';
import { supabaseConfig, useAuth } from '../auth';
import { setPageTitle } from '../utils/pageTitle';
import { readSavedUsername } from '../utils/profile';
import { setCountingOff } from '../utils/track';
import { instagramDays, instagramTotal, type Overview } from '../utils/adminStats';

const CARD = 'bg-[#16233b] border border-white/10 rounded-2xl shadow-[0_16px_44px_rgba(4,9,20,0.45)]';

type Load = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ok'; data: Overview };

/** /admin: the owner's page. For now only how many visitors come from Instagram. Not in the menu. */
export default function AdminPage() {
  const { session, status } = useAuth();
  const [username] = useState(() => readSavedUsername());
  const [load, setLoad] = useState<Load>({ state: 'loading' });

  useEffect(() => setPageTitle('Instagram visits | Chess Tactics Guide'), []);

  useEffect(() => {
    if (!session) return;
    let live = true;
    setLoad({ state: 'loading' });
    fetch(`${supabaseConfig.url}/rest/v1/rpc/admin_overview`, {
      method: 'POST',
      headers: { apikey: supabaseConfig.key, Authorization: `Bearer ${session.accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_days: 30 }),
    })
      .then(async (res) => {
        if (!live) return;
        if (res.status === 401 || res.status === 403) return setLoad({ state: 'error', message: 'This page is only for the site owner.' });
        if (!res.ok) return setLoad({ state: 'error', message: `Could not load the numbers (${res.status}).` });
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
  const days = useMemo(() => (data ? instagramDays(data.counts, 7) : []), [data]);

  return (
    <AppShell username={username}>
      <div className="w-full max-w-[560px] mx-auto flex flex-col gap-5" data-testid="admin">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Visitors from Instagram</h2>
          <p className="mt-1.5 text-sm font-medium text-white/60">People who opened the site from Instagram. Days are UTC.</p>
        </div>

        {!session && status !== 'loading' && (
          <div className={`${CARD} p-5`}>
            <p className="text-white/80 font-medium">
              Sign in with the owner&apos;s account to see the numbers. <a className="text-[#39ff88] font-bold" href="/login?next=%2Fadmin">Sign in</a>
            </p>
          </div>
        )}
        {session && load.state === 'loading' && <div className={`${CARD} p-5 text-white/70`}>Loading…</div>}
        {load.state === 'error' && <div className={`${CARD} p-5 text-[#ff8a9a] font-semibold`}>{load.message}</div>}

        {data && (
          <>
            <div className="grid grid-cols-3 gap-3" data-testid="admin-instagram">
              {[
                ['Today', 1],
                ['Last 7 days', 7],
                ['Last 30 days', 30],
              ].map(([label, n]) => (
                <div key={label} className={`${CARD} p-4`}>
                  <div className="text-xs font-semibold text-white/60">{label}</div>
                  <div className="text-4xl font-bold text-white tabular-nums mt-1">{instagramTotal(data.counts, n as number)}</div>
                </div>
              ))}
            </div>

            <section className={`${CARD} p-4`}>
              <h3 className="text-base font-bold text-white mb-2">Day by day</h3>
              <ul className="flex flex-col">
                {days.map((d) => (
                  <li key={d.day} className="flex items-center justify-between border-t border-white/10 py-2 text-sm tabular-nums first:border-t-0">
                    <span className="font-semibold text-white/80">{d.day}</span>
                    <span className="font-bold text-white">{d.visits}</span>
                  </li>
                ))}
              </ul>
            </section>

            <p className="text-xs font-semibold text-white/45">Your own visits on this device are not counted. Open this page once on each of your devices.</p>
          </>
        )}
      </div>
    </AppShell>
  );
}
