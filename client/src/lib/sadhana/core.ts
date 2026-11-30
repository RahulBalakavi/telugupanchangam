export type Lang = "en" | "te";

export type ActivityKind = "count" | "text" | "check";

export interface Bilingual {
  en: string;
  te: string;
}

export interface Activity {
  id: string;
  kind: ActivityKind;
  name: Bilingual;
  unit: Bilingual;
  catalogId?: string;
  dailyTarget: number;
  totalTarget?: number;
  days?: number[];
  minutes?: number;
  why?: Bilingual;
  targetLog?: Record<string, number>;
  createdOn: string;
}

export type NewActivity = Omit<Activity, "id" | "createdOn">;

export interface Session {
  id: string;
  day: string;
  startedAt: number;
  endedAt: number;
  done: number;
  planned: number;
}

export interface ActiveSession {
  day: string;
  startedAt: number;
}

export type DayEntries = Record<string, number>;

export interface Bookmark {
  page: number;
}

export interface SadhanaState {
  activities: Activity[];
  entries: Record<string, DayEntries>;
  sessions: Session[];
  bookmarks?: Record<string, Bookmark>;
  active?: ActiveSession;
}

export interface CatalogItem {
  id: string;
  kind: ActivityKind;
  name: Bilingual;
  unit: Bilingual;
  dailyTarget: number;
  totalTarget?: number;
  minutes: number;
}

export interface ActivityStats {
  today: number;
  doneToday: boolean;
  streak: number;
  bestStreak: number;
  total: number;
  activeDays: number;
  percent: number | null;
  remaining: number | null;
  finishOn: string | null;
}

export const MALA = 108;

export const WEEKDAYS: { en: string; te: string; short: Bilingual; letter: Bilingual }[] = [
  { en: "Sunday", te: "ఆదివారం", short: { en: "Sun", te: "ఆది" }, letter: { en: "S", te: "ఆ" } },
  { en: "Monday", te: "సోమవారం", short: { en: "Mon", te: "సోమ" }, letter: { en: "M", te: "సో" } },
  { en: "Tuesday", te: "మంగళవారం", short: { en: "Tue", te: "మంగ" }, letter: { en: "T", te: "మం" } },
  { en: "Wednesday", te: "బుధవారం", short: { en: "Wed", te: "బుధ" }, letter: { en: "W", te: "బు" } },
  { en: "Thursday", te: "గురువారం", short: { en: "Thu", te: "గురు" }, letter: { en: "T", te: "గు" } },
  { en: "Friday", te: "శుక్రవారం", short: { en: "Fri", te: "శుక్ర" }, letter: { en: "F", te: "శు" } },
  { en: "Saturday", te: "శనివారం", short: { en: "Sat", te: "శని" }, letter: { en: "S", te: "శ" } },
];

const UNIT_COUNT: Bilingual = { en: "counts", te: "జపాలు" };
const UNIT_CHAPTER: Bilingual = { en: "chapters", te: "అధ్యాయాలు" };
const UNIT_SARGA: Bilingual = { en: "sargas", te: "సర్గలు" };
const UNIT_SKANDHA: Bilingual = { en: "skandhas", te: "స్కంధాలు" };
const UNIT_MANTRA: Bilingual = { en: "mantras", te: "మంత్రాలు" };
const UNIT_VALLI: Bilingual = { en: "vallis", te: "వల్లులు" };
const UNIT_TIMES: Bilingual = { en: "times", te: "సార్లు" };
const UNIT_PAGE: Bilingual = { en: "pages", te: "పేజీలు" };

export interface UnitOption {
  unit: Bilingual;
  dailyTarget: number;
  minutes: number;
  totalTarget?: number;
}

const PAGES: UnitOption = { unit: UNIT_PAGE, dailyTarget: 4, minutes: 3 };
const CHAPTERS: UnitOption = { unit: UNIT_CHAPTER, dailyTarget: 1, minutes: 15 };

const EXTRA_UNITS: Record<string, UnitOption[]> = {
  bhagavatam: [{ unit: UNIT_CHAPTER, dailyTarget: 1, minutes: 12 }],
};

export const MAX_NAME = 80;

export const UNITS: Record<ActivityKind, Bilingual> = {
  count: UNIT_COUNT,
  text: UNIT_CHAPTER,
  check: UNIT_TIMES,
};

/**
 * Builds a japa catalog entry of one mala a day.
 */
function japa(id: string, en: string, te: string, minutes: number): CatalogItem {
  return { id, kind: "count", name: { en, te }, unit: UNIT_COUNT, dailyTarget: MALA, minutes };
}

/**
 * Builds a parayana catalog entry read one unit a day.
 */
function text(id: string, en: string, te: string, unit: Bilingual, totalTarget: number, minutes: number): CatalogItem {
  return { id, kind: "text", name: { en, te }, unit, dailyTarget: 1, totalTarget, minutes };
}

/**
 * Builds a once-a-day catalog entry.
 */
function daily(id: string, en: string, te: string, minutes: number): CatalogItem {
  return { id, kind: "check", name: { en, te }, unit: UNIT_TIMES, dailyTarget: 1, minutes };
}

export const CATALOG: CatalogItem[] = [
  japa("om-namah-shivaya", "Om Namah Shivaya", "ఓం నమః శివాయ", 5),
  japa("om-namo-narayanaya", "Om Namo Narayanaya", "ఓం నమో నారాయణాయ", 6),
  japa("om-namo-venkatesaya", "Om Namo Venkatesaya", "ఓం నమో వేంకటేశాయ", 6),
  japa("rama-nama", "Sri Rama Nama", "శ్రీరామ నామం", 6),
  japa("hare-krishna", "Hare Krishna Mahamantra", "హరే కృష్ణ మహామంత్రం", 10),
  japa("om-namo-narasimhaya", "Om Namo Narasimhaya", "ఓం నమో నారసింహాయ", 6),
  japa("om-hanumate-namaha", "Om Hanumate Namaha", "ఓం హనుమతే నమః", 5),
  japa("om-ganeshaya-namaha", "Om Sri Ganeshaya Namaha", "ఓం శ్రీ గణేశాయ నమః", 5),
  japa("om-saravanabhavaya", "Om Saravanabhavaya Namaha", "ఓం శరవణభవాయ నమః", 6),
  japa("om-sri-matre-namaha", "Om Sri Matre Namaha", "ఓం శ్రీ మాత్రే నమః", 5),
  japa("om-mahalakshmyai-namaha", "Om Mahalakshmyai Namaha", "ఓం మహాలక్ష్మ్యై నమః", 5),
  japa("om-saraswatyai-namaha", "Om Saraswatyai Namaha", "ఓం సరస్వత్యై నమః", 5),
  japa("om-suryaya-namaha", "Om Suryaya Namaha", "ఓం సూర్యాయ నమః", 5),
  japa("om-sai-ram", "Om Sai Ram", "ఓం సాయి రామ్", 4),
  japa("gayatri", "Gayatri Mantra", "గాయత్రీ మంత్రం", 15),
  text("bhagavad-gita", "Bhagavad Gita", "భగవద్గీత", UNIT_CHAPTER, 18, 15),
  text("sundara-kanda", "Sundara Kanda", "సుందరకాండ", UNIT_SARGA, 68, 10),
  text("bhagavatam", "Srimad Bhagavatam", "శ్రీమద్భాగవతం", UNIT_SKANDHA, 12, 60),
  text("devi-mahatmyam", "Devi Mahatmyam", "దేవీ మాహాత్మ్యం", UNIT_CHAPTER, 13, 15),
  text("isha-upanishad", "Isha Upanishad", "ఈశావాస్యోపనిషత్తు", UNIT_MANTRA, 18, 3),
  text("katha-upanishad", "Katha Upanishad", "కఠోపనిషత్తు", UNIT_VALLI, 6, 15),
  text("mandukya-upanishad", "Mandukya Upanishad", "మాండూక్యోపనిషత్తు", UNIT_MANTRA, 12, 3),
  daily("vishnu-sahasranamam", "Vishnu Sahasranamam", "విష్ణు సహస్రనామం", 30),
  daily("lalitha-sahasranamam", "Lalitha Sahasranamam", "లలితా సహస్రనామం", 30),
  daily("hanuman-chalisa", "Hanuman Chalisa", "హనుమాన్ చాలీసా", 8),
  daily("lingashtakam", "Lingashtakam", "లింగాష్టకం", 4),
  daily("govinda-namalu", "Govinda Namalu", "గోవింద నామాలు", 8),
  daily("rama-raksha", "Sri Rama Raksha Stotram", "శ్రీ రామ రక్షా స్తోత్రం", 10),
  daily("madhurashtakam", "Madhurashtakam", "మధురాష్టకం", 4),
  daily("narasimha-karavalamba", "Lakshmi Narasimha Karavalamba Stotram", "లక్ష్మీ నృసింహ కరావలంబ స్తోత్రం", 8),
  daily("sankata-nashana", "Sankata Nashana Ganesha Stotram", "సంకట నాశన గణేశ స్తోత్రం", 4),
  daily("subrahmanya-ashtakam", "Subrahmanya Ashtakam", "సుబ్రహ్మణ్య అష్టకం", 5),
  daily("mahishasura-mardini", "Mahishasura Mardini Stotram", "మహిషాసుర మర్దిని స్తోత్రం", 8),
  daily("mahalakshmi-ashtakam", "Mahalakshmi Ashtakam", "మహాలక్ష్మి అష్టకం", 4),
  daily("kanakadhara", "Kanakadhara Stotram", "కనకధారా స్తోత్రం", 10),
  daily("saraswati-stotram", "Saraswati Dwadasa Nama Stotram", "సరస్వతీ ద్వాదశ నామ స్తోత్రం", 3),
  daily("aditya-hridayam", "Aditya Hridayam", "ఆదిత్య హృదయం", 10),
  daily("sai-aarti", "Sai Baba Aarti", "సాయి బాబా హారతి", 10),
  daily("surya-namaskaram", "Surya Namaskaram (12 rounds)", "సూర్య నమస్కారాలు (12)", 10),
  daily("dhyana", "Dhyana (silent sitting)", "ధ్యానం", 5),
  daily("pranayama", "Nadi Shodhana Pranayama", "నాడీ శోధన ప్రాణాయామం", 5),
  daily("nama-sankeertana", "Nama Sankeertana", "నామ సంకీర్తన", 10),
  daily("deeparadhana", "Deeparadhana (light a lamp)", "దీపారాధన", 2),
  daily("sandhyavandanam", "Sandhyavandanam", "సంధ్యావందనం", 20),
  daily("nitya-puja", "Nitya Puja", "నిత్య పూజ", 15),
];

const DEFAULT_MINUTES: Record<ActivityKind, number> = { count: 6, text: 15, check: 10 };

/**
 * Lists the units a text can be read in: pages, then the text's own divisions; other practices have none.
 *
 * Pages carry no total, because a page count depends on the edition.
 */
export function unitOptions(activity: Pick<Activity, "kind" | "catalogId">): UnitOption[] {
  if (activity.kind !== "text") return [];
  const item = CATALOG.find(c => c.id === activity.catalogId);
  if (!item) return [PAGES, CHAPTERS];
  return [PAGES, ...(EXTRA_UNITS[item.id] || []), { unit: item.unit, dailyTarget: 1, minutes: item.minutes, totalTarget: item.totalTarget }];
}

/**
 * Returns the fields that change when a text is read in a different unit.
 */
export function unitFields(option: UnitOption): Pick<Activity, "unit" | "dailyTarget" | "minutes" | "totalTarget" | "targetLog"> {
  return { unit: option.unit, dailyTarget: option.dailyTarget, minutes: option.minutes, totalTarget: option.totalTarget, targetLog: undefined };
}

/**
 * Builds a practice the user named themselves, with the default target for its kind.
 */
export function customPractice(kind: ActivityKind, name: string): NewActivity {
  const label = name.trim().slice(0, MAX_NAME);
  const base = { kind, name: { en: label, te: label } };
  if (kind === "text") return { ...base, ...unitFields(CHAPTERS) };
  return { ...base, unit: UNITS[kind], dailyTarget: kind === "count" ? MALA : 1 };
}

/**
 * Returns how much one tap should log for a text: what is left of the day's target, and at least one.
 */
export function readStep(activity: Pick<Activity, "dailyTarget">, loggedToday: number): number {
  return Math.max(1, Math.max(1, activity.dailyTarget) - loggedToday);
}

/**
 * Reports whether a text is tracked by the day's amount rather than by its place in the book.
 */
export function tracksDaily(activity: Pick<Activity, "dailyTarget" | "totalTarget">): boolean {
  return activity.dailyTarget > 1 || !activity.totalTarget;
}

const TITHI_SUGGESTIONS: Record<string, string> = {
  Ekadashi: "vishnu-sahasranamam",
  Trayodashi: "om-namah-shivaya",
  Purnima: "lalitha-sahasranamam",
};

const WEEKDAY_SUGGESTIONS: Record<number, string> = {
  1: "om-namah-shivaya",
  2: "hanuman-chalisa",
  6: "hanuman-chalisa",
};

/**
 * Returns the YYYY-MM-DD key of the device-local civil day containing `at`.
 */
export function dateKey(at: Date): string {
  const month = String(at.getMonth() + 1).padStart(2, "0");
  const day = String(at.getDate()).padStart(2, "0");
  return `${at.getFullYear()}-${month}-${day}`;
}

/**
 * Shifts a YYYY-MM-DD key by a whole number of days.
 */
export function addDays(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * Returns the day of the week (0 = Sunday) for a YYYY-MM-DD key.
 */
export function weekdayOf(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/**
 * Reports whether an activity is scheduled on the given day; one with no chosen weekdays is due every day.
 */
export function isScheduledOn(activity: Pick<Activity, "days">, key: string): boolean {
  return !activity.days || activity.days.length === 0 || activity.days.length === 7 || activity.days.includes(weekdayOf(key));
}

/**
 * Returns the closest scheduled day before `key`.
 */
function previousDue(activity: Pick<Activity, "days">, key: string): string {
  let prev = addDays(key, -1);
  while (!isScheduledOn(activity, prev)) prev = addDays(prev, -1);
  return prev;
}

/**
 * Returns the length of the run of met scheduled days that ends on `endKey`.
 */
function runEndingOn(activity: Pick<Activity, "days">, met: Set<string>, endKey: string): number {
  let run = 0;
  for (let key = endKey; met.has(key); key = previousDue(activity, key)) run += 1;
  return run;
}

/**
 * Returns the longest run of consecutive met scheduled days.
 */
function longestRun(activity: Pick<Activity, "days">, met: Set<string>): number {
  let best = 0;
  let run = 0;
  let last = "";
  for (const key of Array.from(met).sort()) {
    run = last && previousDue(activity, key) === last ? run + 1 : 1;
    best = Math.max(best, run);
    last = key;
  }
  return best;
}

/**
 * Returns the daily target that was in force on the given day, so that later changes do not rewrite past days.
 *
 * `targetLog` maps each day the target changed on to the target that applied before that day.
 */
export function targetOn(activity: Pick<Activity, "dailyTarget" | "targetLog">, key: string): number {
  const changes = Object.keys(activity.targetLog || {}).sort();
  const next = changes.find(day => day > key);
  return Math.max(1, next && activity.targetLog ? activity.targetLog[next] : activity.dailyTarget);
}

/**
 * Returns the activity with a new daily target taking effect today, remembering the target it replaces.
 */
export function withTarget(activity: Activity, dailyTarget: number, today: string): Activity {
  if (dailyTarget === activity.dailyTarget) return activity;
  const targetLog = { ...activity.targetLog };
  if (targetLog[today] === undefined) targetLog[today] = activity.dailyTarget;
  return { ...activity, dailyTarget, targetLog };
}

/**
 * Estimates the minutes one day's target of an activity takes.
 */
export function estimateMinutes(activity: Pick<Activity, "kind" | "dailyTarget" | "minutes">): number {
  const base = activity.minutes || DEFAULT_MINUTES[activity.kind];
  if (activity.kind === "count") return Math.max(1, Math.round((base * activity.dailyTarget) / MALA));
  if (activity.kind === "text") return base * Math.max(1, activity.dailyTarget);
  return base;
}

/**
 * Returns the average amount logged per day since the activity began, looking back at most 14 days.
 */
function recentPace(days: DayEntries, today: string, createdOn: string): number {
  let sum = 0;
  let span = 0;
  for (let key = today; span < 14 && key >= createdOn; key = addDays(key, -1)) {
    sum += days[key] || 0;
    span += 1;
  }
  return span > 0 ? sum / span : 0;
}

/**
 * Derives streak, totals and completion for one activity from its daily log.
 *
 * A finished text counts as done from then on, and its streak freezes at the day it was completed.
 * Days the activity is not scheduled on neither extend nor break its streak.
 */
export function getStats(activity: Activity, days: DayEntries, today: string): ActivityStats {
  const target = Math.max(1, activity.dailyTarget);
  const logged = Object.keys(days).filter(key => days[key] > 0).sort();
  const total = logged.reduce((sum, key) => sum + days[key], 0);
  const goal = activity.totalTarget && activity.totalTarget > 0 ? activity.totalTarget : null;
  const remaining = goal === null ? null : Math.max(0, goal - total);
  const finishedText = activity.kind === "text" && remaining === 0;
  const lastDay = logged[logged.length - 1];

  const met = new Set(logged.filter(key => days[key] >= targetOn(activity, key) && isScheduledOn(activity, key)));
  if (finishedText && lastDay) met.add(lastDay);

  const amountToday = days[today] || 0;
  const doneToday = finishedText || amountToday >= target;
  const streakEnd = finishedText && lastDay ? lastDay : met.has(today) ? today : previousDue(activity, today);
  const streak = runEndingOn(activity, met, streakEnd);
  const pace = recentPace(days, today, activity.createdOn) || target;
  return {
    today: amountToday,
    doneToday,
    streak,
    bestStreak: Math.max(streak, longestRun(activity, met)),
    total,
    activeDays: logged.length,
    percent: goal === null ? null : Math.min(100, Math.floor((total / goal) * 100)),
    remaining,
    finishOn: remaining === null || remaining === 0 ? null : addDays(today, Math.ceil(remaining / pace)),
  };
}

/**
 * Returns the last day an activity's current streak still stands without another entry.
 *
 * That is the next scheduled day after the streak's final day; a finished text never lapses.
 */
export function streakValidThrough(activity: Activity, days: DayEntries, today: string): string {
  const stats = getStats(activity, days, today);
  if (stats.streak === 0) return today;
  if (activity.kind === "text" && stats.remaining === 0) return "9999-12-31";
  const metToday = isScheduledOn(activity, today) && (days[today] || 0) >= targetOn(activity, today);
  let next = addDays(metToday ? today : previousDue(activity, today), 1);
  while (!isScheduledOn(activity, next)) next = addDays(next, 1);
  return next;
}

/**
 * Returns the last day the regimen streak still stands: today while it is open, else the next day with something scheduled.
 */
export function regimenValidThrough(activities: Activity[], entries: Record<string, DayEntries>, today: string): string {
  const ratio = dayCompletion(activities, entries, today);
  if (ratio !== null && ratio < 1) return today;
  for (let step = 1; step <= 7; step += 1) {
    const key = addDays(today, step);
    if (dayCompletion(activities, entries, key) !== null) return key;
  }
  return today;
}

/**
 * Reports whether an activity's daily target was met on the given day.
 */
export function isMetOn(activity: Activity, days: DayEntries, key: string): boolean {
  if ((days[key] || 0) >= targetOn(activity, key)) return true;
  if (activity.kind !== "text" || !activity.totalTarget) return false;
  const logged = Object.keys(days).filter(k => days[k] > 0).sort();
  const total = logged.reduce((sum, k) => sum + days[k], 0);
  return total >= activity.totalTarget && key >= logged[logged.length - 1];
}

/**
 * Returns the share of scheduled activities met on a day, or null when none were scheduled.
 */
export function dayCompletion(activities: Activity[], entries: Record<string, DayEntries>, key: string): number | null {
  const active = activities.filter(a => a.createdOn <= key && isScheduledOn(a, key));
  if (active.length === 0) return null;
  return active.filter(a => isMetOn(a, entries[a.id] || {}, key)).length / active.length;
}

/**
 * Returns the run of fully completed days ending today, or yesterday while today is still open; rest days are skipped.
 */
export function regimenStreak(activities: Activity[], entries: Record<string, DayEntries>, today: string): number {
  if (activities.length === 0) return 0;
  const first = activities.reduce((min, a) => (a.createdOn < min ? a.createdOn : min), today);
  let streak = 0;
  for (let key = today; key >= first; key = addDays(key, -1)) {
    const ratio = dayCompletion(activities, entries, key);
    if (ratio === null) continue;
    if (ratio >= 1) streak += 1;
    else if (key !== today) break;
  }
  return streak;
}

/**
 * Returns the singular English form of a unit label, such as "chapter" for "chapters".
 */
export function singular(unit: string): string {
  return unit.replace(/s$/, "");
}

const SINGULAR_TE: Record<string, string> = {
  "జపాలు": "జపం",
  "అధ్యాయాలు": "అధ్యాయం",
  "సర్గలు": "సర్గ",
  "స్కంధాలు": "స్కంధం",
  "మంత్రాలు": "మంత్రం",
  "వల్లులు": "వల్లి",
  "సార్లు": "సారి",
  "పేజీలు": "పేజీ",
};

/**
 * Returns a unit's label worded for an amount, singular when the amount is one, such as "1 chapter".
 */
export function unitLabel(unit: Bilingual, amount: number, lang: Lang): string {
  if (amount !== 1) return unit[lang];
  return lang === "te" ? SINGULAR_TE[unit.te] || unit.te : singular(unit.en);
}

/**
 * Returns the catalog item suited to the given day's tithi or weekday, if any.
 */
export function getSuggestion(tithi: string | undefined, today: string): CatalogItem | null {
  const id = (tithi && TITHI_SUGGESTIONS[tithi]) || WEEKDAY_SUGGESTIONS[weekdayOf(today)];
  return CATALOG.find(item => item.id === id) || null;
}

/**
 * Formats a number with Indian digit grouping.
 */
export function formatCount(n: number): string {
  return n.toLocaleString("en-IN");
}

/**
 * Formats a YYYY-MM-DD key as a short readable date.
 */
export function formatDateKey(key: string, lang: Lang): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(lang === "te" ? "te-IN" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Builds the plain-text progress summary used when sharing an activity.
 */
export function buildShareText(activity: Activity, stats: ActivityStats, lang: Lang): string {
  const te = lang === "te";
  const lines = [`🙏 ${activity.name[lang]}`];
  lines.push(te ? `🔥 ${stats.streak} రోజుల వరుస` : `🔥 ${stats.streak}-day streak`);
  if (activity.kind !== "check") {
    const goal = activity.totalTarget ? ` / ${formatCount(activity.totalTarget)}` : "";
    lines.push(`📿 ${formatCount(stats.total)}${goal} ${unitLabel(activity.unit, activity.totalTarget || stats.total, lang)}`);
  } else {
    lines.push(te ? `📿 ${stats.activeDays} రోజులు పూర్తి` : `📿 ${stats.activeDays} days completed`);
  }
  if (stats.percent !== null) lines.push(te ? `✅ ${stats.percent}% పూర్తయింది` : `✅ ${stats.percent}% complete`);
  lines.push("— mytelugupanchangam.space");
  return lines.join("\n");
}

/**
 * Decides, at sign-in or on return to the tab, whether the account's saved copy replaces this device's.
 *
 * A regimen built before signing in belongs to no account, so it never overwrites one the account already has.
 */
export function accountCopyWins(local: { updatedAt: number; ownerId?: string }, accountId: string, remoteUpdatedAt: number, lastSynced: number | null): boolean {
  if (local.ownerId !== accountId) return true;
  if (lastSynced !== null && remoteUpdatedAt !== lastSynced) return true;
  return remoteUpdatedAt > local.updatedAt;
}
