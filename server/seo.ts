// Server-side SEO/AEO rendering.
//
// The app is a client-rendered SPA, so crawlers (and especially AI answer
// engines, which mostly don't run JS) otherwise see an empty <div id="root">.
// For a set of content URLs we inject, into the built index.html:
//   - per-page <title>, description, canonical, and Open Graph tags,
//   - schema.org JSON-LD (Event / HowTo / FAQPage / ItemList), and
//   - a semantic HTML content block inside #root.
// React's createRoot().render() discards that block and renders the live app on
// hydrate, so humans get the SPA and bots get real, indexable, citable content.

import type { Express, Request, Response, NextFunction } from "express";
import fs from "fs";
import path from "path";
import { getAllFestivals } from "./data";
import { getUpcomingEclipses, getPastEclipses, type EclipseEvent } from "./eclipse";
import { getPanchangForDate, getTodayInTimezone, getDayPeriods, type DayPeriod } from "./panchang";
import { getMuhurtam } from "./muhurtam";
import { buildIcs } from "./ics";
import { VRATHAMS, vrathamBySlug } from "../client/src/lib/vrathams";
import { isEnabled, loadShare, sadhanaConfigFromEnv } from "./sadhana";
import { festivalContent, festivalImage } from "../client/src/lib/festival-content";

const SITE = "https://mytelugupanchangam.space";
const TZ = "Asia/Kolkata"; // canonical timezone for date-based pages
const abs = (p: string) => SITE + p;

interface PageMeta {
  title: string;
  description: string;
  canonicalPath: string;
  jsonLd: Record<string, unknown>[];
  bodyHtml: string;
  maxAge: number; // seconds for Cache-Control
  ogTitle?: string; // punchier share title; falls back to title
  ogImagePath?: string; // page-specific 1200×630 card; falls back to /og-image.png
  noindex?: boolean; // personal pages such as share links stay out of search
}

// ---- escaping helpers ----
function esc(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function jsonLdTag(obj: Record<string, unknown>): string {
  // Escape "<" so a string value can never break out of the <script> element.
  const json = JSON.stringify(obj).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json}</script>`;
}

function formatDate(dateStr: string): string {
  // dateStr is YYYY-MM-DD; pin to noon UTC so the displayed date can't shift.
  const d = new Date(dateStr + "T12:00:00Z");
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", {
    timeZone: "UTC",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function faqPage(qa: { q: string; a: string }[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: qa.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

function paragraphs(lines: string[]): string {
  return lines.map((l) => `<p>${esc(l)}</p>`).join("\n");
}

// Render the same Q&A both as visible HTML (indexable content) and, via
// faqPage(), as FAQ structured data — keeping the two in sync.
function faqSection(qa: { q: string; a: string }[]): string {
  const items = qa
    .map(({ q, a }) => `<dt><strong>${esc(q)}</strong></dt>\n<dd>${esc(a)}</dd>`)
    .join("\n");
  return `<section>\n  <h2>Frequently asked questions</h2>\n  <dl>\n${items}\n  </dl>\n</section>`;
}

// Internal-link block appended to every page so crawlers can traverse the site
// and link equity flows between related pages.
function relatedNav(): string {
  return `<nav aria-label="Explore">
  <h2>Explore</h2>
  <ul>
    <li><a href="/today">Today's panchangam &amp; muhurtam</a></li>
    <li><a href="/rahu-kalam">Rahu Kalam today (రాహుకాలం)</a></li>
    <li><a href="/festivals">Telugu festivals &amp; dates</a></li>
    <li><a href="/vrathams">Vratham (puja) guides</a></li>
    <li><a href="/">Telugu Panchangam home</a></li>
  </ul>
</nav>`;
}

function breadcrumb(items: { name: string; path: string }[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: abs(it.path),
    })),
  };
}

// The festival (if any) whose puja is this vratham — for a reverse cross-link.
function festivalForVratham(slug: string) {
  return getAllFestivals().find((f) => festivalContent(f.id)?.vrathamSlug === slug);
}

// ---- per-page builders ----

function homePage(): PageMeta {
  const today = getTodayInTimezone(TZ);
  const p = getPanchangForDate(today, TZ);
  const m = getMuhurtam(today, TZ);
  const rahu = m.periods.find((x) => x.nameEn === "Rahu Kalam");
  const abhijit = m.periods.find((x) => x.nameEn === "Abhijit Muhurtam");
  const dateLabel = formatDate(p.date);

  const intro =
    "Telugu Panchangam is a bilingual (Telugu & English) Hindu almanac: the daily panchangam — tithi, nakshatra, paksha, Telugu masa and samvatsara — plus festival dates, muhurtam timings, and step-by-step vratham (puja) guides. All timings are computed from astronomical data.";

  const body = `
<main style="max-width:760px;margin:0 auto;padding:24px;font-family:Georgia,serif">
  <h1>Telugu Panchangam — తెలుగు పంచాంగం</h1>
  <p>${esc(intro)}</p>
  <h2>Today's Panchangam — ${esc(dateLabel)}</h2>
  <ul>
    <li><strong>Tithi:</strong> ${esc(p.tithi)} (${esc(p.tithiTelugu)})</li>
    <li><strong>Nakshatra:</strong> ${esc(p.nakshatra)} (${esc(p.nakshatraTelugu)})</li>
    <li><strong>Paksha:</strong> ${esc(p.paksha)}</li>
    <li><strong>Masa:</strong> ${esc(p.teluguMonthEnglish)} (${esc(p.teluguMonth)})</li>
    <li><strong>Sunrise / Sunset:</strong> ${esc(p.sunrise)} / ${esc(p.sunset)}</li>
    ${rahu ? `<li><strong>Rahu Kalam (avoid):</strong> ${esc(rahu.start)}–${esc(rahu.end)}</li>` : ""}
    ${abhijit ? `<li><strong>Abhijit Muhurtam (auspicious):</strong> ${esc(abhijit.start)}–${esc(abhijit.end)}</li>` : ""}
  </ul>
  <h2>Explore</h2>
  <ul>
    <li><a href="/festivals">Telugu festivals &amp; their dates</a></li>
    <li><a href="/vrathams">Vratham (puja) guides</a></li>
    <li><a href="/today">Today's full panchangam &amp; muhurtam</a></li>
  </ul>
</main>`.trim();

  return {
    title: "Telugu Panchangam — తెలుగు పంచాంగం | Daily Tithi, Nakshatra, Festivals & Muhurtam",
    description:
      "Bilingual Telugu & English Hindu calendar: today's tithi, nakshatra, festival dates, muhurtam timings (rahukalam, abhijit) and step-by-step vratham guides.",
    canonicalPath: "/",
    jsonLd: [
      faqPage([
        {
          q: "What is today's tithi?",
          a: `Today (${dateLabel}) is ${p.tithi} (${p.tithiTelugu}), nakshatra ${p.nakshatra}, in the ${p.paksha} paksha of ${p.teluguMonthEnglish} masa.`,
        },
        rahu
          ? {
              q: "What is the Rahu Kalam today?",
              a: `Rahu Kalam today is from ${rahu.start} to ${rahu.end} (${TZ}); it is traditionally avoided for starting travel and new ventures.`,
            }
          : { q: "What is a panchangam?", a: intro },
      ]),
    ],
    bodyHtml: body,
    maxAge: 600,
  };
}

function panchangPage(dateStr: string, isToday: boolean): PageMeta {
  const [y, mo, d] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(y, mo - 1, d, 12, 0, 0));
  const p = getPanchangForDate(date, TZ);
  const m = getMuhurtam(date, TZ);
  const dateLabel = formatDate(dateStr);
  const muhurtamRows = m.periods
    .map(
      (x) =>
        `<li><strong>${esc(x.nameEn)} (${esc(x.nameTe)}):</strong> ${esc(x.start)}–${esc(x.end)} — ${x.auspicious ? "auspicious" : "inauspicious"}</li>`,
    )
    .join("\n");

  const rahu = m.periods.find((x) => x.nameEn === "Rahu Kalam");
  const yama = m.periods.find((x) => x.nameEn === "Yamagandam");
  const gulika = m.periods.find((x) => x.nameEn === "Gulika Kalam");
  const abhijit = m.periods.find((x) => x.nameEn === "Abhijit Muhurtam");
  // "today" vs a fixed date — phrase questions for the high-intent "...today" queries.
  const whenWord = isToday ? "today" : `on ${dateLabel}`;
  const heading = isToday ? `Today's Panchangam — ${dateLabel}` : `Panchangam for ${dateLabel}`;

  const faq: { q: string; a: string }[] = [
    {
      q: `What is the tithi ${whenWord}?`,
      a: `The tithi ${whenWord} is ${p.tithi} (${p.tithiTelugu}), nakshatra ${p.nakshatra}, in the ${p.paksha} paksha of ${p.teluguMonthEnglish} masa.`,
    },
  ];
  if (rahu) {
    faq.push({
      q: `What is the Rahu Kalam ${whenWord}?`,
      a: `Rahu Kalam ${whenWord} is ${rahu.start}–${rahu.end} (${TZ}) — traditionally avoided for travel and new ventures.`,
    });
  }
  if (abhijit) {
    faq.push({
      q: `What is the Abhijit Muhurtam ${whenWord}?`,
      a: `Abhijit Muhurtam ${whenWord} is ${abhijit.start}–${abhijit.end} (${TZ}) — the auspicious midday window, favourable for travel and new beginnings.`,
    });
  }
  if (rahu && yama && gulika) {
    faq.push({
      q: `Is ${isToday ? "today" : dateLabel} a good day for travel or starting new work?`,
      a: `Avoid Rahu Kalam (${rahu.start}–${rahu.end}), Yamagandam (${yama.start}–${yama.end}) and Gulika Kalam (${gulika.start}–${gulika.end}); the Abhijit Muhurtam${abhijit ? ` (${abhijit.start}–${abhijit.end})` : ""} is the auspicious window.`,
    });
  }

  const body = `
<main style="max-width:760px;margin:0 auto;padding:24px;font-family:Georgia,serif">
  <h1>${esc(heading)}</h1>
  <ul>
    <li><strong>Tithi:</strong> ${esc(p.tithi)} (${esc(p.tithiTelugu)})</li>
    <li><strong>Nakshatra:</strong> ${esc(p.nakshatra)} (${esc(p.nakshatraTelugu)})</li>
    <li><strong>Paksha:</strong> ${esc(p.paksha)}</li>
    <li><strong>Masa:</strong> ${esc(p.teluguMonthEnglish)} (${esc(p.teluguMonth)}), ${esc(p.samvatsaraName)} samvatsara</li>
    <li><strong>Sunrise / Sunset:</strong> ${esc(p.sunrise)} / ${esc(p.sunset)} (${esc(TZ)})</li>
  </ul>
  <h2>Muhurtam timings ${esc(whenWord)}</h2>
  <ul>${muhurtamRows}</ul>
  ${faqSection(faq)}
  ${relatedNav()}
</main>`.trim();

  return {
    title: isToday
      ? `Today's Panchangam — Tithi, Nakshatra, Rahu Kalam & Muhurtam (${dateLabel}) | Telugu Panchangam`
      : `Panchangam for ${dateLabel} — Tithi ${p.tithi}, Nakshatra ${p.nakshatra} | Telugu Panchangam`,
    description: isToday
      ? `Today's Telugu panchangam (${dateLabel}): tithi ${p.tithi}, nakshatra ${p.nakshatra}, Rahu Kalam ${rahu ? `${rahu.start}–${rahu.end}` : ""}, Abhijit muhurtam, sunrise ${p.sunrise}, sunset ${p.sunset}.`
      : `Panchangam for ${dateLabel}: tithi ${p.tithi}, nakshatra ${p.nakshatra}, ${p.paksha} paksha, sunrise ${p.sunrise}, sunset ${p.sunset}, with Rahu Kalam, Yamagandam and Abhijit muhurtam timings.`,
    canonicalPath: isToday ? "/today" : `/panchangam/${dateStr}`,
    jsonLd: [
      faqPage(faq),
      breadcrumb([
        { name: "Home", path: "/" },
        { name: isToday ? "Today's Panchangam" : `Panchangam ${dateStr}`, path: isToday ? "/today" : `/panchangam/${dateStr}` },
      ]),
    ],
    bodyHtml: body,
    // A specific past/future date is immutable; today rolls over daily.
    maxAge: isToday ? 600 : 86400,
  };
}

function festivalsListPage(): PageMeta {
  const fests = getAllFestivals();
  const items = fests
    .map(
      (f) =>
        `<li><a href="/festivals/${esc(f.id)}">${esc(f.name)} (${esc(f.nameTelugu)})</a> — ${esc(formatDate(f.date))}</li>`,
    )
    .join("\n");
  const body = `
<main style="max-width:760px;margin:0 auto;padding:24px;font-family:Georgia,serif">
  <h1>Telugu Festivals &amp; Their Dates</h1>
  <p>Dates and significance of major Telugu and Hindu festivals. Tap a festival for details and, where applicable, its vratham (puja) guide.</p>
  <ul>${items}</ul>
  ${relatedNav()}
</main>`.trim();

  return {
    title: "Telugu Festivals — Dates & Significance | Telugu Panchangam",
    description:
      "List of major Telugu and Hindu festivals with their dates and significance: Ugadi, Sri Rama Navami, Varalakshmi Vratam, Vinayaka Chavithi, Dussehra, Deepavali, Sankranti and more.",
    canonicalPath: "/festivals",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Telugu Festivals",
        itemListElement: fests.map((f, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: f.name,
          url: abs(`/festivals/${f.id}`),
        })),
      },
      breadcrumb([
        { name: "Home", path: "/" },
        { name: "Festivals", path: "/festivals" },
      ]),
    ],
    bodyHtml: body,
    maxAge: 3600,
  };
}

function festivalPage(slug: string): PageMeta | null {
  const f = getAllFestivals().find((x) => x.id === slug);
  if (!f) return null;
  const content = festivalContent(f.id);
  const year = f.date.slice(0, 4);
  const dateLabel = formatDate(f.date);
  const about = content?.aboutEn?.length ? content.aboutEn : [f.description];
  const aboutTe = content?.aboutTe?.length ? content.aboutTe : [f.descriptionTelugu];
  const vrathamSlug = content?.vrathamSlug;

  // Panchang details for the festival day (tithi window, nakshatra, sunrise) —
  // the "what time" half of what people actually search for.
  let dayLine = "";
  try {
    const p = getPanchangForDate(new Date(f.date + "T12:00:00Z"), TZ);
    dayLine =
      `On ${dateLabel} the tithi is ${p.tithi} (${p.paksha} paksha), ` +
      `ending at ${p.tithiEndTime} IST; nakshatra ${p.nakshatra}; ` +
      `sunrise ${p.sunrise}, sunset ${p.sunset} IST (${p.teluguMonthEnglish} masa, ${p.samvatsaraName} samvatsara).`;
  } catch {
    // panchang unavailable for this date — omit the line
  }

  // Other years of the same festival, for cross-linking (deepavali-2026 ↔ -2027).
  const family = f.id.replace(/-\d{4}$/, "");
  const otherYears = getAllFestivals().filter(
    (o) => o.id !== f.id && o.id.replace(/-\d{4}$/, "") === family,
  );

  const faq: { q: string; a: string }[] = [
    {
      q: `When is ${f.name} in ${year}?`,
      a: `${f.name} (${f.nameTelugu}) in ${year} falls on ${dateLabel}.${dayLine ? " " + dayLine : ""}`,
    },
    { q: `What is ${f.name} and its significance?`, a: about[0] },
  ];
  if (f.relatedTithi) {
    faq.push({
      q: `On which tithi is ${f.name} celebrated?`,
      a: `${f.name} is observed on ${f.relatedTithi} tithi.`,
    });
  }
  if (about[1]) faq.push({ q: `How is ${f.name} celebrated?`, a: about[1] });
  if (vrathamSlug) {
    faq.push({
      q: `How do you perform the ${f.name} puja at home?`,
      a: `Follow the step-by-step ${f.name} vratham guide, which lists the puja procedure and the full samagri (shopping list).`,
    });
  }

  const body = `
<main style="max-width:760px;margin:0 auto;padding:24px;font-family:Georgia,serif">
  <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/festivals">Festivals</a> › ${esc(f.name)}</nav>
  <h1>${esc(f.name)} ${esc(year)} — ${esc(f.nameTelugu)}</h1>
  <p><strong>Date:</strong> ${esc(dateLabel)}${f.relatedTithi ? ` · <strong>Tithi:</strong> ${esc(f.relatedTithi)}` : ""}</p>
  ${dayLine ? `<p><strong>Panchangam for the day:</strong> ${esc(dayLine)}</p>` : ""}
  ${paragraphs(about)}
  <h2>తెలుగులో</h2>
  ${paragraphs(aboutTe)}
  ${(content?.videos ?? []).map((v) => `<h2>${esc(v.headingEn)}</h2>\n  <p>${esc(v.noteEn)} <a href="https://www.youtube.com/watch?v=${esc(v.youtubeId)}" rel="noopener">Watch “${esc(v.title)}” by ${esc(v.channel)} on YouTube →</a></p>`).join("\n  ")}
  ${vrathamSlug ? `<p><a href="/vrathams/${esc(vrathamSlug)}">How to perform the ${esc(f.name)} vratham (puja guide) →</a></p>` : ""}
  ${otherYears.length ? `<p>${otherYears.map((o) => `<a href="/festivals/${esc(o.id)}">${esc(o.name)} ${esc(o.date.slice(0, 4))} (${esc(formatDate(o.date))}) →</a>`).join(" · ")}</p>` : ""}
  ${faqSection(faq)}
  ${relatedNav()}
</main>`.trim();

  return {
    title: `${f.name} ${year} — Date, Significance & Puja | Telugu Panchangam`,
    description: `${f.name} (${f.nameTelugu}) ${year} falls on ${dateLabel}. ${f.description}`,
    canonicalPath: `/festivals/${f.id}`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Event",
        name: f.name,
        startDate: f.date,
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        description: f.description,
        image: festivalImage(f.id),
        url: abs(`/festivals/${f.id}`),
        dateModified: new Date().toISOString().slice(0, 10),
        datePublished: new Date().toISOString().slice(0, 10),
        organizer: { "@id": "https://mytelugupanchangam.space/#organization" },
        location: {
          "@type": "Place",
          name: "India",
          address: { "@type": "PostalAddress", addressCountry: "IN" },
        },
      },
      faqPage(faq),
      breadcrumb([
        { name: "Home", path: "/" },
        { name: "Festivals", path: "/festivals" },
        { name: f.name, path: `/festivals/${f.id}` },
      ]),
    ],
    bodyHtml: body,
    maxAge: 3600,
  };
}

function vrathamsListPage(): PageMeta {
  const items = VRATHAMS.map(
    (v) =>
      `<li><a href="/vrathams/${esc(v.slug)}">${esc(v.nameEn)} (${esc(v.nameTe)})</a> — ${esc(v.deityEn)}</li>`,
  ).join("\n");
  const body = `
<main style="max-width:760px;margin:0 auto;padding:24px;font-family:Georgia,serif">
  <h1>Vrathams, Pujas &amp; Recitation</h1>
  <p>Home puja guides, preparation lists, and shlokas with simple meanings to read and listen to.</p>
  <ul>${items}</ul>
  ${relatedNav()}
</main>`.trim();

  return {
    title: "Vrathams, Pujas & Recitation | Telugu Panchangam",
    description:
      "Explore home puja guides and Durga Saptashati recitation, with Sanskrit shlokas and simple Telugu and English meanings.",
    canonicalPath: "/vrathams",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Vratham Guides",
        itemListElement: VRATHAMS.map((v, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: v.nameEn,
          url: abs(`/vrathams/${v.slug}`),
        })),
      },
      breadcrumb([
        { name: "Home", path: "/" },
        { name: "Vrathams", path: "/vrathams" },
      ]),
    ],
    bodyHtml: body,
    maxAge: 3600,
  };
}

function vrathamPage(slug: string): PageMeta | null {
  const v = vrathamBySlug(slug);
  if (!v) return null;
  if (v.isRecitation) {
    return {
      title: `${v.nameEn} — Read & Listen | Telugu Panchangam`,
      description: v.aboutEn[0],
      canonicalPath: `/vrathams/${v.slug}`,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: v.nameEn,
          description: v.aboutEn[0],
          url: abs(`/vrathams/${v.slug}`),
        },
        breadcrumb([
          { name: "Home", path: "/" },
          { name: "Vrathams, Pujas & Recitation", path: "/vrathams" },
          { name: v.nameEn, path: `/vrathams/${v.slug}` },
        ]),
      ],
      bodyHtml: `<main style="max-width:760px;margin:0 auto;padding:24px;font-family:Georgia,serif">
        <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/vrathams">Vrathams, Pujas &amp; Recitation</a> › ${esc(v.nameEn)}</nav>
        <h1>${esc(v.nameEn)} — ${esc(v.nameTe)}</h1>
        ${paragraphs(v.aboutEn)}
        ${paragraphs(v.aboutTe)}
        <p>${esc(v.whenEn)}</p>
        <p><a href="${esc(v.deckUrl)}">Read and listen to ${esc(v.nameEn)} →</a></p>
        ${relatedNav()}
      </main>`,
      maxAge: 3600,
    };
  }
  const supplies = v.samagri.flatMap((g) => g.items.map((it) => it.en));
  const supplyList = supplies.map((s) => `<li>${esc(s)}</li>`).join("\n");

  const relatedFestival = festivalForVratham(v.slug);

  const faq: { q: string; a: string }[] = [
    { q: `When is ${v.nameEn} performed?`, a: v.whenEn },
    { q: `How do you perform ${v.nameEn} at home?`, a: v.aboutEn[0] },
    {
      q: `What samagri (items) are needed for ${v.nameEn}?`,
      a: `The main items include: ${supplies.slice(0, 12).join(", ")}.`,
    },
    {
      q: `Which deity is worshipped in ${v.nameEn}?`,
      a: `${v.nameEn} is dedicated to ${v.deityEn} (${v.deityTe}).`,
    },
  ];

  const body = `
<main style="max-width:760px;margin:0 auto;padding:24px;font-family:Georgia,serif">
  <nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/vrathams">Vrathams</a> › ${esc(v.nameEn)}</nav>
  <h1>${esc(v.nameEn)} — ${esc(v.nameTe)}</h1>
  <p><strong>Deity:</strong> ${esc(v.deityEn)} (${esc(v.deityTe)})</p>
  <h2>When it is performed</h2>
  <p>${esc(v.whenEn)}</p>
  ${paragraphs(v.aboutEn)}
  <h2>Puja samagri (shopping list)</h2>
  <ul>${supplyList}</ul>
  ${relatedFestival ? `<p><a href="/festivals/${esc(relatedFestival.id)}">About the ${esc(relatedFestival.name)} festival →</a></p>` : ""}
  ${faqSection(faq)}
  ${relatedNav()}
</main>`.trim();

  return {
    title: `${v.nameEn} — How to Perform, Puja Procedure & Samagri | Telugu Panchangam`,
    description: `How to perform ${v.nameEn} (${v.nameTe}): when it is observed, the significance, and the full puja samagri (shopping list). Dedicated to ${v.deityEn}.`,
    canonicalPath: `/vrathams/${v.slug}`,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "HowTo",
        name: `How to perform ${v.nameEn}`,
        description: v.aboutEn[0],
        dateModified: new Date().toISOString().slice(0, 10),
        datePublished: new Date().toISOString().slice(0, 10),
        publisher: { "@id": "https://mytelugupanchangam.space/#organization" },
        supply: supplies.map((s) => ({ "@type": "HowToSupply", name: s })),
        step: [
          { "@type": "HowToStep", name: "When to perform", text: v.whenEn },
          {
            "@type": "HowToStep",
            name: "Prepare the samagri",
            text: `Gather the puja samagri: ${supplies.slice(0, 8).join(", ")}.`,
          },
          {
            "@type": "HowToStep",
            name: "Perform the puja",
            text: v.aboutEn[v.aboutEn.length - 1],
          },
        ],
      },
      faqPage(faq),
      breadcrumb([
        { name: "Home", path: "/" },
        { name: "Vrathams", path: "/vrathams" },
        { name: v.nameEn, path: `/vrathams/${v.slug}` },
      ]),
    ],
    bodyHtml: body,
    maxAge: 3600,
  };
}

function eclipseName(e: EclipseEvent): string {
  const kind = e.kind.charAt(0).toUpperCase() + e.kind.slice(1);
  const type = e.type === "solar" ? "Solar Eclipse (Surya Grahanam)" : "Lunar Eclipse (Chandra Grahanam)";
  return `${kind} ${type}`;
}

function eclipsesPage(): PageMeta {
  const upcoming = getUpcomingEclipses(TZ, 8);
  const past = getPastEclipses(TZ);
  const next = upcoming[0];
  const year = next ? next.dateLocal.slice(0, 4) : new Date().getFullYear().toString();
  const nextLabel = next
    ? `${eclipseName(next)} on ${formatDate(next.dateLocal)} (peak ${next.peakLocal} IST)`
    : "";

  const eventLd = upcoming.slice(0, 6).map((e) => ({
    "@context": "https://schema.org",
    "@type": "Event",
    name: `${eclipseName(e)} — ${formatDate(e.dateLocal)}`,
    startDate: e.peakUtc,
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    location: { "@type": "VirtualLocation", url: abs("/eclipses") },
    description: `${eclipseName(e)} peaking at ${e.peakLocal} IST in ${e.nakshatra.name} (${e.nakshatra.nameTelugu}) nakshatra. Affected nakshatras: ${e.affectedNakshatras.map((n) => n.name).join(", ")}.`,
    organizer: { "@type": "Organization", name: "Telugu Panchangam", url: SITE },
  }));

  const qa = [
    next && {
      q: "When is the next eclipse (grahanam) in India?",
      a: `The next eclipse is a ${eclipseName(next).toLowerCase()} on ${formatDate(next.dateLocal)}, peaking at ${next.peakLocal} IST in ${next.nakshatra.name} nakshatra. Local visibility depends on your city — check your sky on this page.`,
    },
    next && {
      q: `Which nakshatras are affected by the ${formatDate(next.dateLocal)} grahanam?`,
      a: `The eclipse occurs in ${next.nakshatra.name} (${next.nakshatra.nameTelugu}). Traditionally the janma, anujanma and trijanma stars are affected: ${next.affectedNakshatras.map((n) => `${n.name} (${n.nameTelugu})`).join(", ")}. People born under these stars are advised grahana shanti remedies.`,
    },
    {
      q: "What should be avoided during a grahanam?",
      a: "Traditionally, eating during the eclipse is avoided (food is avoided from 12 hours before a solar eclipse and 9 hours before a lunar eclipse; children, the elderly and the unwell are exempt), temples remain closed, and new ventures are not started. These observances apply only where the eclipse is visible.",
    },
    {
      q: "What should be done after a grahanam ends?",
      a: "Take a bath immediately after the eclipse ends (grahana moksha snanam), clean the house and puja area, and give charity — rice, sesame (til), clothes or annadanam. Japa done during the eclipse is considered especially powerful.",
    },
  ].filter(Boolean) as { q: string; a: string }[];

  const row = (e: EclipseEvent) =>
    `<li><strong>${esc(formatDate(e.dateLocal))}:</strong> ${esc(eclipseName(e))} — peak ${esc(e.peakLocal)} IST, in ${esc(e.nakshatra.name)} (${esc(e.nakshatra.nameTelugu)}) nakshatra${e.obscuration != null ? `, ${Math.round(e.obscuration * 100)}% coverage` : ""}. Affected stars: ${e.affectedNakshatras.map((n) => esc(n.name)).join(", ")}.</li>`;

  const body = `
<main style="max-width:760px;margin:0 auto;padding:24px;font-family:Georgia,serif">
  <h1>Eclipses ${esc(year)} — గ్రహణాలు | Surya &amp; Chandra Grahanam Dates, Timings, Nakshatra Effects</h1>
  <p>Every upcoming solar eclipse (సూర్యగ్రహణం) and lunar eclipse (చంద్రగ్రహణం), computed from astronomical data: the exact peak time in IST, the nakshatra in which the eclipse occurs, which janma nakshatras are traditionally affected, and the do's, don'ts and remedies followed in Telugu households. The interactive page also shows whether each eclipse is visible from your city.</p>
  ${next ? `<h2>Next eclipse</h2>\n  <p>${esc(nextLabel)}. It occurs in ${esc(next.nakshatra.name)} (${esc(next.nakshatra.nameTelugu)}) nakshatra; the traditionally affected stars are ${next.affectedNakshatras.map((n) => esc(`${n.name} (${n.nameTelugu})`)).join(", ")}.</p>` : ""}
  <h2>Upcoming eclipses</h2>
  <ul>
${upcoming.map(row).join("\n")}
  </ul>
  <h2>Recent eclipses (past year)</h2>
  <ul>
${past.map(row).join("\n")}
  </ul>
  ${faqSection(qa)}
  ${relatedNav()}
</main>`.trim();

  return {
    title: next
      ? `${eclipseName(next)} ${formatDate(next.dateLocal)} — గ్రహణం Timings, Nakshatra Effects & Remedies | Telugu Panchangam`
      : `Eclipses ${year} — Surya & Chandra Grahanam Dates & Timings | Telugu Panchangam`,
    description: next
      ? `${nextLabel}. All grahanam dates for ${year} with IST timings, affected nakshatras (janma/anujanma/trijanma), city-wise visibility, and traditional do's, don'ts & remedies in Telugu and English.`
      : `Solar and lunar eclipse (grahanam) dates with IST timings, affected nakshatras, visibility by city, and traditional observances.`,
    canonicalPath: "/eclipses",
    jsonLd: [
      breadcrumb([
        { name: "Home", path: "/" },
        { name: "Eclipses", path: "/eclipses" },
      ]),
      ...eventLd,
      faqPage(qa),
    ],
    bodyHtml: body,
    maxAge: 3600,
  };
}

function fmt12(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${m.toString().padStart(2, "0")} ${period}`;
}

function range12(p: DayPeriod): string {
  return `${fmt12(p.start)} to ${fmt12(p.end)}`;
}

function rahuKalamPage(): PageMeta {
  const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const today = getTodayInTimezone(TZ);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today.getTime() + i * 86400_000);
    const dateStr = date.toISOString().slice(0, 10);
    return {
      dateStr,
      weekday: WEEKDAYS[new Date(dateStr + "T12:00:00Z").getUTCDay()],
      periods: getDayPeriods(date, TZ),
    };
  });
  const t = week[0];
  const todayLabel = formatDate(t.dateStr);

  const qa = [
    {
      q: "What is Rahu Kalam today?",
      a: `Today (${todayLabel}), Rahu Kalam is from ${range12(t.periods.rahuKalam)} IST. Yamagandam is ${range12(t.periods.yamagandam)} and Gulika Kalam is ${range12(t.periods.gulikaKalam)}. Times are for India (IST); on the interactive page they adjust to your city.`,
    },
    {
      q: "How is Rahu Kalam calculated?",
      a: "The time from sunrise to sunset is divided into 8 equal parts. Which part is Rahu Kalam depends on the weekday: 8th part on Sunday, 2nd on Monday, 7th on Tuesday, 5th on Wednesday, 6th on Thursday, 4th on Friday and 3rd on Saturday. Because sunrise and sunset shift daily and by city, the exact times change every day.",
    },
    {
      q: "What should be avoided during Rahu Kalam?",
      a: "Tradition avoids starting anything new during Rahu Kalam — journeys, business openings, house-warming, weddings, signing agreements or major purchases. Routine ongoing work is not affected. Yamagandam and Gulika Kalam are similarly avoided for new beginnings.",
    },
    {
      q: "What is Abhijit Muhurtam and when is it today?",
      a: t.periods.abhijitMuhurtam
        ? `Abhijit Muhurtam is the auspicious midday window — the 8th of the day's 15 muhurtas. Today it is from ${range12(t.periods.abhijitMuhurtam)} IST. It is considered good for starting new work when no other muhurtam is available (traditionally not observed on Wednesdays).`
        : "Abhijit Muhurtam is the auspicious midday window — the 8th of the day's 15 muhurtas. Today is Wednesday, when Abhijit Muhurtam is traditionally not observed.",
    },
    {
      q: "What is Brahma Muhurtam time today?",
      a: `Brahma Muhurtam today is ${range12(t.periods.brahmaMuhurtam)} IST — the pre-dawn window from 96 to 48 minutes before sunrise, considered ideal for prayer, meditation and study.`,
    },
  ];

  const weekRows = week
    .map(
      (d) =>
        `<tr><td>${esc(d.weekday)}, ${esc(formatDate(d.dateStr))}</td><td>${esc(range12(d.periods.rahuKalam))}</td><td>${esc(range12(d.periods.yamagandam))}</td><td>${esc(range12(d.periods.gulikaKalam))}</td></tr>`,
    )
    .join("\n");

  const body = `
<main style="max-width:760px;margin:0 auto;padding:24px;font-family:Georgia,serif">
  <h1>Rahu Kalam Today — రాహుకాలం | Yamagandam, Gulika Kalam, Abhijit &amp; Brahma Muhurtam Timings</h1>
  <p>Daily Rahu Kalam (రాహుకాలం), Yamagandam (యమగండం), Gulika Kalam (గుళిక కాలం), Abhijit Muhurtam and Brahma Muhurtam, computed from the actual sunrise and sunset. Times below are for India (IST); the interactive page adjusts them to your city and shows what is happening right now.</p>
  <h2>Today — ${esc(t.weekday)}, ${esc(todayLabel)}</h2>
  <ul>
    <li><strong>Rahu Kalam (రాహుకాలం):</strong> ${esc(range12(t.periods.rahuKalam))} IST — avoid starting new ventures.</li>
    <li><strong>Yamagandam (యమగండం):</strong> ${esc(range12(t.periods.yamagandam))} IST</li>
    <li><strong>Gulika Kalam (గుళిక కాలం):</strong> ${esc(range12(t.periods.gulikaKalam))} IST</li>
    <li><strong>Abhijit Muhurtam (అభిజిత్ ముహూర్తం):</strong> ${t.periods.abhijitMuhurtam ? esc(range12(t.periods.abhijitMuhurtam)) + " IST — auspicious" : "not observed on Wednesdays"}</li>
    <li><strong>Brahma Muhurtam (బ్రహ్మ ముహూర్తం):</strong> ${esc(range12(t.periods.brahmaMuhurtam))} IST — ideal for prayer and study.</li>
  </ul>
  <h2>This week's Rahu Kalam, Yamagandam &amp; Gulika Kalam (IST)</h2>
  <table border="1" cellpadding="6" cellspacing="0">
    <tr><th>Day</th><th>Rahu Kalam</th><th>Yamagandam</th><th>Gulika Kalam</th></tr>
${weekRows}
  </table>
  ${faqSection(qa)}
  ${relatedNav()}
</main>`.trim();

  return {
    title: `Rahu Kalam Today ${todayLabel} — రాహుకాలం, Yamagandam & Gulika Timings | Telugu Panchangam`,
    description: `Rahu Kalam today: ${range12(t.periods.rahuKalam)} IST. Yamagandam ${range12(t.periods.yamagandam)}, Gulika Kalam ${range12(t.periods.gulikaKalam)}, Brahma Muhurtam ${range12(t.periods.brahmaMuhurtam)}. Daily & weekly timings, adjusted to your city.`,
    canonicalPath: "/rahu-kalam",
    jsonLd: [
      breadcrumb([
        { name: "Home", path: "/" },
        { name: "Rahu Kalam", path: "/rahu-kalam" },
      ]),
      faqPage(qa),
    ],
    bodyHtml: body,
    // Times change at midnight IST; keep the cache short so "today" stays true.
    maxAge: 1800,
  };
}

function skyPage(): PageMeta {
  const next = getUpcomingEclipses(TZ, 1)[0];
  const qa = [
    {
      q: "Why isn't there an eclipse at every new moon and full moon?",
      a: "Because the Moon's orbit is tilted about 5.1° to Earth's orbital plane (the ecliptic). At most new and full moons the Moon passes above or below the Sun–Earth line. Eclipses can only occur when the line of nodes — where the two orbital planes intersect — points at the Sun, which happens roughly twice a year (eclipse seasons).",
    },
    {
      q: "What is the line of nodes?",
      a: "The line along which the Moon's tilted orbital plane crosses the ecliptic. Its two ends are the ascending and descending nodes — known in Indian astronomy as Rahu and Ketu. The node line slowly rotates backwards, completing a full circle every 18.6 years, which is why eclipse seasons shift earlier each year.",
    },
    {
      q: "What are Rahu and Ketu?",
      a: "In Indian astronomy, Rahu is the ascending lunar node and Ketu the descending node — the two points where the Moon's orbit crosses the ecliptic. Eclipses happen only near these points, which is why the ancients described Rahu and Ketu as 'swallowing' the Sun and Moon during grahanam.",
    },
    {
      q: "How often do eclipse seasons occur?",
      a: "About every 173 days (a little under six months), each lasting around 34 days. Within one season there is at least one solar and usually one lunar eclipse. The interactive 3D model lets you scrub time and watch the seasons line up.",
    },
  ];
  const body = `
<main style="max-width:760px;margin:0 auto;padding:24px;font-family:Georgia,serif">
  <h1>Why are eclipses rare? — an interactive 3D Sun–Earth–Moon model</h1>
  <p>A real-geometry 3D orrery: the Moon's orbit tilted at its true 5.1°, the line of nodes (Rahu &amp; Ketu), and a time scrubber spanning two years of real dates. Watch eclipse seasons come around twice a year — and drag the Moon's tilt to 0° to see an eclipse at every new and full moon. Positions are computed from astronomical data (astronomy-engine); real upcoming eclipses are marked on the timeline.</p>
  ${next ? `<p>Next real eclipse: ${esc(eclipseName(next))} on ${esc(formatDate(next.dateLocal))}, peak ${esc(next.peakLocal)} IST — details on the <a href="/eclipses">eclipses page</a>.</p>` : ""}
  ${faqSection(qa)}
  ${relatedNav()}
</main>`.trim();
  return {
    title: "Why Are Eclipses Rare? Interactive 3D Moon Orbit & Line of Nodes (Rahu–Ketu) | Telugu Panchangam",
    description:
      "Interactive 3D model of the Sun, Earth and Moon: the Moon's 5.1° tilted orbit, the line of nodes (Rahu & Ketu), eclipse seasons, and a tilt slider that shows why eclipses don't happen every month.",
    canonicalPath: "/sky",
    ogTitle: "Why are eclipses rare? Drag time in 3D and find out",
    ogImagePath: "/og-sky.png",
    jsonLd: [
      breadcrumb([
        { name: "Home", path: "/" },
        { name: "Eclipses", path: "/eclipses" },
        { name: "3D Orrery", path: "/sky" },
      ]),
      faqPage(qa),
    ],
    bodyHtml: body,
    maxAge: 3600,
  };
}

// Map a request path to its page meta, or null if it isn't an SEO route.
export function pageForPath(pathname: string): PageMeta | null {
  if (pathname === "/") return homePage();
  if (pathname === "/today") {
    return panchangPage(
      getTodayInTimezone(TZ).toISOString().slice(0, 10),
      true,
    );
  }
  if (pathname === "/festivals") return festivalsListPage();
  if (pathname === "/vrathams") return vrathamsListPage();
  if (pathname === "/eclipses") return eclipsesPage();
  if (pathname === "/rahu-kalam") return rahuKalamPage();
  if (pathname === "/sky") return skyPage();

  let m = pathname.match(/^\/panchangam\/(\d{4}-\d{2}-\d{2})$/);
  if (m) return panchangPage(m[1], false);
  m = pathname.match(/^\/festivals\/([a-z0-9-]+)$/);
  if (m) return festivalPage(m[1]);
  m = pathname.match(/^\/vrathams\/([a-z0-9-]+)$/);
  if (m) return vrathamPage(m[1]);

  return null;
}

// ---- HTML injection (replace-or-insert, so it never silently no-ops) ----

function replaceOrInsert(html: string, re: RegExp, replacement: string): string {
  if (re.test(html)) return html.replace(re, () => replacement);
  return html.replace(/<\/head>/i, () => `  ${replacement}\n</head>`);
}

export function injectSeo(template: string, meta: PageMeta): string {
  const canonical = abs(meta.canonicalPath);
  let html = template;

  // <title>
  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${esc(meta.title)}</title>`);

  // description, canonical, og:* — replace if present, else insert.
  html = replaceOrInsert(
    html,
    /<meta\s+name=["']description["'][^>]*>/i,
    `<meta name="description" content="${esc(meta.description)}" />`,
  );
  html = replaceOrInsert(
    html,
    /<link\s+rel=["']canonical["'][^>]*>/i,
    `<link rel="canonical" href="${esc(canonical)}" />`,
  );
  html = replaceOrInsert(
    html,
    /<meta\s+property=["']og:title["'][^>]*>/i,
    `<meta property="og:title" content="${esc(meta.ogTitle ?? meta.title)}" />`,
  );
  html = replaceOrInsert(
    html,
    /<meta\s+property=["']og:description["'][^>]*>/i,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
  );
  html = replaceOrInsert(
    html,
    /<meta\s+property=["']og:url["'][^>]*>/i,
    `<meta property="og:url" content="${esc(canonical)}" />`,
  );
  // og:image — page-specific card when set, else the shared 1200×630 one
  const ogImage = `${SITE}${meta.ogImagePath ?? "/og-image.png"}`;
  html = replaceOrInsert(
    html,
    /<meta\s+property=["']og:image["'][^>]*>/i,
    `<meta property="og:image" content="${ogImage}" />`,
  );
  html = replaceOrInsert(
    html,
    /<meta\s+property=["']og:image:width["'][^>]*>/i,
    `<meta property="og:image:width" content="1200" />`,
  );
  html = replaceOrInsert(
    html,
    /<meta\s+property=["']og:image:height["'][^>]*>/i,
    `<meta property="og:image:height" content="630" />`,
  );
  html = replaceOrInsert(
    html,
    /<meta\s+property=["']og:image:alt["'][^>]*>/i,
    `<meta property="og:image:alt" content="${esc(meta.description)}" />`,
  );
  // Twitter card
  html = replaceOrInsert(
    html,
    /<meta\s+name=["']twitter:card["'][^>]*>/i,
    `<meta name="twitter:card" content="summary_large_image" />`,
  );
  html = replaceOrInsert(
    html,
    /<meta\s+name=["']twitter:image["'][^>]*>/i,
    `<meta name="twitter:image" content="${ogImage}" />`,
  );
  html = replaceOrInsert(
    html,
    /<meta\s+name=["']twitter:title["'][^>]*>/i,
    `<meta name="twitter:title" content="${esc(meta.title)}" />`,
  );
  html = replaceOrInsert(
    html,
    /<meta\s+name=["']twitter:description["'][^>]*>/i,
    `<meta name="twitter:description" content="${esc(meta.description)}" />`,
  );

  if (meta.noindex) {
    html = replaceOrInsert(html, /<meta\s+name=["']robots["'][^>]*>/i, `<meta name="robots" content="noindex, nofollow" />`);
  }

  // JSON-LD before </head>
  const ld = meta.jsonLd.map(jsonLdTag).join("\n");
  html = html.replace(/<\/head>/i, () => `${ld}\n</head>`);

  // Content into #root (React discards it on hydrate).
  html = html.replace(/<div id="root">\s*<\/div>/i, () => `<div id="root">${meta.bodyHtml}</div>`);

  return html;
}

// ---- sitemap ----
export function buildSitemap(): string {
  const urls: { loc: string; changefreq: string; priority: string }[] = [
    { loc: abs("/"), changefreq: "daily", priority: "1.0" },
    { loc: abs("/today"), changefreq: "daily", priority: "0.9" },
    { loc: abs("/festivals"), changefreq: "weekly", priority: "0.8" },
    { loc: abs("/vrathams"), changefreq: "monthly", priority: "0.8" },
    { loc: abs("/eclipses"), changefreq: "weekly", priority: "0.8" },
    { loc: abs("/rahu-kalam"), changefreq: "daily", priority: "0.8" },
    { loc: abs("/sky"), changefreq: "monthly", priority: "0.7" },
    ...getAllFestivals().map((f) => ({
      loc: abs(`/festivals/${f.id}`),
      changefreq: "monthly",
      priority: "0.7",
    })),
    ...VRATHAMS.map((v) => ({
      loc: abs(`/vrathams/${v.slug}`),
      changefreq: "monthly",
      priority: "0.7",
    })),
  ];
  const body = urls
    .map(
      (u) =>
        `  <url><loc>${u.loc}</loc><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

// ---- llms.txt (https://llmstxt.org) ----
// A curated markdown index for AI crawlers and answer engines. Generated
// dynamically so festival dates, the next eclipse, and today's Rahu Kalam
// stay current without a redeploy.
export function buildLlmsTxt(): string {
  const today = getTodayInTimezone(TZ);
  const todayStr = today.toISOString().slice(0, 10);
  const periods = getDayPeriods(today, TZ);
  const nextEclipse = getUpcomingEclipses(TZ, 1)[0];

  const upcomingFestivals = getAllFestivals()
    .filter((f) => f.date >= todayStr)
    .slice(0, 12);

  const festivalLines = upcomingFestivals
    .map((f) => `- [${f.name} (${f.nameTelugu}) — ${formatDate(f.date)}](${abs(`/festivals/${f.id}`)})`)
    .join("\n");

  const vrathamLines = VRATHAMS.map(
    (v) => `- [${v.nameEn} (${v.nameTe})](${abs(`/vrathams/${v.slug}`)})`,
  ).join("\n");

  return `# Telugu Panchangam (తెలుగు పంచాంగం)

> Bilingual (Telugu & English) Hindu almanac for the Telugu calendar: daily panchangam (tithi, nakshatra, yoga, karana, paksha, masa, samvatsara), festival dates, vratham (puja) procedures, eclipse (grahanam) timings, and daily auspicious/inauspicious periods (Rahu Kalam, Yamagandam, Gulika Kalam, Abhijit and Brahma Muhurtam). All timings are computed from astronomical data (astronomy-engine, Lahiri ayanamsa) rather than pre-typed tables, and adjust to the visitor's city and timezone. Content pages are server-rendered, so every URL below returns full readable HTML without JavaScript.

Key facts:
- Today (${formatDate(todayStr)}, IST): Rahu Kalam ${fmt12(periods.rahuKalam.start)}–${fmt12(periods.rahuKalam.end)}, Yamagandam ${fmt12(periods.yamagandam.start)}–${fmt12(periods.yamagandam.end)}, Gulika Kalam ${fmt12(periods.gulikaKalam.start)}–${fmt12(periods.gulikaKalam.end)}.
${nextEclipse ? `- Next eclipse: ${eclipseName(nextEclipse)} on ${formatDate(nextEclipse.dateLocal)}, peak ${nextEclipse.peakLocal} IST.\n` : ""}- Times on interactive pages adapt to the visitor's timezone; server-rendered content uses IST.

## Daily panchangam
- [Today's panchangam & muhurtam](${abs("/today")}): tithi, nakshatra, yoga, karana, sunrise/sunset, special observances for today
- [Rahu Kalam today](${abs("/rahu-kalam")}): daily & weekly Rahu Kalam, Yamagandam, Gulika Kalam, Abhijit and Brahma Muhurtam
- [Any date's panchangam](${abs("/panchangam/" + todayStr)}): replace the date in the URL (YYYY-MM-DD)

## Eclipses (గ్రహణాలు)
- [Eclipses — dates, timings, nakshatra effects](${abs("/eclipses")}): upcoming and past-year solar/lunar eclipses with IST peak times, affected janma nakshatras, remedies, and city-wise visibility

## Upcoming festivals
${festivalLines}
- [All festival dates](${abs("/festivals")})

## Vratham (puja) guides
${vrathamLines}

## Interactive
- [Why are eclipses rare? — 3D orrery](${abs("/sky")}): the Moon's 5.1° tilted orbit, line of nodes (Rahu & Ketu), eclipse seasons

## Optional
- [Festival calendar feed (.ics)](${abs("/calendar.ics")}): subscribe in Google/Apple Calendar
- [Privacy policy](${abs("/privacy.html")})
- [Sitemap](${abs("/sitemap.xml")})
`;
}

// ---- wiring ----
export function registerSeoRoutes(app: Express, distPath: string): void {
  const templatePath = path.resolve(distPath, "index.html");
  const template = fs.readFileSync(templatePath, "utf-8");

  // Dynamic sitemap — registered explicitly and before any static file or
  // dot-path heuristic, so it isn't shadowed by a stray static sitemap.xml.
  app.get("/sitemap.xml", (_req: Request, res: Response) => {
    res
      .type("application/xml")
      .set("Cache-Control", "public, max-age=3600")
      .send(buildSitemap());
  });

  app.get("/calendar.ics", (_req: Request, res: Response) => {
    res
      .type("text/calendar; charset=utf-8")
      .set("Cache-Control", "public, max-age=3600")
      .send(buildIcs());
  });

  app.get("/llms.txt", (_req: Request, res: Response) => {
    res
      .type("text/plain; charset=utf-8")
      .set("Cache-Control", "public, max-age=3600")
      .send(buildLlmsTxt());
  });

  // Shared sadhana progress: a personal page, so link previews get a real
  // title and description but search engines are told not to index it.
  app.get("/s/:shareId", async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!isEnabled(sadhanaConfigFromEnv())) return next();
      const shared = await loadShare(String(req.params.shareId), Date.now()).catch(() => null);
      if (!shared) return next();
      const lines = shared.activities.map((a) => (a.percent !== null ? `${a.name.en} ${a.percent}%` : a.name.en));
      const streak = shared.regimen ? shared.regimen.streak : shared.activities[0]?.streak ?? 0;
      const title = `${shared.displayName}'s sadhana — Telugu Panchangam`;
      const description = `${streak > 0 ? `${streak}-day streak · ` : ""}${lines.slice(0, 4).join(", ")}`;
      res
        .type("html")
        .set("Cache-Control", "private, max-age=60")
        .send(
          injectSeo(template, {
            title,
            description,
            canonicalPath: `/s/${req.params.shareId}`,
            jsonLd: [],
            bodyHtml: `<main><h1>${esc(title)}</h1><p>${esc(description)}</p></main>`,
            maxAge: 60,
            noindex: true,
          }),
        );
    } catch (err) {
      next(err);
    }
  });

  app.get(
    [
      "/",
      "/today",
      "/festivals",
      "/vrathams",
      "/eclipses",
      "/rahu-kalam",
      "/sky",
      "/panchangam/:date",
      "/festivals/:slug",
      "/vrathams/:slug",
    ],
    (req: Request, res: Response, next: NextFunction) => {
      try {
        const meta = pageForPath(req.path);
        if (!meta) return next(); // unknown slug → fall through to the SPA shell
        res
          .type("html")
          .set("Cache-Control", `public, max-age=${meta.maxAge}`)
          .send(injectSeo(template, meta));
      } catch (err) {
        next(err);
      }
    },
  );
}
