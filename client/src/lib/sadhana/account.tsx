import { getDeviceId } from "@/lib/device-id";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Activity, DayEntries, SadhanaState, addDays, dayCompletion, getStats, regimenStreak, regimenValidThrough, streakValidThrough } from "./core";
import { useSadhana } from "./store";

const STATE_TYPE = "application/vnd.sadhana+json";
const SYNC_DELAY_MS = 2000;

export interface ShareLink {
  id: string;
  url: string;
  activityId: string | null;
  createdAt: string;
}

export interface Account {
  id: string;
  displayName: string;
  updatedAt: number | null;
  shares: ShareLink[];
}

export interface AccountConfig {
  enabled: boolean;
  googleClientId: string;
  appleServicesId: string;
  nonce: string;
}

export interface ActivitySummary {
  id: string;
  kind: Activity["kind"];
  name: Activity["name"];
  unit: Activity["unit"];
  dailyTarget: number;
  totalTarget: number | null;
  total: number;
  percent: number | null;
  streak: number;
  bestStreak: number;
  validThrough: string;
  activeDays: number;
}

export interface ShareSummary {
  asOf: string;
  regimen: { streak: number; validThrough: string; weekDone: number; weekDue: number };
  activities: ActivitySummary[];
}

interface AccountStore {
  config: AccountConfig | null;
  account: Account | null;
  ready: boolean;
  signIn: (provider: "google" | "apple", idToken: string, displayName?: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  rename: (displayName: string) => Promise<void>;
  share: (activityId: string | null) => Promise<ShareLink>;
  revoke: (shareId: string) => Promise<void>;
  refreshNonce: () => Promise<string>;
}

export const REMINDER_FLAG = "sadhana-reminder";

const AccountContext = createContext<AccountStore | undefined>(undefined);

/**
 * Calls the Sadhana API with the session cookie and this device's id, throwing on any non-success status.
 */
export async function api<T>(method: string, path: string, body?: unknown, contentType = "application/json"): Promise<T> {
  const response = await fetch(`/api/sadhana${path}`, {
    method,
    credentials: "same-origin",
    headers: { "X-Device-Id": getDeviceId(), ...(body === undefined ? {} : { "Content-Type": contentType }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw Object.assign(new Error(`Sadhana API ${response.status}`), { status: response.status });
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}

/**
 * Builds the only data a share page can show: per-practice totals and streaks, each with the day it lapses.
 */
export function buildSummary(activities: Activity[], entries: Record<string, DayEntries>, today: string): ShareSummary {
  const week = [0, 1, 2, 3, 4, 5, 6].map(back => dayCompletion(activities, entries, addDays(today, -back)));
  return {
    asOf: today,
    regimen: {
      streak: regimenStreak(activities, entries, today),
      validThrough: regimenValidThrough(activities, entries, today),
      weekDone: week.filter(ratio => ratio !== null && ratio >= 1).length,
      weekDue: week.filter(ratio => ratio !== null).length,
    },
    activities: activities.map(activity => {
      const days = entries[activity.id] || {};
      const stats = getStats(activity, days, today);
      return {
        id: activity.id,
        kind: activity.kind,
        name: activity.name,
        unit: activity.unit,
        dailyTarget: Math.max(1, activity.dailyTarget),
        totalTarget: activity.totalTarget && activity.totalTarget > 0 ? activity.totalTarget : null,
        total: stats.total,
        percent: stats.percent,
        streak: stats.streak,
        bestStreak: stats.bestStreak,
        validThrough: streakValidThrough(activity, days, today),
        activeDays: stats.activeDays,
      };
    }),
  };
}

/**
 * Builds the copy of the sadhana kept in the account: practices, logs and sessions.
 *
 * Questionnaire answers are left out, as is each practice's "why" line, which restates them.
 */
export function buildBackup(state: SadhanaState): SadhanaState {
  return { activities: state.activities.map(({ why, ...rest }) => rest), entries: state.entries, sessions: state.sessions, bookmarks: state.bookmarks };
}

/**
 * Holds the signed-in account and keeps its copy of the sadhana in step with this device.
 *
 * On sign-in the newer of the two copies wins as a whole; after that every local change is uploaded.
 */
export function AccountProvider({ children }: { children: ReactNode }) {
  const { activities, entries, sessions, bookmarks, today, updatedAt, ownerId, replaceAll, claim, release } = useSadhana();
  const [config, setConfig] = useState<AccountConfig | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [ready, setReady] = useState(false);
  const [reconciled, setReconciled] = useState(false);
  const synced = useRef<number | null>(null);

  const accountId = account?.id;

  useEffect(() => {
    (async () => {
      try {
        const loaded = await api<AccountConfig>("GET", "/config");
        setConfig(loaded);
        if (loaded.enabled) setAccount(await api<Account>("GET", "/me"));
      } catch {
        setConfig(current => current || { enabled: false, googleClientId: "", appleServicesId: "", nonce: "" });
      } finally {
        setReady(true);
      }
    })();
  }, []);

  /**
   * Uploads this device's sadhana with its share summary.
   *
   * If another device uploaded since this one last synced, the server refuses and its copy replaces this one.
   */
  const upload = useCallback(async () => {
    if (!accountId) return;
    const body = { updatedAt, baseUpdatedAt: synced.current, state: buildBackup({ activities, entries, sessions, bookmarks }), summary: buildSummary(activities, entries, today) };
    const response = await fetch("/api/sadhana/state", { method: "PUT", credentials: "same-origin", headers: { "Content-Type": STATE_TYPE }, body: JSON.stringify(body) });
    if (response.status === 409) {
      const remote = (await response.json()) as { updatedAt: number; state: SadhanaState };
      synced.current = remote.updatedAt;
      replaceAll(remote.state, remote.updatedAt, accountId);
      return;
    }
    if (!response.ok) throw new Error(`Sadhana API ${response.status}`);
    synced.current = updatedAt;
  }, [accountId, activities, entries, sessions, bookmarks, today, updatedAt, replaceAll]);

  /**
   * Compares this device's copy with the account's and keeps the account's when it has changed since the last sync.
   */
  const reconcile = useCallback(async (id: string, local: { updatedAt: number; ownerId?: string }) => {
    const mine = local.ownerId === undefined || local.ownerId === id;
    try {
      const remote = await api<{ updatedAt: number; state: SadhanaState }>("GET", "/state");
      const changedElsewhere = synced.current !== null && remote.updatedAt !== synced.current;
      if (!mine || changedElsewhere || remote.updatedAt > local.updatedAt) {
        synced.current = remote.updatedAt;
        replaceAll(remote.state, remote.updatedAt, id);
      } else {
        synced.current = remote.updatedAt;
        claim(id);
      }
    } catch (error) {
      if ((error as { status?: number }).status !== 404) throw error;
      synced.current = null;
      claim(id);
    }
  }, [replaceAll, claim]);

  const latest = useRef({ updatedAt, ownerId });
  latest.current = { updatedAt, ownerId };

  useEffect(() => {
    if (!accountId) {
      setReconciled(false);
      synced.current = null;
      return;
    }
    let cancelled = false;
    reconcile(accountId, latest.current)
      .then(() => {
        if (!cancelled) setReconciled(true);
      })
      .catch(() => {});
    /**
     * Pulls the account's copy again when the tab comes back into view, in case another device changed it.
     */
    const refocus = () => {
      if (document.visibilityState === "visible") reconcile(accountId, latest.current).catch(() => {});
    };
    document.addEventListener("visibilitychange", refocus);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", refocus);
    };
  }, [accountId, reconcile]);

  useEffect(() => {
    if (!accountId || !reconciled || ownerId !== accountId || activities.length === 0) return;
    if (synced.current !== null && updatedAt <= synced.current) return;
    const timer = setTimeout(() => upload().catch(() => {}), SYNC_DELAY_MS);
    return () => clearTimeout(timer);
  }, [accountId, reconciled, ownerId, updatedAt, activities.length, upload]);

  /**
   * Exchanges a provider's ID token for a session on this site.
   */
  const signIn = useCallback(async (provider: "google" | "apple", idToken: string, displayName?: string) => {
    setAccount(await api<Account>("POST", "/auth/session", { provider, idToken, displayName }));
  }, []);

  /**
   * Fetches a fresh nonce for the next sign-in attempt.
   */
  const refreshNonce = useCallback(async () => {
    const loaded = await api<AccountConfig>("GET", "/config");
    setConfig(loaded);
    return loaded.nonce;
  }, []);

  /**
   * Uploads any pending change, then ends the session on this device.
   */
  const signOut = useCallback(async () => {
    if (activities.length > 0 && (synced.current === null || updatedAt > synced.current)) await upload().catch(() => {});
    await api("POST", "/auth/logout");
    localStorage.removeItem(REMINDER_FLAG);
    setAccount(null);
  }, [activities.length, updatedAt, upload]);

  /**
   * Erases the account, its copy of the sadhana and every share link. Sadhana on this device is kept.
   */
  const deleteAccount = useCallback(async () => {
    await api("DELETE", "/me");
    localStorage.removeItem(REMINDER_FLAG);
    release();
    setAccount(null);
  }, [release]);

  /**
   * Changes the name shown on share pages.
   */
  const rename = useCallback(async (displayName: string) => {
    setAccount(await api<Account>("PATCH", "/me", { displayName }));
  }, []);

  /**
   * Uploads the latest progress and returns a public link for one practice, or for the whole regimen when given null.
   */
  const share = useCallback(async (activityId: string | null) => {
    await upload();
    const link = await api<ShareLink>("POST", "/shares", { activityId });
    setAccount(prev => (prev ? { ...prev, shares: [...prev.shares.filter(s => s.id !== link.id), link] } : prev));
    return link;
  }, [upload]);

  /**
   * Revokes a share link so its page stops working.
   */
  const revoke = useCallback(async (shareId: string) => {
    await api("DELETE", `/shares/${shareId}`);
    setAccount(prev => (prev ? { ...prev, shares: prev.shares.filter(s => s.id !== shareId) } : prev));
  }, []);

  return (
    <AccountContext.Provider value={{ config, account, ready, signIn, signOut, deleteAccount, rename, share, revoke, refreshNonce }}>
      {children}
    </AccountContext.Provider>
  );
}

/**
 * Returns the account store.
 */
export function useAccount(): AccountStore {
  const store = useContext(AccountContext);
  if (!store) throw new Error("useAccount must be used within an AccountProvider");
  return store;
}
