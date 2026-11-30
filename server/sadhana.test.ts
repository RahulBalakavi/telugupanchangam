import assert from "node:assert/strict";
import { createSign, generateKeyPairSync } from "node:crypto";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import test from "node:test";
import express from "express";
import { sql } from "drizzle-orm";
import { db, pool } from "./db";
import { registerSadhana, type SadhanaConfig, isEnabled } from "./sadhana";
import { dueDay, sendDueReminders } from "./sadhana-reminders";

const GOOGLE = "test-client.apps.googleusercontent.com";
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const other = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwks = { keys: [{ ...publicKey.export({ format: "jwk" }), kid: "k1" }] };
let clock = Date.parse("2026-11-29T18:00:00Z");

const config: SadhanaConfig = {
  secret: "test-secret-that-is-at-least-32-chars-long",
  googleClientId: GOOGLE,
  appleServicesId: "",
  fetchJwks: async () => jwks,
  now: () => clock,
};

/**
 * Signs an ID token the way a provider would, with any claims overridden.
 */
function idToken(claims: Record<string, unknown>, key = privateKey): string {
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const body = `${encode({ alg: "RS256", kid: "k1" })}.${encode({ iss: "https://accounts.google.com", aud: GOOGLE, sub: "user-1", name: "Rahul", exp: Math.floor(clock / 1000) + 600, ...claims })}`;
  return `${body}.${createSign("RSA-SHA256").update(body).sign(key).toString("base64url")}`;
}

const summary = {
  asOf: "2026-11-29",
  regimen: { streak: 6, validThrough: "2026-11-30", weekDone: 6, weekDue: 7 },
  activities: [
    { id: "a1", kind: "count", name: { en: "Om Namah Shivaya", te: "ఓం నమః శివాయ" }, unit: { en: "counts", te: "జపాలు" }, dailyTarget: 108, totalTarget: null, total: 1404, percent: null, streak: 13, bestStreak: 13, validThrough: "2026-11-30", activeDays: 13 },
    { id: "a2", kind: "text", name: { en: "Bhagavad Gita", te: "భగవద్గీత" }, unit: { en: "chapters", te: "అధ్యాయాలు" }, dailyTarget: 1, totalTarget: 18, total: 7, percent: 38, streak: 2, bestStreak: 4, validThrough: "2026-11-30", activeDays: 7 },
  ],
};

test("sadhana accounts: sign-in checks, sync, share links, stale streaks and deletion", async () => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/telugupanchangam_sadhana_test");
  const app = express();
  app.use(express.json());
  await registerSadhana(app, config);
  await db.execute(sql`TRUNCATE sadhana_users CASCADE`);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  let cookie = "";
  let browser = "";

  /**
   * Calls the API with the session cookie, as the browser would.
   */
  const call = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
    fetch(`${origin}/api/sadhana${path}`, {
      method,
      headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(cookie || browser ? { Cookie: [cookie, browser].filter(Boolean).join("; ") } : {}), ...headers },
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    });

  /**
   * Fetches a fresh server-issued nonce.
   */
  const nonce = async () => {
    const response = await call("GET", "/config");
    const issued = response.headers.get("set-cookie");
    if (issued) browser = issued.split(";")[0];
    return (await response.json()).nonce as string;
  };

  /**
   * Attempts a sign-in with the given token claims and returns the HTTP status.
   */
  const signIn = async (claims: Record<string, unknown>, key = privateKey) =>
    call("POST", "/auth/session", { provider: "google", idToken: idToken({ nonce: await nonce(), ...claims }, key) });

  try {
    assert.equal((await call("GET", "/me")).status, 401);
    assert.equal((await signIn({ aud: "someone-else" })).status, 401, "wrong audience");
    assert.equal((await signIn({ iss: "https://evil.example" })).status, 401, "wrong issuer");
    assert.equal((await signIn({ exp: Math.floor(clock / 1000) - 5 })).status, 401, "expired");
    assert.equal((await signIn({ nonce: "made-up" })).status, 401, "nonce not issued by this server");
    assert.equal((await signIn({}, other.privateKey)).status, 401, "signed by another key");
    const oldNonce = await nonce();
    clock += 11 * 60 * 1000;
    assert.equal((await signIn({ nonce: oldNonce })).status, 401, "nonce older than ten minutes");

    const mine = browser;
    const stolen = await nonce();
    browser = "sadhana_browser=AAAAAAAAAAAAAAAAAAAAAAAA";
    assert.equal((await call("POST", "/auth/session", { provider: "google", idToken: idToken({ nonce: stolen }, privateKey) })).status, 401, "nonce issued to another browser");
    browser = "";
    assert.equal((await call("POST", "/auth/session", { provider: "google", idToken: idToken({ nonce: stolen }, privateKey) })).status, 401, "no browser cookie");
    browser = mine;

    const signedIn = await signIn({});
    assert.equal(signedIn.status, 200);
    cookie = signedIn.headers.get("set-cookie")!.split(";")[0];
    assert.match(signedIn.headers.get("set-cookie")!, /HttpOnly/i);
    const account = await signedIn.json();
    assert.equal(account.displayName, "Rahul");
    assert.equal(account.updatedAt, null);

    assert.equal((await call("POST", "/shares", { activityId: null }, { Origin: "https://evil.example" })).status, 403, "cross-origin write");
    assert.equal((await call("GET", "/state")).status, 404);

    const upload = (body: unknown) => call("PUT", "/state", JSON.stringify(body), { "Content-Type": "application/vnd.sadhana+json" });
    assert.equal((await upload({ updatedAt: 1, baseUpdatedAt: null, state: { activities: [] }, summary: { ...summary, gotra: "Kashyapa" } })).status, 400, "unknown summary field");
    assert.equal((await upload({ updatedAt: 1, baseUpdatedAt: null, state: { blob: "x".repeat(1_100_000) }, summary })).status, 413, "oversized upload");
    assert.equal((await upload({ updatedAt: 40, baseUpdatedAt: null, state: { activities: [] }, summary })).status, 200);
    assert.equal((await upload({ updatedAt: 42, baseUpdatedAt: 40, state: { activities: [{ id: "a1" }] }, summary })).status, 200);
    const stale = await upload({ updatedAt: 99, baseUpdatedAt: 40, state: { activities: [{ id: "old-tab" }] }, summary });
    assert.equal(stale.status, 409, "a tab that has not seen the latest upload cannot overwrite it");
    assert.deepEqual(await stale.json(), { updatedAt: 42, state: { activities: [{ id: "a1" }] } });
    assert.deepEqual(await (await call("GET", "/state")).json(), { updatedAt: 42, state: { activities: [{ id: "a1" }] } });

    const whole = await (await call("POST", "/shares", { activityId: null })).json();
    const again = await (await call("POST", "/shares", { activityId: null })).json();
    assert.equal(again.id, whole.id, "one active link per scope");
    assert(whole.id.length >= 22, "share id carries at least 128 bits");
    const single = await (await call("POST", "/shares", { activityId: "a2" })).json();

    const publicWhole = await (await fetch(`${origin}/api/sadhana/public/${whole.id}`)).json();
    assert.equal(publicWhole.displayName, "Rahul");
    assert.equal(publicWhole.regimen.streak, 6);
    assert.equal(publicWhole.activities.length, 2);
    const publicSingle = await (await fetch(`${origin}/api/sadhana/public/${single.id}`)).json();
    assert.equal(publicSingle.regimen, null);
    assert.deepEqual(publicSingle.activities.map((a: { id: string }) => a.id), ["a2"]);
    assert.equal(JSON.stringify(publicWhole).includes("state"), false, "the backup never appears on a share");

    clock = Date.parse("2026-12-03T00:00:00Z");
    const later = await (await fetch(`${origin}/api/sadhana/public/${whole.id}`)).json();
    assert.equal(later.regimen.streak, 0, "a lapsed streak is shown as broken");
    assert.equal(later.activities[0].streak, 0);
    assert.equal(later.activities[0].total, 1404, "totals stay");

    assert.equal((await call("PATCH", "/me", { displayName: "R. B." })).status, 200);
    assert.equal((await call("DELETE", `/shares/${single.id}`)).status, 204);
    assert.equal((await fetch(`${origin}/api/sadhana/public/${single.id}`)).status, 404, "revoked link");
    assert.equal((await call("DELETE", `/shares/${single.id}`)).status, 404);

    const device = { "X-Device-Id": "device-0123456789abcdef" };
    const pushes: string[] = [];
    const push = async (deviceId: string, payload: { title: string }) => void pushes.push(`${deviceId}:${payload.title}`);
    assert.equal((await call("PUT", "/reminder", { time: "06:00", timezone: "Asia/Kolkata", lang: "en" })).status, 400, "a device id is required");
    assert.equal((await call("PUT", "/reminder", { time: "06:00", timezone: "Mars/Olympus", lang: "en" }, device)).status, 400, "unknown timezone");
    clock = Date.parse("2026-12-03T00:00:00Z");
    assert.equal((await call("PUT", "/reminder", { time: "06:00", timezone: "Asia/Kolkata", lang: "en" }, device)).status, 200);
    assert.deepEqual((await (await call("GET", "/reminder", undefined, device)).json()).reminder, { time: "06:00", timezone: "Asia/Kolkata", lang: "en" });
    assert.equal(await sendDueReminders(clock + 20 * 60 * 1000, push), 0, "05:50 in India is too early");
    assert.equal(await sendDueReminders(clock + 35 * 60 * 1000, push), 1, "06:05 in India is due");
    assert.equal(await sendDueReminders(clock + 40 * 60 * 1000, push), 0, "never twice in a day");
    assert.equal(await sendDueReminders(clock + (24 * 60 + 31) * 60 * 1000, push), 1, "and again the next morning");
    assert.deepEqual(pushes, ["device-0123456789abcdef:Time for today's sadhana", "device-0123456789abcdef:Time for today's sadhana"]);
    assert.equal((await call("POST", "/auth/logout", undefined, device)).status, 204);
    assert.equal(await sendDueReminders(clock + (48 * 60 + 31) * 60 * 1000, push), 0, "signing out stops this device's reminder");

    assert.equal((await call("DELETE", "/me")).status, 204);
    assert.equal((await call("GET", "/me")).status, 401, "a deleted account's cookie stops working");
    assert.equal((await fetch(`${origin}/api/sadhana/public/${whole.id}`)).status, 404, "deleting the account removes its links");
  } finally {
    server.close();
  }
});

test("sadhana accounts stay off, without touching the database, until a secret and a provider are configured", async () => {
  const app = express();
  app.use(express.json());
  await registerSadhana(app, { ...config, secret: "" });
  assert.equal(isEnabled(config), true);
  assert.equal(isEnabled({ ...config, switchedOff: true }), false, "the kill switch wins over a complete configuration");
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    assert.deepEqual(await (await fetch(`${origin}/api/sadhana/config`)).json(), { enabled: false, googleClientId: "", appleServicesId: "", nonce: "" });
    assert.equal((await fetch(`${origin}/api/sadhana/me`)).status, 503);
    assert.equal((await fetch(`${origin}/api/sadhana/public/anything`)).status, 503);
  } finally {
    server.close();
    await pool.end();
  }
});

test("a reminder is due once a day from its time until two hours later, in its own timezone", () => {
  const at = (iso: string, lastSentDay: string | null = null) => dueDay({ time: "23:30", timezone: "America/Los_Angeles", lastSentDay }, Date.parse(iso));
  assert.equal(at("2026-11-30T07:29:00Z"), null, "a minute early");
  assert.equal(at("2026-11-30T07:30:00Z"), "2026-11-29");
  assert.equal(at("2026-11-30T07:59:00Z"), "2026-11-29", "a late scheduler still sends before midnight");
  assert.equal(at("2026-11-30T08:10:00Z"), null, "past midnight is a new day, not yet due");
  assert.equal(at("2026-11-30T07:45:00Z", "2026-11-29"), null, "already sent today");
  assert.equal(dueDay({ time: "06:00", timezone: "Asia/Kolkata", lastSentDay: "2026-11-29" }, Date.parse("2026-11-30T02:29:00Z")), "2026-11-30", "07:59 is still inside the window");
  assert.equal(dueDay({ time: "06:00", timezone: "Asia/Kolkata", lastSentDay: null }, Date.parse("2026-11-30T02:31:00Z")), null, "more than two hours late is skipped");
});
