import { useEffect, useState, type ReactNode } from "react";
import { Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Activity, MALA, formatCount, formatDateKey, getStats, singular, readStep, unitLabel } from "@/lib/sadhana/core";
import { useSadhana } from "@/lib/sadhana/store";
import { Diya, MalaRing, useLang } from "./parts";

/**
 * Covers the page, including the tab bar, with a scrolling body and an optional fixed footer.
 */
export function Overlay({ children, footer, testId }: { children: ReactNode; footer?: ReactNode; testId: string }) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[60] bg-background flex flex-col" data-testid={testId}>
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-lg mx-auto w-full px-4 pt-4 pb-8">{children}</div>
      </div>
      {footer && (
        <div className="border-t bg-background">
          <div className="max-w-lg mx-auto w-full px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>
        </div>
      )}
    </div>
  );
}

/**
 * Formats a number of seconds as m:ss.
 */
export function formatClock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/**
 * Shows the control that logs one practice for a day: a mala to tap for japa, a chapter map for a text, a lamp to light for a daily practice.
 */
export function Logger({ activity, day }: { activity: Activity; day: string }) {
  const { lang, t } = useLang();
  const { entries, today, logAmount } = useSadhana();
  const [pulse, setPulse] = useState(false);

  const days = entries[activity.id] || {};
  const stats = getStats(activity, days, today);
  const amount = days[day] || 0;
  const target = Math.max(1, activity.dailyTarget);
  const met = amount >= target;
  const goal = activity.totalTarget || 0;
  const finished = activity.kind === "text" && stats.remaining === 0;
  const beads = amount > 0 && amount % MALA === 0 ? MALA : amount % MALA;

  /**
   * Adds one japa to the day, pulsing the mala and buzzing when a round completes.
   */
  const count = () => {
    logAmount(activity.id, 1, day);
    if ((amount + 1) % MALA !== 0) return;
    navigator.vibrate?.(60);
    setPulse(true);
    setTimeout(() => setPulse(false), 320);
  };

  if (activity.kind === "count") {
    return (
      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={count}
          aria-label={t("లెక్కించడానికి నొక్కండి", "Tap to count")}
          className={`relative select-none rounded-full transition-transform duration-200 ${pulse ? "scale-105" : ""}`}
          style={{ touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}
          data-testid="button-mala"
        >
          <MalaRing size={288} count={beads} />
          <span className="absolute inset-0 grid place-items-center pointer-events-none">
            <span className="text-center">
              <span className="block font-display text-7xl font-semibold tabular-nums leading-none" data-testid="text-count">{formatCount(amount)}</span>
              <span className="block text-sm text-muted-foreground mt-2">/ {formatCount(target)}</span>
            </span>
          </span>
        </button>
        <p className={`text-sm font-medium ${met ? "text-primary" : "text-muted-foreground"}`}>
          {met
            ? t("నేటి సంకల్పం పూర్తయింది", "Today's sankalpa is complete")
            : amount === 0
              ? t("మాలపై ఎక్కడైనా నొక్కండి", "Tap anywhere on the mala")
              : `${t("మాల", "Mala")} ${Math.floor(amount / MALA) + 1} / ${Math.ceil(target / MALA)}`}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" className="min-h-11" onClick={() => logAmount(activity.id, -1, day)} disabled={amount === 0}>
            <RotateCcw /> {t("వెనక్కి", "Undo")}
          </Button>
          <Button variant="outline" className="min-h-11" onClick={() => logAmount(activity.id, MALA, day)}>
            {t("ఒక పూర్తి మాల", "Add a full mala")}
          </Button>
        </div>
      </div>
    );
  }

  if (activity.kind === "text") {
    const unit = activity.unit[lang];
    const step = readStep(activity, amount);
    return (
      <div className="rounded-xl border border-card-border bg-card p-5 space-y-4">
        <div className="flex items-baseline gap-2">
          <span className="font-display text-4xl font-semibold tabular-nums" data-testid="text-read-total">{formatCount(stats.total)}</span>
          <span className="flex-1 text-muted-foreground">{goal > 0 ? `/ ${formatCount(goal)} ${unitLabel(activity.unit, goal, lang)}` : `${unit} ${t("చదివారు", "read so far")}`}</span>
          {goal > 0 && <span className="font-semibold text-primary">{stats.percent ?? 0}%</span>}
        </div>
        {(target > 1 || goal === 0) && (
          <p className={`text-sm font-medium ${met ? "text-primary" : "text-muted-foreground"}`} data-testid="text-read-today">
            {lang === "te" ? `ఈ రోజు: ${formatCount(amount)} / ${formatCount(target)} ${unitLabel(activity.unit, target, lang)}` : `${formatCount(amount)} of ${formatCount(target)} ${unitLabel(activity.unit, target, lang)} for this day`}
          </p>
        )}
        {goal === 0 ? null : goal <= 120 ? (
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: goal }, (_, i) => {
              const read = i < stats.total;
              const next = i === stats.total;
              return (
                <span
                  key={i}
                  className={`${goal <= 24 ? "h-10 w-10 text-sm" : "h-4 w-4"} grid place-items-center rounded-md border font-medium ${read ? "bg-primary text-primary-foreground border-primary-border" : next ? "border-primary text-primary" : "text-muted-foreground"}`}
                >
                  {goal <= 24 ? i + 1 : ""}
                </span>
              );
            })}
          </div>
        ) : (
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <div className="h-full rounded-full bg-primary" style={{ width: `${stats.percent ?? 0}%` }} />
          </div>
        )}
        {finished ? (
          <p className="flex items-center gap-2 font-medium text-primary"><Diya size={22} /> {t("పూర్తయింది", "Completed")}</p>
        ) : (
          <div className="flex gap-2">
            <Button className="flex-1 min-h-12 text-base" onClick={() => logAmount(activity.id, step, day)} data-testid="button-finish-unit">
              <Check />
              {step > 1
                ? lang === "te" ? `${step} ${unit} చదివాను` : `Read ${step} ${unit}`
                : target > 1 || goal === 0
                  ? lang === "te" ? `మరో 1 ${unitLabel(activity.unit, 1, lang)} చదివాను` : `Read 1 more ${singular(activity.unit.en)}`
                  : lang === "te" ? `చదివాను · ${stats.total + 1} / ${goal}` : `Finished ${singular(activity.unit.en)} ${stats.total + 1}`}
            </Button>
            {step > 1 && (
              <Button variant="outline" className="min-h-12 px-4 text-base" onClick={() => logAmount(activity.id, 1, day)} aria-label={t("ఒకటి జోడించు", "Add one")} data-testid="button-add-one">
                +1
              </Button>
            )}
          </div>
        )}
        <div className="flex items-center min-h-9">
          {amount > 0 && (
            <Button variant="ghost" size="sm" onClick={() => logAmount(activity.id, -1, day)}>
              <RotateCcw /> {t("వెనక్కి", "Undo")}
            </Button>
          )}
          {stats.finishOn && (
            <span className="flex-1 text-right text-sm text-muted-foreground">
              {t("ఈ వేగంతో పూర్తయ్యే తేదీ", "At this pace you finish on")} {formatDateKey(stats.finishOn, lang)}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={() => logAmount(activity.id, met ? -amount : 1, day)}
        role="checkbox"
        aria-checked={met}
        aria-label={activity.name[lang]}
        className={`grid place-items-center h-48 w-48 rounded-full border-2 transition-colors ${met ? "bg-card" : ""}`}
        style={{ borderColor: met ? "hsl(var(--gold))" : "hsl(var(--cel-line))", boxShadow: met ? "0 0 55px var(--moon-glow)" : undefined, touchAction: "manipulation" }}
        data-testid="button-lamp"
      >
        <Diya size={96} lit={met} />
      </button>
      <p className={`text-sm font-medium ${met ? "text-primary" : "text-muted-foreground"}`}>
        {met ? t("ఈరోజు పూర్తయింది", "Done today") : t("పూర్తయినట్లు గుర్తించు", "Mark done")}
      </p>
    </div>
  );
}
