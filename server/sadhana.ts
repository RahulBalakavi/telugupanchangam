import { randomBytes } from "node:crypto";
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";
import { sadhanaShares, sadhanaSnapshots, sadhanaUsers } from "../shared/models/sadhana";
import { deleteReminder, ensureReminderTable, getReminder, reminderSchema, saveReminder, sendDueReminders, type ReminderPayload } from "./sadhana-reminders";
import { SESSION_TTL_MS, createSession, fetchJwksCached, issueNonce, readSession, verifyIdToken, type Jwks, type Provider } from "./sadhana-auth";

const SITE = "https://mytelugupanchangam.space";
const COOKIE = "sadhana_session";
const BROWSER_COOKIE = "sadhana_browser";
const BROWSER_TTL_MS = 365 * 24 * 60 * 60 * 1000;
const STATE_TYPE = "application/vnd.sadhana+json";
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const DEVICE_ID = /^[A-Za-z0-9-]{16,64}$/;
const REMINDER_CHECK_MS = 5 * 60 * 1000;

export interface SadhanaConfig {
  secret: string;
  googleClientId: string;
  appleServicesId: string;
  switchedOff?: boolean;
  fetchJwks: (url: string) => Promise<Jwks>;
  now: () => number;
  sendPush?: (deviceId: string, payload: ReminderPayload) => Promise<unknown>;
}

const bilingual = z.object({ en: z.string().max(120), te: z.string().max(120) }).strict();

const activitySummary = z
  .object({
    id: z.string().max(40),
    kind: z.enum(["count", "text", "check"]),
    name: bilingual,
    unit: bilingual,
    dailyTarget: z.number().int().min(1),
    totalTarget: z.number().int().min(1).nullable(),
    total: z.number().int().min(0),
    percent: z.number().int().min(0).max(100).nullable(),
    streak: z.number().int().min(0),
    bestStreak: z.number().int().min(0),
    validThrough: z.string().regex(DAY),
    activeDays: z.number().int().min(0),
  })
  .strict();

const summarySchema = z
  .object({
    asOf: z.string().regex(DAY),
    regimen: z
      .object({
        streak: z.number().int().min(0),
        validThrough: z.string().regex(DAY),
        weekDone: z.number().int().min(0).max(7),
        weekDue: z.number().int().min(0).max(7),
      })
      .strict(),
    activities: z.array(activitySummary).max(60),
  })
  .strict();

export type ShareSummary = z.infer<typeof summarySchema>;

const sessionSchema = z
  .object({ provider: z.enum(["google", "apple"]), idToken: z.string().min(20).max(5000), displayName: z.string().trim().max(60).optional() })
  .strict();
const stateSchema = z
  .object({ updatedAt: z.number().int().min(0), baseUpdatedAt: z.number().int().min(0).nullable(), state: z.record(z.unknown()), summary: summarySchema })
  .strict();
const nameSchema = z.object({ displayName: z.string().trim().min(1).max(60) }).strict();
const shareSchema = z.object({ activityId: z.string().max(40).nullable() }).strict();

/**
 * Reads the Sadhana account settings from the environment.
 */
export function sadhanaConfigFromEnv(): SadhanaConfig {
  return {
    secret: process.env.SADHANA_SESSION_SECRET || "",
    googleClientId: process.env.GOOGLE_CLIENT_ID || "",
    appleServicesId: process.env.APPLE_SERVICES_ID || "",
    switchedOff: /^(false|0|off|no)$/i.test((process.env.SADHANA_ENABLED || "").trim()),
    fetchJwks: fetchJwksCached,
    now: () => Date.now(),
  };
}

/**
 * Reports whether Sadhana is on: not switched off by SADHANA_ENABLED, and a session secret and at least one sign-in provider are configured.
 */
export function isEnabled(config: SadhanaConfig): boolean {
  return !config.switchedOff && config.secret.length >= 32 && (config.googleClientId.length > 0 || config.appleServicesId.length > 0);
}

/**
 * Returns a new unguessable identifier with at least 128 bits of randomness.
 */
function newId(): string {
  return randomBytes(18).toString("base64url");
}

/**
 * Reads one cookie from the request without a cookie-parsing dependency.
 */
function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.headers.cookie || "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

/**
 * Returns today's date in the latest timezone on Earth, so a streak is never called lapsed early.
 */
function latestToday(now: number): string {
  return new Date(now + 14 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * Narrows a stored summary to what one share link may show, zeroing streaks that have lapsed.
 */
export function publicView(summary: ShareSummary, activityId: string | null, now: number) {
  const today = latestToday(now);
  const live = (streak: number, validThrough: string) => (today > validThrough ? 0 : streak);
  return {
    asOf: summary.asOf,
    regimen: activityId ? null : { ...summary.regimen, streak: live(summary.regimen.streak, summary.regimen.validThrough) },
    activities: summary.activities
      .filter(activity => !activityId || activity.id === activityId)
      .map(activity => ({ ...activity, streak: live(activity.streak, activity.validThrough) })),
  };
}

/**
 * Looks up what a share link shows, or null when the link is unknown, revoked or has nothing uploaded yet.
 */
export async function loadShare(shareId: string, now: number) {
  const [row] = await db
    .select({ activityId: sadhanaShares.activityId, displayName: sadhanaUsers.displayName, summary: sadhanaSnapshots.summary })
    .from(sadhanaShares)
    .innerJoin(sadhanaUsers, eq(sadhanaUsers.id, sadhanaShares.userId))
    .innerJoin(sadhanaSnapshots, eq(sadhanaSnapshots.userId, sadhanaShares.userId))
    .where(and(eq(sadhanaShares.id, shareId), isNull(sadhanaShares.revokedAt)));
  if (!row) return null;
  const parsed = summarySchema.safeParse(row.summary);
  if (!parsed.success) return null;
  return { displayName: row.displayName, ...publicView(parsed.data, row.activityId, now) };
}

/**
 * Creates the Sadhana tables if they are missing, as the other optional features of this server do.
 */
async function ensureTables(): Promise<void> {
  await db.execute(sql`CREATE TABLE IF NOT EXISTS sadhana_users (
    id varchar(32) PRIMARY KEY,
    provider varchar(10) NOT NULL,
    subject varchar(255) NOT NULL,
    display_name varchar(60) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`);
  await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS sadhana_users_identity ON sadhana_users (provider, subject)`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS sadhana_snapshots (
    user_id varchar(32) PRIMARY KEY REFERENCES sadhana_users(id) ON DELETE CASCADE,
    state jsonb NOT NULL,
    summary jsonb NOT NULL,
    updated_at bigint NOT NULL,
    synced_at timestamptz NOT NULL DEFAULT now()
  )`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS sadhana_shares (
    id varchar(32) PRIMARY KEY,
    user_id varchar(32) NOT NULL REFERENCES sadhana_users(id) ON DELETE CASCADE,
    activity_id varchar(40),
    created_at timestamptz NOT NULL DEFAULT now(),
    revoked_at timestamptz
  )`);
}

/**
 * Returns the account as the client sees it: name, last upload time and active share links.
 */
async function accountOf(userId: string) {
  const [user] = await db.select().from(sadhanaUsers).where(eq(sadhanaUsers.id, userId));
  if (!user) return null;
  const [snapshot] = await db.select({ updatedAt: sadhanaSnapshots.updatedAt }).from(sadhanaSnapshots).where(eq(sadhanaSnapshots.userId, userId));
  const shares = await db
    .select()
    .from(sadhanaShares)
    .where(and(eq(sadhanaShares.userId, userId), isNull(sadhanaShares.revokedAt)));
  return {
    id: user.id,
    displayName: user.displayName,
    updatedAt: snapshot?.updatedAt ?? null,
    shares: shares.map(share => ({ id: share.id, url: `${SITE}/s/${share.id}`, activityId: share.activityId, createdAt: share.createdAt.toISOString() })),
  };
}

/**
 * Registers Sadhana accounts, backup and share links under /api/sadhana.
 *
 * While accounts are not configured the config endpoint says so and every other route answers 503,
 * so the rest of the site is unaffected.
 */
export async function registerSadhana(app: Express, config: SadhanaConfig = sadhanaConfigFromEnv()): Promise<void> {
  const enabled = isEnabled(config);
  const base = "/api/sadhana";

  if (enabled) {
    try {
      await ensureTables();
      await ensureReminderTable();
    } catch (error) {
      console.error("Could not initialize Sadhana tables:", error);
    }
  }

  app.get(`${base}/config`, (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    let browserId = "";
    if (enabled) {
      browserId = readCookie(req, BROWSER_COOKIE) || "";
      if (!/^[\w-]{24}$/.test(browserId)) {
        browserId = newId();
        res.cookie(BROWSER_COOKIE, browserId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: BROWSER_TTL_MS });
      }
    }
    res.json({
      enabled,
      googleClientId: enabled ? config.googleClientId : "",
      appleServicesId: enabled ? config.appleServicesId : "",
      nonce: enabled ? issueNonce(config.secret, config.now(), browserId) : "",
    });
  });

  app.use(base, (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    if (!enabled) {
      res.status(503).json({ error: "Sadhana accounts are not available" });
      return;
    }
    const origin = req.header("Origin");
    if (req.method !== "GET" && origin && new URL(origin).host !== req.header("Host")) {
      res.status(403).json({ error: "Origin not allowed" });
      return;
    }
    next();
  });

  /**
   * Resolves the signed-in user from the session cookie, rejecting forged, expired and deleted accounts.
   */
  const requireUser = async (req: Request, res: Response, next: NextFunction) => {
    const userId = readSession(readCookie(req, COOKIE), config.secret, config.now());
    const [user] = userId ? await db.select({ id: sadhanaUsers.id }).from(sadhanaUsers).where(eq(sadhanaUsers.id, userId)) : [];
    if (!user) {
      res.status(401).json({ error: "Sign in to continue" });
      return;
    }
    res.locals.userId = user.id;
    next();
  };

  /**
   * Writes or clears the session cookie.
   */
  const setCookie = (res: Response, value: string, maxAgeMs: number) => {
    res.cookie(COOKIE, value, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: maxAgeMs });
  };

  app.post(`${base}/auth/session`, async (req, res) => {
    const parsed = sessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "A provider and ID token are required" });
      return;
    }
    const provider: Provider = parsed.data.provider;
    const audience = provider === "google" ? config.googleClientId : config.appleServicesId;
    try {
      if (!audience) throw new Error("Provider not configured");
      const identity = await verifyIdToken(provider, parsed.data.idToken, { audiences: [audience], secret: config.secret, now: config.now(), fetchJwks: config.fetchJwks, browserId: readCookie(req, BROWSER_COOKIE) || "" });
      const displayName = (identity.name || parsed.data.displayName || "Sadhaka").slice(0, 60);
      await db.insert(sadhanaUsers).values({ id: newId(), provider, subject: identity.subject, displayName }).onConflictDoNothing();
      const [user] = await db.select().from(sadhanaUsers).where(and(eq(sadhanaUsers.provider, provider), eq(sadhanaUsers.subject, identity.subject)));
      setCookie(res, createSession(user.id, config.secret, config.now()), SESSION_TTL_MS);
      res.json(await accountOf(user.id));
    } catch {
      res.status(401).json({ error: "Could not verify the sign-in" });
    }
  });

  /**
   * Reads the device id the browser sends, or null when it is missing or malformed.
   */
  const deviceOf = (req: Request): string | null => {
    const id = req.header("X-Device-Id");
    return id && DEVICE_ID.test(id) ? id : null;
  };

  app.post(`${base}/auth/logout`, async (req, res) => {
    const userId = readSession(readCookie(req, COOKIE), config.secret, config.now());
    const deviceId = deviceOf(req);
    if (userId && deviceId) await deleteReminder(deviceId, userId);
    setCookie(res, "", 0);
    res.status(204).end();
  });

  app.get(`${base}/me`, requireUser, async (_req, res) => {
    res.json(await accountOf(res.locals.userId));
  });

  app.patch(`${base}/me`, requireUser, async (req, res) => {
    const parsed = nameSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "A display name of 1 to 60 characters is required" });
      return;
    }
    await db.update(sadhanaUsers).set({ displayName: parsed.data.displayName }).where(eq(sadhanaUsers.id, res.locals.userId));
    res.json(await accountOf(res.locals.userId));
  });

  app.delete(`${base}/me`, requireUser, async (_req, res) => {
    await db.delete(sadhanaUsers).where(eq(sadhanaUsers.id, res.locals.userId));
    setCookie(res, "", 0);
    res.status(204).end();
  });

  app.get(`${base}/state`, requireUser, async (_req, res) => {
    const [snapshot] = await db.select().from(sadhanaSnapshots).where(eq(sadhanaSnapshots.userId, res.locals.userId));
    if (!snapshot) {
      res.status(404).json({ error: "Nothing has been uploaded yet" });
      return;
    }
    res.json({ updatedAt: snapshot.updatedAt, state: snapshot.state });
  });

  app.put(`${base}/state`, requireUser, express.json({ limit: "1mb", type: STATE_TYPE }), async (req, res) => {
    const parsed = stateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "The upload is not in the expected shape" });
      return;
    }
    const { updatedAt, baseUpdatedAt, state, summary } = parsed.data;
    const [current] = await db.select().from(sadhanaSnapshots).where(eq(sadhanaSnapshots.userId, res.locals.userId));
    if (current && current.updatedAt !== baseUpdatedAt) {
      res.status(409).json({ updatedAt: current.updatedAt, state: current.state });
      return;
    }
    await db
      .insert(sadhanaSnapshots)
      .values({ userId: res.locals.userId, state, summary, updatedAt })
      .onConflictDoUpdate({ target: sadhanaSnapshots.userId, set: { state, summary, updatedAt, syncedAt: new Date() } });
    res.json({ updatedAt });
  });

  app.post(`${base}/shares`, requireUser, async (req, res) => {
    const parsed = shareSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "An activity id, or null for the whole regimen, is required" });
      return;
    }
    const scope = parsed.data.activityId;
    const same = scope === null ? isNull(sadhanaShares.activityId) : eq(sadhanaShares.activityId, scope);
    const where = and(eq(sadhanaShares.userId, res.locals.userId), isNull(sadhanaShares.revokedAt), same);
    let [share] = await db.select().from(sadhanaShares).where(where);
    if (!share) [share] = await db.insert(sadhanaShares).values({ id: newId(), userId: res.locals.userId, activityId: scope }).returning();
    res.json({ id: share.id, url: `${SITE}/s/${share.id}`, activityId: share.activityId, createdAt: share.createdAt.toISOString() });
  });

  app.delete(`${base}/shares/:shareId`, requireUser, async (req, res) => {
    const revoked = await db
      .update(sadhanaShares)
      .set({ revokedAt: new Date() })
      .where(and(eq(sadhanaShares.id, String(req.params.shareId)), eq(sadhanaShares.userId, res.locals.userId), isNull(sadhanaShares.revokedAt)))
      .returning({ id: sadhanaShares.id });
    res.status(revoked.length > 0 ? 204 : 404).end();
  });

  app.get(`${base}/reminder`, requireUser, async (req, res) => {
    const deviceId = deviceOf(req);
    if (!deviceId) {
      res.status(400).json({ error: "A device id is required" });
      return;
    }
    res.json({ reminder: await getReminder(res.locals.userId, deviceId) });
  });

  app.put(`${base}/reminder`, requireUser, async (req, res) => {
    const deviceId = deviceOf(req);
    const parsed = reminderSchema.safeParse(req.body);
    if (!deviceId || !parsed.success) {
      res.status(400).json({ error: "A device id, a time, a timezone and a language are required" });
      return;
    }
    await saveReminder(res.locals.userId, deviceId, parsed.data, config.now());
    res.json({ reminder: parsed.data });
  });

  app.delete(`${base}/reminder`, requireUser, async (req, res) => {
    const deviceId = deviceOf(req);
    if (!deviceId) {
      res.status(400).json({ error: "A device id is required" });
      return;
    }
    await deleteReminder(deviceId, res.locals.userId);
    res.status(204).end();
  });

  const sendPush = config.sendPush;
  if (enabled && sendPush) {
    setInterval(() => {
      sendDueReminders(config.now(), sendPush).catch(error => console.error("Sadhana reminders failed:", error));
    }, REMINDER_CHECK_MS).unref();
  }

  app.get(`${base}/public/:shareId`, async (req, res) => {
    const shared = await loadShare(String(req.params.shareId), config.now());
    if (!shared) {
      res.status(404).json({ error: "This link is no longer available" });
      return;
    }
    res.json(shared);
  });
}
