import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ActiveSession, Activity, Bookmark, NewActivity, SadhanaState, Session, UnitOption, dateKey, unitFields, withTarget } from "./core";
import type { Profile, RegimenItem } from "./regimen";

const STORAGE_KEY = "sadhana-v1";
const GOTRA_KEY = "sankalpam_gotra";
const MAX_SESSIONS = 200;

interface StoredState extends SadhanaState {
  profile?: Profile;
  updatedAt: number;
  ownerId?: string;
}

interface SadhanaStore {
  activities: Activity[];
  entries: SadhanaState["entries"];
  sessions: Session[];
  bookmarks: Record<string, Bookmark>;
  today: string;
  profile?: Profile;
  active?: ActiveSession;
  updatedAt: number;
  ownerId?: string;
  replaceAll: (state: SadhanaState, updatedAt: number, ownerId: string) => void;
  claim: (ownerId: string) => void;
  release: () => void;
  setProfile: (profile: Profile) => void;
  applyRegimen: (items: RegimenItem[]) => void;
  startSession: () => void;
  finishSession: (done: number, planned: number) => void;
  addActivity: (input: NewActivity) => string;
  updateActivity: (id: string, partial: Partial<NewActivity>) => void;
  removeActivity: (id: string) => void;
  setUnit: (id: string, option: UnitOption) => void;
  logAmount: (id: string, delta: number, day?: string) => void;
  setBookmark: (textId: string, bookmark: Bookmark) => void;
}

const SadhanaContext = createContext<SadhanaStore | undefined>(undefined);

/**
 * Returns a new unique id for an activity or session.
 */
function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Reads the saved sadhana from this browser, falling back to an empty one.
 */
function load(): StoredState {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { ...parsed, activities: parsed.activities || [], entries: parsed.entries || {}, sessions: parsed.sessions || [], bookmarks: parsed.bookmarks || {}, updatedAt: parsed.updatedAt || 0 };
  } catch {
    return { activities: [], entries: {}, sessions: [], bookmarks: {}, updatedAt: 0 };
  }
}

/**
 * Returns the amount a text may still log on a day, given its overall goal.
 */
function clampToGoal(activity: Activity, days: Record<string, number>, day: string, next: number): number {
  if (activity.kind !== "text" || !activity.totalTarget) return Math.max(0, next);
  const others = Object.keys(days).reduce((sum, key) => (key === day ? sum : sum + days[key]), 0);
  return Math.max(0, Math.min(next, activity.totalTarget - others));
}

/**
 * Holds sadhana practices, their daily logs and sessions, saved in this browser only.
 */
export function SadhanaProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredState>(load);
  const [today, setToday] = useState(() => dateKey(new Date()));

  /**
   * Applies a change and stamps the time, which is how the newer of this device's copy and the account's copy is told apart.
   */
  const change = useCallback((update: (prev: StoredState) => StoredState) => {
    setState(prev => {
      const next = update(prev);
      return next === prev ? prev : { ...next, updatedAt: Date.now() };
    });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  useEffect(() => {
    /**
     * Recomputes which civil day is today.
     */
    const refresh = () => setToday(dateKey(new Date()));
    const timer = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  /**
   * Creates an activity and returns its id.
   */
  const addActivity = useCallback((input: NewActivity) => {
    const activity: Activity = { ...input, id: newId(), createdOn: dateKey(new Date()) };
    change(prev => ({ ...prev, activities: [...prev.activities, activity] }));
    return activity.id;
  }, [change]);

  /**
   * Changes an activity's settings; a new daily target takes effect today and leaves past days as they were judged.
   */
  const updateActivity = useCallback((id: string, partial: Partial<NewActivity>) => {
    change(prev => ({
      ...prev,
      activities: prev.activities.map(a =>
        a.id === id ? { ...withTarget(a, partial.dailyTarget ?? a.dailyTarget, dateKey(new Date())), ...partial } : a,
      ),
    }));
  }, [change]);

  /**
   * Deletes an activity and its log.
   */
  const removeActivity = useCallback((id: string) => {
    change(prev => {
      const entries = { ...prev.entries };
      delete entries[id];
      return { ...prev, activities: prev.activities.filter(a => a.id !== id), entries };
    });
  }, [change]);

  /**
   * Switches the unit a text is read in.
   *
   * Its log is cleared because the old amounts were in the old unit, and it starts afresh today so the cleared days are not counted as missed.
   */
  const setUnit = useCallback((id: string, option: UnitOption) => {
    change(prev => {
      const entries = { ...prev.entries };
      delete entries[id];
      return { ...prev, entries, activities: prev.activities.map(a => (a.id === id ? { ...a, ...unitFields(option), createdOn: dateKey(new Date()) } : a)) };
    });
  }, [change]);

  /**
   * Adds to or subtracts from the amount logged on a day, today by default.
   */
  const logAmount = useCallback((id: string, delta: number, day?: string) => {
    const key = day || dateKey(new Date());
    change(prev => {
      const activity = prev.activities.find(a => a.id === id);
      if (!activity) return prev;
      const days = prev.entries[id] || {};
      const amount = clampToGoal(activity, days, key, (days[key] || 0) + delta);
      if (amount === (days[key] || 0)) return prev;
      const nextDays = { ...days };
      if (amount > 0) nextDays[key] = amount;
      else delete nextDays[key];
      return { ...prev, entries: { ...prev.entries, [id]: nextDays } };
    });
  }, [change]);

  /**
   * Remembers where the reader left off in a text, keyed by the text so it survives a regimen change.
   */
  const setBookmark = useCallback((textId: string, bookmark: Bookmark) => {
    change(prev => {
      const saved = prev.bookmarks?.[textId];
      if (saved && saved.page === bookmark.page) return prev;
      return { ...prev, bookmarks: { ...prev.bookmarks, [textId]: bookmark } };
    });
  }, [change]);

  /**
   * Saves the questionnaire answers, sharing the gotra with the site's Sankalpam so it is asked for once.
   */
  const setProfile = useCallback((profile: Profile) => {
    change(prev => ({ ...prev, profile }));
    try {
      if (profile.gotra?.trim()) localStorage.setItem(GOTRA_KEY, profile.gotra.trim());
    } catch {}
  }, [change]);

  /**
   * Replaces the regimen with the given ordered list.
   *
   * Items match existing activities by id, or by catalog practice, and keep their history.
   * Activities left out are deleted with their history, and a text whose unit changed starts afresh.
   */
  const applyRegimen = useCallback((items: RegimenItem[]) => {
    const createdOn = dateKey(new Date());
    change(prev => {
      const kept = new Set<string>();
      const reset = new Set<string>();
      const activities = items.map(({ activityId, ...input }) => {
        const match = prev.activities.find(a => !kept.has(a.id) && (activityId ? a.id === activityId : !!a.catalogId && a.catalogId === input.catalogId));
        if (!match) return { ...input, id: newId(), createdOn };
        kept.add(match.id);
        if (match.unit.en !== input.unit.en) {
          reset.add(match.id);
          return { ...match, ...input, days: input.days, targetLog: undefined, createdOn };
        }
        return { ...match, ...input, days: input.days, targetLog: withTarget(match, input.dailyTarget, createdOn).targetLog };
      });
      const entries = { ...prev.entries };
      prev.activities.filter(a => !kept.has(a.id) || reset.has(a.id)).forEach(a => delete entries[a.id]);
      return { ...prev, activities, entries };
    });
  }, [change]);

  /**
   * Starts timing today's session unless one is already running.
   */
  const startSession = useCallback(() => {
    const day = dateKey(new Date());
    change(prev => (prev.active?.day === day ? prev : { ...prev, active: { day, startedAt: Date.now() } }));
  }, [change]);

  /**
   * Ends the running session and records how long it took and how much of the day's plan was done.
   */
  const finishSession = useCallback((done: number, planned: number) => {
    change(prev => {
      if (!prev.active) return prev;
      const session: Session = { id: newId(), day: prev.active.day, startedAt: prev.active.startedAt, endedAt: Date.now(), done, planned };
      return { ...prev, active: undefined, sessions: [session, ...prev.sessions].slice(0, MAX_SESSIONS) };
    });
  }, [change]);

  /**
   * Replaces this device's sadhana with an account's copy, keeping the questionnaire answers that never leave the device.
   */
  const replaceAll = useCallback((incoming: SadhanaState, updatedAt: number, ownerId: string) => {
    setState(prev => ({
      activities: incoming.activities || [],
      entries: incoming.entries || {},
      sessions: incoming.sessions || [],
      bookmarks: incoming.bookmarks || {},
      profile: prev.ownerId && prev.ownerId !== ownerId ? undefined : prev.profile,
      updatedAt,
      ownerId,
    }));
  }, []);

  /**
   * Marks this device's sadhana as belonging to an account; data left by a different account is dropped first.
   */
  const claim = useCallback((ownerId: string) => {
    setState(prev => {
      if (prev.ownerId === ownerId) return prev;
      if (prev.ownerId) return { activities: [], entries: {}, sessions: [], bookmarks: {}, updatedAt: 0, ownerId };
      return { ...prev, ownerId };
    });
  }, []);

  /**
   * Detaches this device's sadhana from its account, so it survives the account being deleted.
   */
  const release = useCallback(() => {
    setState(prev => ({ ...prev, ownerId: undefined }));
  }, []);

  const active = state.active?.day === today ? state.active : undefined;

  return (
    <SadhanaContext.Provider
      value={{ activities: state.activities, entries: state.entries, sessions: state.sessions, bookmarks: state.bookmarks || {}, today, profile: state.profile, active, updatedAt: state.updatedAt, ownerId: state.ownerId, replaceAll, claim, release, setProfile, applyRegimen, startSession, finishSession, addActivity, updateActivity, removeActivity, setUnit, logAmount, setBookmark }}
    >
      {children}
    </SadhanaContext.Provider>
  );
}

/**
 * Returns the sadhana store.
 */
export function useSadhana(): SadhanaStore {
  const store = useContext(SadhanaContext);
  if (!store) throw new Error("useSadhana must be used within a SadhanaProvider");
  return store;
}

/**
 * Returns the gotra already entered for the site's Sankalpam, if any.
 */
export function savedGotra(): string {
  try {
    return localStorage.getItem(GOTRA_KEY) || "";
  } catch {
    return "";
  }
}
