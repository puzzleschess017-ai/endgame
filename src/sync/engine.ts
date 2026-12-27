// Keeps the results of the signed-in visitor on the account, so they follow the visitor to every device.
//
// The pages keep writing their results to localStorage as always. This engine watches those keys:
//  - when someone signs in, the account's results are read and put together with the ones of this account in this browser;
//  - what was done as a guest is put aside at that moment. A new account gets it with its first sync ("create a free account to
//    keep your results"); an account that has results already does not: whoever logs in finds it as they left it;
//  - when a result changes, the account is updated a few seconds later;
//  - when someone signs out, the results of the account are removed from this browser, so the next visitor is a guest who starts
//    from nothing. Results that could not be saved yet are put aside for that account and go on it at its next sign-in (never to
//    another account, which would count every puzzle of the first one again). So are the runs it had not finished (a Woodpecker
//    set, a Puzzle Streak), which are only in this browser: the account goes on with them when it signs in here again.
// All merging is in data.ts; nothing here is specific to the browser, so it is tested with fakes.
import type { AuthSession } from '../auth/client';
import type { SyncClient } from './client';
import { IN_PROGRESS_KEYS, sameRun } from '../utils/runOwner.ts';
import { guestGamesFor } from '../utils/ownGames.ts';
import { SYNCED, fingerprint, isEmptyData, mergeData, parse, serialize, type DataKind } from './data.ts';

export const SYNC_STATE_KEY = 'ctg_sync_v1';
/** Results waiting for their owner: { accountId: { key: text } }, and under "guest" what was done before signing in. */
export const SYNC_ASIDE_KEY = 'ctg_sync_aside_v1';
const ASIDE_ACCOUNTS_KEPT = 5;
const GUEST = 'guest';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type SyncStatus = 'off' | 'syncing' | 'saved' | 'error';

export interface SyncState {
  status: SyncStatus;
  /** Why the last attempt failed, for the account page. */
  error: string;
  /** Changes every time the results of this browser were changed by a sync, so pages can read them again. */
  version: number;
}

interface Saved {
  /** The account whose results are in this browser (they are not a guest's). */
  owner: string;
  /** Fingerprint of every key as it was when last put on the account. */
  synced: Record<string, string>;
}

export interface SyncEngineParts {
  client: SyncClient;
  storage: StorageLike;
  getSession: () => AuthSession | null;
  /**
   * Runs `fn` while no other tab of this browser is syncing (they share the same storage). Without it two tabs can sync
   * at the same moment, and the second one would put the results the first one just wrote together with the account's
   * once more. The page passes the browser's Web Locks; tests may pass none.
   */
  lock?: <T>(fn: () => Promise<T>) => Promise<T>;
}

export function createSyncEngine(parts: SyncEngineParts) {
  const { client, storage, getSession, lock } = parts;
  let state: SyncState = { status: 'off', error: '', version: 0 };
  const listeners = new Set<() => void>();
  let running: Promise<void> | null = null;
  let again = false;

  const emit = () => listeners.forEach((l) => l());
  const setState = (patch: Partial<SyncState>) => {
    state = { ...state, ...patch };
    emit();
  };

  function readSaved(): Saved | null {
    try {
      const raw = storage.getItem(SYNC_STATE_KEY);
      const parsed = raw ? (JSON.parse(raw) as Partial<Saved>) : null;
      if (!parsed || typeof parsed.owner !== 'string' || !parsed.synced || typeof parsed.synced !== 'object') return null;
      return { owner: parsed.owner, synced: parsed.synced as Record<string, string> };
    } catch {
      return null;
    }
  }

  function writeSaved(saved: Saved | null): void {
    try {
      if (saved) storage.setItem(SYNC_STATE_KEY, JSON.stringify(saved));
      else storage.removeItem(SYNC_STATE_KEY);
    } catch {
      // storage blocked: nothing can be remembered, results simply stay where they are
    }
  }

  function readAside(): Record<string, Record<string, string>> {
    try {
      const parsed = JSON.parse(storage.getItem(SYNC_ASIDE_KEY) ?? 'null');
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
      const out: Record<string, Record<string, string>> = {};
      for (const [owner, values] of Object.entries(parsed as Record<string, unknown>)) {
        if (!values || typeof values !== 'object' || Array.isArray(values)) continue;
        const clean: Record<string, string> = {};
        for (const [key, raw] of Object.entries(values as Record<string, unknown>)) if (typeof raw === 'string') clean[key] = raw;
        if (Object.keys(clean).length > 0) out[owner] = clean;
      }
      return out;
    } catch {
      return {};
    }
  }

  /** False when the storage is full or blocked. */
  function writeAside(aside: Record<string, Record<string, string>>): boolean {
    try {
      const owners = Object.keys(aside);
      for (const old of owners.slice(0, Math.max(0, owners.length - ASIDE_ACCOUNTS_KEPT))) delete aside[old];
      if (Object.keys(aside).length === 0) storage.removeItem(SYNC_ASIDE_KEY);
      else storage.setItem(SYNC_ASIDE_KEY, JSON.stringify(aside));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Somebody signs in who was a guest here. From now on this browser holds the results of the account, so what the guest did
   * (results, and a run that is not finished) is put aside until the account has been read: then it is known whether the account
   * is a new one, which gets it.
   */
  function putGuestAside(userId: string): void {
    const mine: Record<string, string> = {};
    for (const key of [...SYNCED.map((entry) => entry.key), ...IN_PROGRESS_KEYS]) {
      const raw = storage.getItem(key);
      if (raw !== null) mine[key] = raw;
    }
    // When it can not be put aside it stays where it is, as the account's: nothing is lost, and nothing is added up.
    if (Object.keys(mine).length > 0 && writeAside({ ...readAside(), [GUEST]: mine })) {
      for (const key of Object.keys(mine)) storage.removeItem(key);
      setState({ version: state.version + 1 });
    }
    writeSaved({ owner: userId, synced: {} });
  }

  /**
   * The results in this browser belong to an account that is not the one using it now: it signed out, or another one signs in.
   * What is on that account is removed; what is not (results that were not saved yet, runs that are not finished) is put aside for
   * it, so that its owner gets it back at the next sign-in.
   */
  function leaveOwner(saved: Saved): void {
    const aside = readAside();
    const mine = { ...(aside[saved.owner] ?? {}) };
    let removed = false;
    for (const { key, kind } of SYNCED) {
      const raw = storage.getItem(key);
      if (raw === null) continue;
      if (fingerprint(raw) !== (saved.synced[key] ?? '')) {
        mine[key] = key in mine ? serialize(mergeData(kind, parse(mine[key]), parse(raw), 'reconcile')) : raw;
      }
      storage.removeItem(key);
      removed = true;
    }
    for (const key of IN_PROGRESS_KEYS) {
      const raw = storage.getItem(key);
      if (raw === null) continue;
      mine[key] = raw;
      storage.removeItem(key);
      removed = true;
    }
    delete aside[saved.owner];
    if (Object.keys(mine).length > 0) aside[saved.owner] = mine; // most recent last
    writeAside(aside);
    writeSaved(null);
    setState({ status: 'off', error: '', version: removed ? state.version + 1 : state.version });
  }

  /**
   * What this account had not finished when it signed out here goes on. It is only in this browser, so it does not wait for the
   * account to be read.
   */
  function giveRunsBack(userId: string): void {
    const waiting = readAside();
    const mine = waiting[userId];
    const runs: Array<[string, string]> = [];
    for (const key of IN_PROGRESS_KEYS) {
      if (!mine || !(key in mine)) continue;
      // The same run played on after the sign-out, in another tab that was still open: that copy is the newer one.
      const later = waiting[GUEST]?.[key];
      if (storage.getItem(key) === null) runs.push([key, later !== undefined && sameRun(later, mine[key]) ? later : mine[key]]);
      delete mine[key];
    }
    if (runs.length === 0) return;
    if (Object.keys(mine).length === 0) delete waiting[userId];
    writeAside(waiting); // first, so there is room for them
    for (const [key, raw] of runs) storage.setItem(key, raw);
    setState({ version: state.version + 1 });
  }

  /** Results in this browser that were never put on an account (or changed since). */
  function localChanges(saved: Saved | null): string[] {
    return SYNCED.filter(({ key }) => fingerprint(storage.getItem(key)) !== (saved?.synced[key] ?? '')).map(({ key }) => key);
  }

  /** Nothing saved here that is not on the account yet. */
  function isClean(): boolean {
    const saved = readSaved();
    return !!saved && localChanges(saved).length === 0;
  }

  /** Nobody is signed in: the results of the account leave this browser, and the guest starts from nothing. */
  function becomeGuest(): void {
    const saved = readSaved();
    if (saved) leaveOwner(saved);
    else if (state.status !== 'off') setState({ status: 'off', error: '' });
    // Signed out before the account could be read: what the guest had done is still aside, and comes back.
    const waiting = readAside();
    const mine = waiting[GUEST];
    if (!mine) return;
    for (const [key, raw] of Object.entries(mine)) if (storage.getItem(key) === null) storage.setItem(key, raw);
    delete waiting[GUEST];
    writeAside(waiting);
    setState({ version: state.version + 1 });
  }

  async function runOnce(session: AuthSession): Promise<void> {
    const before = readSaved();
    if (before && before.owner !== session.userId) {
      // Left over from another account (it signed out before everything was saved): its results are put aside.
      leaveOwner(before);
    }
    if (!readSaved()) putGuestAside(session.userId);
    giveRunsBack(session.userId);

    const remote = await client.fetchAll(session);
    if (!remote.ok) {
      if (!remote.rejected) setState({ status: 'error', error: remote.error });
      return;
    }
    if (getSession()?.userId !== session.userId) return; // signed out or switched while waiting

    // Whose results are in this browser is read again, together with the results themselves: another tab may have changed the
    // account while this one waited.
    const saved = readSaved();
    if (saved && saved.owner !== session.userId) leaveOwner(saved);

    // The merge itself does not wait, so no result written meanwhile is lost.
    const plan: Array<{ key: string; kind: DataKind; value: unknown; raw: string; localRaw: string | null; empty: boolean }> = [];
    const toSave: Record<string, unknown> = {};
    // Results of this account that were put aside when it signed out come back now.
    const waiting = readAside();
    const aside = waiting[session.userId];
    // What was done as a guest goes to a new account, one with no results yet. An account that has some keeps only its own, and
    // of the guest's the games that were searched: the way from "sign in to solve them" to solving them.
    const guest = waiting[GUEST];
    const isNew = SYNCED.every(({ key, kind }) => isEmptyData(kind, remote.value[key]));
    const fromGuest = (key: string, kind: DataKind): unknown => {
      if (!guest || !(key in guest)) return null;
      if (isNew) return parse(guest[key]);
      return kind === 'games' ? guestGamesFor(remote.value[key], parse(guest[key])) : null;
    };
    for (const { key, kind } of SYNCED) {
      const localRaw = storage.getItem(key);
      const onAccount = remote.value[key];
      const theirs = aside && key in aside ? mergeData(kind, onAccount, parse(aside[key]), 'reconcile') : onAccount;
      const own = mergeData(kind, parse(localRaw), theirs, 'reconcile');
      const joining = fromGuest(key, kind);
      const value = joining === null ? own : mergeData(kind, own, joining, 'combine');
      const raw = serialize(value);
      const empty = isEmptyData(kind, value);
      plan.push({ key, kind, value, raw, localRaw, empty });
      // Saved when the account does not have exactly this yet.
      if (!empty && serialize(mergeData(kind, onAccount, onAccount, 'reconcile')) !== raw) toSave[key] = value;
    }

    // The account is written first: if that fails nothing here changes, so trying again is safe.
    if (Object.keys(toSave).length > 0) {
      const saveResult = await client.save(session, toSave);
      if (!saveResult.ok) {
        if (!saveResult.rejected) setState({ status: 'error', error: saveResult.error });
        return;
      }
      if (getSession()?.userId !== session.userId) return;
    }

    // The results that were put aside are on the account now. An unfinished run is not a result: a new account goes on with it
    // here, unless one was started meanwhile.
    if (aside || guest) {
      if (guest && isNew) for (const key of IN_PROGRESS_KEYS) if (key in guest && storage.getItem(key) === null) storage.setItem(key, guest[key]);
      const left = readAside();
      delete left[session.userId];
      delete left[GUEST];
      writeAside(left);
    }

    // Now the browser gets the same results. A result written while waiting is kept (and saved next time).
    const synced: Record<string, string> = {};
    let changedHere = false;
    for (const { key, kind, value, raw, localRaw, empty } of plan) {
      if (empty) {
        synced[key] = fingerprint(localRaw);
        continue;
      }
      const now = storage.getItem(key);
      const current = serialize(parse(now));
      if (now === localRaw) {
        if (current !== raw) {
          storage.setItem(key, raw);
          changedHere = true;
        }
      } else {
        const together = serialize(mergeData(kind, parse(now), value, 'reconcile'));
        if (together !== current) {
          storage.setItem(key, together);
          changedHere = true;
        }
      }
      // What the account has: the local text when it means the same, else the text written above.
      synced[key] = now === localRaw && current === raw ? fingerprint(now) : fingerprint(raw);
    }
    writeSaved({ owner: session.userId, synced });
    setState({ status: 'saved', error: '', version: changedHere ? state.version + 1 : state.version });
  }

  /** Reads the account, puts the results together, and saves what the account does not have yet. */
  function syncNow(): Promise<void> {
    const session = getSession();
    if (!session) return Promise.resolve();
    if (running) {
      again = true;
      return running;
    }
    if (state.status !== 'saved') setState({ status: 'syncing' });
    running = (async () => {
      try {
        do {
          again = false;
          const current = getSession();
          if (!current) break;
          // One tab at a time: the session is read again once it is this tab's turn.
          await (lock
            ? lock(async () => {
                const turn = getSession();
                if (turn) await runOnce(turn);
              })
            : runOnce(current));
        } while (again);
      } finally {
        running = null;
      }
    })();
    return running;
  }

  return {
    getState: () => state,
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    syncNow,
    /** True when this browser holds results that are not on the signed-in account yet. */
    hasUnsaved(): boolean {
      const session = getSession();
      const saved = readSaved();
      if (!session) return false;
      const waiting = readAside();
      return !saved || saved.owner !== session.userId || localChanges(saved).length > 0 || GUEST in waiting || session.userId in waiting;
    },
    /** Resolves when the sync that is running (if any) has ended. */
    settled: (): Promise<void> => running ?? Promise.resolve(),
    becomeGuest,
    isClean,
  };
}

export type SyncEngine = ReturnType<typeof createSyncEngine>;
