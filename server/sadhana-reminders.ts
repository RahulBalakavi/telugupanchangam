import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";
import { sadhanaReminders } from "../shared/models/sadhana";

const LATE_LIMIT_MINUTES = 120;

export const reminderSchema = z
  .object({
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    timezone: z.string().min(1).max(64).refine(isTimezone),
    lang: z.enum(["te", "en"]),
  })
  .strict();

export interface ReminderPayload {
  title: string;
  body: string;
  icon: string;
  badge: string;
  tag: string;
  data: { url: string };
}

/**
 * Reports whether a string names a timezone this runtime knows.
 */
function isTimezone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns the calendar date and minutes past midnight at an instant in a timezone.
 */
export function localClock(now: number, timezone: string): { day: string; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(now));
  const value = (type: string) => parts.find(part => part.type === type)?.value || "00";
  return { day: `${value("year")}-${value("month")}-${value("day")}`, minutes: Number(value("hour")) * 60 + Number(value("minute")) };
}

/**
 * Returns the local date a reminder should be sent for now, or null when it is not due.
 *
 * A reminder is due from its time until two hours later, once per local day, so a late or restarted
 * scheduler still sends it and never sends it twice.
 */
export function dueDay(reminder: { time: string; timezone: string; lastSentDay: string | null }, now: number): string | null {
  const { day, minutes } = localClock(now, reminder.timezone);
  const [hour, minute] = reminder.time.split(":").map(Number);
  const late = minutes - (hour * 60 + minute);
  if (late < 0 || late >= LATE_LIMIT_MINUTES) return null;
  return reminder.lastSentDay !== null && reminder.lastSentDay >= day ? null : day;
}

/**
 * Words the reminder without naming any practice or deity, since it shows on a lock screen.
 */
export function reminderPayload(lang: string, day: string): ReminderPayload {
  const te = lang === "te";
  return {
    title: te ? "నేటి సాధనకు సమయం" : "Time for today's sadhana",
    body: te ? "కొన్ని నిమిషాలు చాలు. మీ వరుసను కొనసాగించండి." : "A few minutes is enough. Keep your streak going.",
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-72.png",
    tag: `sadhana-${day}`,
    data: { url: "/sadhana" },
  };
}

/**
 * Creates the reminders table if it is missing.
 */
export async function ensureReminderTable(): Promise<void> {
  await db.execute(sql`CREATE TABLE IF NOT EXISTS sadhana_reminders (
    device_id varchar(64) PRIMARY KEY,
    user_id varchar(32) NOT NULL REFERENCES sadhana_users(id) ON DELETE CASCADE,
    time varchar(5) NOT NULL,
    timezone varchar(64) NOT NULL,
    lang varchar(2) NOT NULL,
    last_sent_day varchar(10),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`);
}

/**
 * Returns the reminder set on a device for a user, or null when none is set.
 */
export async function getReminder(userId: string, deviceId: string) {
  const [row] = await db.select().from(sadhanaReminders).where(and(eq(sadhanaReminders.deviceId, deviceId), eq(sadhanaReminders.userId, userId)));
  return row ? { time: row.time, timezone: row.timezone, lang: row.lang } : null;
}

/**
 * Sets the daily reminder for a device, counting today as already sent when its time has passed.
 */
export async function saveReminder(userId: string, deviceId: string, input: z.infer<typeof reminderSchema>, now: number): Promise<void> {
  const { day, minutes } = localClock(now, input.timezone);
  const [hour, minute] = input.time.split(":").map(Number);
  const lastSentDay = minutes >= hour * 60 + minute ? day : null;
  const values = { userId, ...input, lastSentDay, updatedAt: new Date(now) };
  await db.insert(sadhanaReminders).values({ deviceId, ...values }).onConflictDoUpdate({ target: sadhanaReminders.deviceId, set: values });
}

/**
 * Removes the reminder from a device, for the given user only when one is named.
 */
export async function deleteReminder(deviceId: string, userId?: string): Promise<void> {
  const onDevice = eq(sadhanaReminders.deviceId, deviceId);
  await db.delete(sadhanaReminders).where(userId ? and(onDevice, eq(sadhanaReminders.userId, userId)) : onDevice);
}

/**
 * Sends every reminder that is due, claiming each row first so that no day is sent twice.
 */
export async function sendDueReminders(now: number, send: (deviceId: string, payload: ReminderPayload) => Promise<unknown>): Promise<number> {
  let sent = 0;
  for (const row of await db.select().from(sadhanaReminders)) {
    try {
      const day = dueDay(row, now);
      if (!day) continue;
      const claimed = await db
        .update(sadhanaReminders)
        .set({ lastSentDay: day })
        .where(and(eq(sadhanaReminders.deviceId, row.deviceId), sql`(${sadhanaReminders.lastSentDay} IS NULL OR ${sadhanaReminders.lastSentDay} < ${day})`))
        .returning({ deviceId: sadhanaReminders.deviceId });
      if (claimed.length === 0) continue;
      await send(row.deviceId, reminderPayload(row.lang, day));
      sent += 1;
    } catch (error) {
      console.error("Sadhana reminder failed:", error);
    }
  }
  return sent;
}
