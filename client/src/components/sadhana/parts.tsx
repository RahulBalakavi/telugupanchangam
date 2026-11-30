import type { ReactNode } from "react";
import { ChevronRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from "@/hooks/use-language";
import { Activity, ActivityKind, Lang, MALA, WEEKDAYS, formatCount, getStats, singular, UnitOption, readStep, tracksDaily, unitLabel, unitOptions } from "@/lib/sadhana/core";
import { useSadhana } from "@/lib/sadhana/store";

export const KIND_EMOJI: Record<ActivityKind, string> = { count: "📿", text: "📖", check: "🪔" };

/**
 * Returns the site language as the two-letter code the sadhana data is keyed by, with the site's translate helper.
 */
export function useLang(): { lang: Lang; t: (telugu: string, english: string) => string } {
  const { language, t } = useLanguage();
  return { lang: language === "telugu" ? "te" : "en", t };
}

/**
 * Draws an oil lamp, with its flame when lit; the mark of a kept streak.
 */
export function Diya({ size = 18, lit = true }: { size?: number; lit?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="flex-none">
      {lit && <path d="M12 1.5c2.4 3.300 3.600 5.400 3.600 7.400a3.600 3.600 0 0 1-7.200 0c0-2 1.200-4.100 3.600-7.400z" fill="hsl(var(--gold))" />}
      <path d="M2.500 14h19c0 4.400-4.200 7.500-9.500 7.500S2.500 18.400 2.500 14z" fill={lit ? "hsl(var(--saffron))" : "hsl(var(--cel-line))"} />
    </svg>
  );
}

/**
 * Draws the site's gold-ringed chip around an emoji.
 */
export function Chip({ children, size = "h-12 w-12 text-xl" }: { children: ReactNode; size?: string }) {
  return (
    <span
      className={`flex-none grid place-items-center rounded-2xl border ${size}`}
      style={{ borderColor: "hsl(var(--gold-deep))", background: "radial-gradient(circle at 30% 30%, hsl(var(--saffron) / 0.2), transparent 70%)" }}
    >
      {children}
    </span>
  );
}

/**
 * Draws a circular progress ring around its children.
 */
export function ProgressRing({ size, stroke = 8, ratio, children }: { size: number; stroke?: number; ratio: number; children?: ReactNode }) {
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, ratio));
  return (
    <div className="relative flex-none" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="hsl(var(--cel-line) / .6)" strokeWidth={stroke} fill="none" />
        {clamped > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={clamped >= 1 ? "hsl(var(--gold))" : "hsl(var(--saffron))"}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${length * clamped} ${length}`}
            fill="none"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

/**
 * Draws a mala of 108 beads with a guru bead at the top, lighting one bead per count.
 */
export function MalaRing({ size, count }: { size: number; count: number }) {
  const center = size / 2;
  const radius = center - 12;
  const bead = Math.max(2.2, (Math.PI * radius) / MALA - 1.2);
  return (
    <svg width={size} height={size} aria-hidden="true">
      {Array.from({ length: MALA }, (_, i) => {
        const angle = ((i + 1) / (MALA + 1)) * Math.PI * 2 - Math.PI / 2;
        return (
          <circle
            key={i}
            cx={center + radius * Math.cos(angle)}
            cy={center + radius * Math.sin(angle)}
            r={i === count - 1 ? bead * 1.7 : bead}
            fill={i < count ? "hsl(var(--saffron))" : "hsl(var(--cel-line))"}
          />
        );
      })}
      <circle cx={center} cy={center - radius} r={bead * 2.4} fill={count >= MALA ? "hsl(var(--gold))" : "hsl(var(--gold-deep))"} />
    </svg>
  );
}

/**
 * Lets the user choose the weekdays a practice is done on; an undefined value means every day.
 */
export function DayPicker({ value, onChange }: { value?: number[]; onChange: (days?: number[]) => void }) {
  const { lang } = useLang();
  const chosen = value && value.length > 0 ? value : [0, 1, 2, 3, 4, 5, 6];

  /**
   * Flips one weekday, never leaving the practice without a day.
   */
  const toggle = (weekday: number) => {
    const next = chosen.includes(weekday) ? chosen.filter(d => d !== weekday) : [...chosen, weekday].sort();
    if (next.length > 0) onChange(next.length === 7 ? undefined : next);
  };

  return (
    <div className="flex gap-1.5">
      {WEEKDAYS.map((day, weekday) => {
        const selected = chosen.includes(weekday);
        return (
          <button
            key={weekday}
            type="button"
            onClick={() => toggle(weekday)}
            role="checkbox"
            aria-checked={selected}
            aria-label={day[lang]}
            className={`flex-1 h-10 rounded-md text-sm font-medium border ${selected ? "bg-primary text-primary-foreground border-primary-border" : "bg-muted text-foreground border-transparent"}`}
          >
            {day.letter[lang]}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Lets the reader of a text choose the unit it is counted in, such as pages or chapters; renders nothing where there is no choice.
 */
export function UnitPicker({ activity, onChange }: { activity: Pick<Activity, "kind" | "catalogId" | "unit">; onChange: (option: UnitOption) => void }) {
  const { lang } = useLang();
  const options = unitOptions(activity);
  if (options.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" data-testid="unit-picker">
      {options.map(option => {
        const selected = option.unit.en === activity.unit.en;
        return (
          <button
            key={option.unit.en}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => { if (!selected) onChange(option); }}
            className={`min-h-11 rounded-md border px-4 text-sm font-medium ${selected ? "bg-primary text-primary-foreground border-primary-border" : "bg-card border-card-border"}`}
            data-testid={`unit-${option.unit.en}`}
          >
            {option.unit[lang]}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Lists the weekdays a practice is scheduled on, or says it is daily.
 */
export function daysLabel(days: number[] | undefined, lang: Lang): string {
  if (!days || days.length === 0 || days.length === 7) return lang === "te" ? "ప్రతి రోజు" : "Every day";
  return days.map(d => WEEKDAYS[d].short[lang]).join(", ");
}

/**
 * Shows one practice as a card: what is left today, its streak, and a one-tap action.
 *
 * A resting practice, not scheduled today, shows its weekdays instead of an action.
 */
export function PracticeRow({ activity, resting = false, onOpen }: { activity: Activity; resting?: boolean; onOpen: (id: string) => void }) {
  const { lang, t } = useLang();
  const { entries, today, logAmount } = useSadhana();
  const stats = getStats(activity, entries[activity.id] || {}, today);
  const finished = activity.kind === "text" && stats.remaining === 0;
  const target = Math.max(1, activity.dailyTarget);
  const daily = activity.kind === "text" && tracksDaily(activity);

  const status = resting
    ? daysLabel(activity.days, lang)
    : activity.kind === "count"
      ? `${formatCount(stats.today)} / ${formatCount(target)}`
      : activity.kind === "check"
        ? stats.doneToday ? t("ఈరోజు పూర్తయింది", "Done today") : t("ఈరోజు ఇంకా కాలేదు", "Not yet today")
        : finished
          ? `${t("పూర్తయింది", "Completed")} · ${formatCount(stats.total)} ${unitLabel(activity.unit, stats.total, lang)}`
          : daily
            ? `${formatCount(stats.today)} / ${formatCount(target)} ${unitLabel(activity.unit, target, lang)} ${t("ఈరోజు", "today")}`
            : lang === "te"
              ? `${formatCount(stats.total)} / ${formatCount(activity.totalTarget || 0)} ${activity.unit.te}`
              : `Next: ${singular(activity.unit.en)} ${stats.total + 1} of ${activity.totalTarget}`;
  const ratio = activity.kind === "text" && !daily ? (stats.percent ?? 0) / 100 : Math.min(1, stats.today / target);
  const step = readStep(activity, stats.today);

  /**
   * Logs today's practice in one tap, or opens the counter for japa.
   */
  const act = () => {
    if (activity.kind === "count") onOpen(activity.id);
    else if (activity.kind === "check") logAmount(activity.id, stats.doneToday ? -stats.today : 1);
    else logAmount(activity.id, step);
  };

  return (
    <Card className="hover-elevate" data-testid={`card-practice-${activity.id}`}>
      <CardContent className="p-4 flex items-center gap-3">
        <button type="button" onClick={() => onOpen(activity.id)} className="flex items-center gap-3 flex-1 min-w-0 text-left">
          <Chip>{KIND_EMOJI[activity.kind]}</Chip>
          <span className="min-w-0 flex-1 block">
            <span className="font-telugu text-lg font-semibold leading-tight block line-clamp-2">{activity.name[lang]}</span>
            <span className="text-sm text-muted-foreground flex items-center gap-2 mt-0.5">
              <span className="truncate">{status}</span>
              {stats.streak > 0 && (
                <span className="flex items-center gap-1 text-foreground font-medium tabular-nums">
                  <Diya size={14} /> {stats.streak}
                </span>
              )}
            </span>
            {activity.kind !== "check" && !resting && (
              <span className="block h-1 rounded-full bg-muted mt-2 overflow-hidden">
                <span className="block h-full rounded-full" style={{ width: `${Math.round(ratio * 100)}%`, background: stats.doneToday ? "hsl(var(--gold))" : "hsl(var(--saffron))" }} />
              </span>
            )}
          </span>
        </button>
        {resting ? (
          <ChevronRight className="h-5 w-5 text-muted-foreground flex-none" />
        ) : finished || (activity.kind === "check" && stats.doneToday) ? (
          <Button variant="outline" size="icon" className="h-11 w-11 rounded-full border-primary/40" onClick={act} disabled={finished} aria-label={t("వెనక్కి", "Undo")}>
            <Check className="text-primary" />
          </Button>
        ) : (
          <Button variant={stats.doneToday ? "secondary" : "default"} className="min-h-11 min-w-[4.5rem]" onClick={act} data-testid={`button-log-${activity.id}`}>
            {activity.kind === "count" ? t("జపం", "Count") : activity.kind === "check" ? t("పూర్తి", "Done") : `+${step}`}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
