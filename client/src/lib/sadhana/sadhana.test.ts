import assert from "node:assert/strict";
import test from "node:test";
import { Activity, CATALOG, accountCopyWins, dayCompletion, getStats, regimenStreak, regimenValidThrough, streakValidThrough, withTarget, customPractice, estimateMinutes, isMetOn, readStep, tracksDaily, unitFields, unitLabel, unitOptions, MALA } from "./core";
import { DEITIES, GOALS, buildRegimen, regimenMinutes } from "./regimen";
import { existsSync } from "node:fs";
import { resumePage, textFor } from "./texts";
import manifest from "./texts.json";
import { isPlaylist, linksFor } from "./links";
import links from "./links.json";

const daily: Activity = { id: "d", kind: "check", name: { en: "x", te: "x" }, unit: { en: "t", te: "t" }, dailyTarget: 1, createdOn: "2026-11-01" };
const mondays: Activity = { ...daily, id: "m", days: [1] };

test("a weekly practice keeps its streak across unscheduled days and loses it when a scheduled day is missed", () => {
  const log = { "2026-11-09": 1, "2026-11-16": 1, "2026-11-23": 1 };
  assert.equal(getStats(mondays, log, "2026-11-29").streak, 3);
  assert.equal(getStats(mondays, log, "2026-11-30").streak, 3);
  assert.equal(getStats(mondays, log, "2026-12-01").streak, 0);
  assert.equal(getStats(mondays, log, "2026-12-01").bestStreak, 3);
  assert.equal(streakValidThrough(mondays, log, "2026-11-29"), "2026-11-30");
});

test("the regimen streak skips rest days and stays open through today", () => {
  const entries = { m: { "2026-11-23": 1 }, d: { "2026-11-27": 1, "2026-11-28": 1, "2026-11-29": 1 } };
  assert.equal(dayCompletion([mondays, daily], entries, "2026-11-29"), 1);
  assert.equal(regimenStreak([mondays, daily], entries, "2026-11-29"), 3);
  assert.equal(regimenValidThrough([mondays, daily], entries, "2026-11-29"), "2026-11-30");
  const open = { ...entries, d: { "2026-11-27": 1, "2026-11-28": 1 } };
  assert.equal(regimenStreak([mondays, daily], open, "2026-11-29"), 2);
  assert.equal(regimenValidThrough([mondays, daily], open, "2026-11-29"), "2026-11-29");
});

test("raising a daily target does not rewrite days met under the old target", () => {
  const japa: Activity = { ...daily, id: "j", kind: "count", dailyTarget: 108 };
  const log = { "2026-11-27": 108, "2026-11-28": 108 };
  const raised = withTarget(japa, 216, "2026-11-29");
  assert.equal(getStats(raised, log, "2026-11-29").streak, 2);
  assert.equal(getStats({ ...japa, dailyTarget: 216 }, log, "2026-11-29").streak, 0);
});

test("every suggested regimen includes the goal's practice and has no duplicates, and from 15 minutes up fits the daily budget", () => {
  for (const deity of [undefined, ...DEITIES.map(d => d.id)]) {
    for (const minutes of [5, 15, 30, 60]) {
      for (const goal of GOALS) {
        const items = buildRegimen({ ishta: deity, minutes, goal: goal.id });
        const label = `${deity} ${minutes} ${goal.id}`;
        assert(items.some(item => item.catalogId === goal.practice), `goal missing: ${label}`);
        assert.equal(new Set(items.map(item => item.catalogId)).size, items.length, `duplicate: ${label}`);
        assert(items.every(item => !item.days || item.days.length > 0), `empty days: ${label}`);
        const longest = regimenMinutes(items);
        if (minutes >= 15) assert(longest.daily <= minutes * 1.15, `over budget: ${label} ${longest.daily}`);
      }
    }
  }
});

test("a regimen from no answers still suggests something, and the same kula and ishta devata is not doubled", () => {
  assert(buildRegimen({}).length >= 2);
  const items = buildRegimen({ ishta: "venkateswara", kula: "venkateswara", minutes: 15 });
  assert.equal(items.filter(item => item.catalogId === "govinda-namalu").length, 1);
  assert.match(items[0].why?.en || "", /ishta and kula devata/);
});

test("several answers to one question all shape the regimen", () => {
  const items = buildRegimen({ ishta: ["hanuman", "rama"], goal: ["stress", "health"], festival: ["dasara", "deepavali"], minutes: 60 });
  const ids = items.map(item => item.catalogId);
  assert.equal(ids[0], "om-hanumate-namaha");
  for (const id of ["dhyana", "aditya-hridayam", "rama-raksha", "mahishasura-mardini"]) assert.ok(ids.includes(id), id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(buildRegimen({ ishta: ["shiva"], minutes: 15 }), buildRegimen({ ishta: "shiva", minutes: 15 }));
});

test("every book in the manifest is a PDF present in the site's files", () => {
  for (const [id, book] of Object.entries(manifest as Record<string, { pdf: string }>)) {
    assert.ok(textFor(id));
    assert.match(book.pdf, /^\/texts\/[a-z0-9-]+\.pdf$/);
    assert.ok(existsSync(new URL(`../../../public${book.pdf}`, import.meta.url)), `${id} is missing ${book.pdf}`);
  }
  assert.equal(textFor("no-such-practice"), undefined);
  assert.equal(textFor(undefined), undefined);
});

test("reading resumes at the saved page, kept within the book", () => {
  assert.equal(resumePage(undefined, 120), 1);
  assert.equal(resumePage({ page: 37 }, 120), 37);
  assert.equal(resumePage({ page: 400 }, 120), 120);
  assert.equal(resumePage({ page: 0 }, 120), 1);
});

test("every outside link belongs to a catalog practice and points at Gita Press or YouTube", () => {
  const ids = new Set(CATALOG.map(item => item.id));
  for (const [id, entry] of Object.entries(links as Record<string, { book?: string; youtube?: { channel: string; url: string } }>)) {
    assert.ok(ids.has(id), id);
    assert.ok(entry.book || entry.youtube, id);
    if (entry.book) assert.match(entry.book, /^https:\/\/gitapress\.org\/product\/[a-z0-9-]+$/);
    if (entry.youtube) {
      assert.match(entry.youtube.url, /^https:\/\/www\.youtube\.com\/(playlist\?list=|watch\?v=)[\w-]+$/);
      assert.ok(entry.youtube.channel);
    }
  }
  assert.equal(linksFor("bhagavad-gita")?.youtube?.channel, "Bhakthi TV");
  assert.equal(isPlaylist(linksFor("bhagavad-gita")!.youtube!.url), true);
  assert.equal(isPlaylist(linksFor("hanuman-chalisa")!.youtube!.url), false);
  assert.equal(linksFor("no-such-practice"), undefined);
  assert.equal(linksFor(undefined), undefined);
});

test("a regimen built before signing in never replaces one the account already has", () => {
  assert.equal(accountCopyWins({ updatedAt: 900 }, "u1", 100, null), true);
  assert.equal(accountCopyWins({ updatedAt: 900, ownerId: "u2" }, "u1", 100, null), true);
  assert.equal(accountCopyWins({ updatedAt: 900, ownerId: "u1" }, "u1", 100, null), false);
  assert.equal(accountCopyWins({ updatedAt: 900, ownerId: "u1" }, "u1", 950, null), true);
  assert.equal(accountCopyWins({ updatedAt: 900, ownerId: "u1" }, "u1", 100, 100), false);
  assert.equal(accountCopyWins({ updatedAt: 900, ownerId: "u1" }, "u1", 120, 100), true);
});

test("a text can be read in pages, chapters or its own divisions", () => {
  const options = unitOptions({ kind: "text", catalogId: "bhagavatam" });
  assert.deepEqual(options.map(o => o.unit.en), ["pages", "chapters", "skandhas"]);
  assert.equal(options[2].totalTarget, 12);
  assert.equal(options[0].totalTarget, undefined);
  assert.deepEqual(unitOptions({ kind: "text", catalogId: "bhagavad-gita" }).map(o => o.unit.en), ["pages", "chapters"]);
  assert.deepEqual(unitOptions({ kind: "text" }).map(o => o.unit.en), ["pages", "chapters"]);
  assert.deepEqual(unitOptions({ kind: "count", catalogId: "gayatri" }), []);
});

test("four pages a day is met at four pages, with no total needed", () => {
  const pages: Activity = { id: "b", kind: "text", name: { en: "Srimad Bhagavatam", te: "శ్రీమద్భాగవతం" }, catalogId: "bhagavatam", createdOn: "2026-11-01", ...unitFields(unitOptions({ kind: "text", catalogId: "bhagavatam" })[0]) };
  assert.equal(pages.dailyTarget, 4);
  assert.equal(estimateMinutes(pages), 12);
  assert.equal(tracksDaily(pages), true);
  assert.equal(readStep(pages, 0), 4);
  assert.equal(readStep(pages, 3), 1);
  assert.equal(readStep(pages, 9), 1);
  const days = { "2026-11-01": 4, "2026-11-02": 3 };
  assert.equal(isMetOn(pages, days, "2026-11-01"), true);
  assert.equal(isMetOn(pages, days, "2026-11-02"), false);
  const stats = getStats(pages, days, "2026-11-02");
  assert.equal(stats.total, 7);
  assert.equal(stats.percent, null);
  assert.equal(stats.remaining, null);
});

test("a practice the user names keeps the name in both languages and has no catalog entry", () => {
  const japa = customPractice("count", "  Om Dum Durgayai Namaha  ");
  assert.deepEqual(japa.name, { en: "Om Dum Durgayai Namaha", te: "Om Dum Durgayai Namaha" });
  assert.equal(japa.dailyTarget, MALA);
  assert.equal(japa.catalogId, undefined);
  const book = customPractice("text", "Sai Satcharitra");
  assert.equal(book.unit.en, "chapters");
  assert.equal(book.totalTarget, undefined);
  assert.equal(customPractice("check", "x".repeat(200)).name.en.length, 80);
});

test("a unit is worded in the singular only for an amount of one", () => {
  const skandhas = { en: "skandhas", te: "స్కంధాలు" };
  assert.equal(unitLabel(skandhas, 1, "en"), "skandha");
  assert.equal(unitLabel(skandhas, 1, "te"), "స్కంధం");
  assert.equal(unitLabel(skandhas, 4, "en"), "skandhas");
  assert.equal(unitLabel(skandhas, 0, "te"), "స్కంధాలు");
});
