import { useEffect, useState } from "react";
import { ArrowLeft, Check, ChevronDown, Clock, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCount, getStats, isScheduledOn, regimenStreak } from "@/lib/sadhana/core";
import { useSadhana } from "@/lib/sadhana/store";
import { Logger, Overlay, formatClock } from "./logger";
import { Diya, useLang } from "./parts";
import { ReadButton } from "./reader";

interface Summary {
  seconds: number;
  done: number;
  planned: number;
}

/**
 * Walks through today's practices one at a time against a running clock, then shows what the session achieved.
 */
export function Session({ sankalpa, onClose, onFinished }: { sankalpa: string; onClose: () => void; onFinished: () => void }) {
  const { lang, t } = useLang();
  const { activities, entries, today, active, startSession, finishSession } = useSadhana();
  const due = activities.filter(a => isScheduledOn(a, today));
  const isDone = due.map(a => getStats(a, entries[a.id] || {}, today).doneToday);
  const [index, setIndex] = useState(() => Math.max(0, isDone.indexOf(false)));
  const [summary, setSummary] = useState<Summary | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    startSession();
  }, [startSession]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const elapsed = active ? Math.max(0, Math.floor((now - active.startedAt) / 1000)) : 0;
  const position = Math.min(index, Math.max(0, due.length - 1));
  const current = due[position];
  const last = position >= due.length - 1;
  const doneCount = isDone.filter(Boolean).length;

  /**
   * Stops the clock, records the session and shows its summary.
   */
  const finish = () => {
    setSummary({ seconds: elapsed, done: doneCount, planned: due.length });
    finishSession(doneCount, due.length);
    onFinished();
  };

  if (summary || !current) {
    const result = summary || { seconds: 0, done: doneCount, planned: due.length };
    const complete = result.planned > 0 && result.done >= result.planned;
    const tiles = [
      { label: t("సమయం", "Time"), value: formatClock(result.seconds) },
      { label: t("సాధనలు", "Practices"), value: `${result.done}/${result.planned}` },
      { label: t("రోజుల వరుస", "Day streak"), value: String(regimenStreak(activities, entries, today)) },
    ];
    return (
      <Overlay
        testId="sadhana-summary"
        footer={<Button className="w-full min-h-12 text-base" onClick={onClose} data-testid="button-summary-done">{t("సరే", "Done")}</Button>}
      >
        <div className="flex flex-col items-center text-center pt-10">
          <span className="cel-halo grid place-items-center h-28 w-28"><Diya size={72} lit={result.done > 0} /></span>
          <h2 className="cel-headline text-3xl mt-6" data-testid="text-summary-title">{complete ? t("సాధన పూర్తయింది", "Sadhana complete") : t("సాధన నమోదైంది", "Session saved")}</h2>
          <p className="text-sm text-muted-foreground mt-2">{sankalpa}</p>
        </div>
        <div className="grid grid-cols-3 gap-px cel-strip rounded-[14px] overflow-hidden mt-8">
          {tiles.map(tile => (
            <div key={tile.label} className="cel-strip-cell p-4 text-center">
              <div className="cel-metric-k !tracking-[0.08em] text-[0.64rem] whitespace-nowrap">{tile.label}</div>
              <p className="font-telugu text-2xl mt-2 tabular-nums">{tile.value}</p>
            </div>
          ))}
        </div>
        <Card className="mt-4">
          <CardContent className="p-0 divide-y">
            {due.map(a => {
              const stats = getStats(a, entries[a.id] || {}, today);
              return (
                <div key={a.id} className="flex items-center gap-3 px-4 py-3">
                  <span className={`grid place-items-center h-7 w-7 rounded-md flex-none ${stats.doneToday ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                    {stats.doneToday ? <Check className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
                  </span>
                  <span className="flex-1 min-w-0 font-telugu text-lg truncate">{a.name[lang]}</span>
                  {a.kind === "count" && <span className="text-sm text-muted-foreground tabular-nums">{formatCount(stats.today)}</span>}
                  {stats.streak > 0 && <span className="flex items-center gap-1 text-sm font-medium tabular-nums"><Diya size={14} /> {stats.streak}</span>}
                </div>
              );
            })}
          </CardContent>
        </Card>
      </Overlay>
    );
  }

  const currentDone = isDone[position];

  return (
    <Overlay
      testId="sadhana-session"
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" size="icon" className="h-12 w-12" onClick={() => setIndex(position - 1)} disabled={position === 0} aria-label={t("వెనుకకు", "Back")}>
            <ArrowLeft />
          </Button>
          <Button variant={currentDone ? "default" : "secondary"} className="flex-1 min-h-12 text-base" onClick={() => (last ? finish() : setIndex(position + 1))} data-testid="button-session-next">
            {last ? t("ముగించు", "Finish") : currentDone ? `${t("తదుపరి", "Next")}: ${due[position + 1].name[lang]}` : t("దాటవేయి", "Skip")}
          </Button>
        </div>
      }
    >
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" className="h-10 w-10 rounded-full" onClick={onClose} aria-label={t("తగ్గించు", "Minimise")}>
          <ChevronDown />
        </Button>
        <div className="flex-1 flex items-center justify-center gap-1.5 font-display text-xl font-semibold tabular-nums" data-testid="text-session-clock">
          <Clock className="h-4 w-4 text-muted-foreground" /> {formatClock(elapsed)}
        </div>
        <Button variant="ghost" className="min-h-10 text-primary" onClick={finish} data-testid="button-session-finish">{t("ముగించు", "Finish")}</Button>
      </div>

      <div className="flex gap-1 mt-3">
        {due.map((a, i) => (
          <button key={a.id} type="button" onClick={() => setIndex(i)} aria-label={a.name[lang]} className="flex-1 h-7 flex items-center">
            <span className={`block w-full rounded-full ${i === position ? "h-2.5" : "h-1.5"}`} style={{ background: isDone[i] ? "hsl(var(--gold))" : i === position ? "hsl(var(--primary))" : "hsl(var(--muted))" }} />
          </button>
        ))}
      </div>

      <div className="text-center mt-4 mb-6">
        <div className="cel-eyebrow">{position + 1} / {due.length}</div>
        <h2 className="font-telugu text-2xl md:text-3xl font-semibold mt-2" data-testid="text-session-practice">{current.name[lang]}</h2>
        {current.why && <p className="text-sm text-muted-foreground mt-1">{current.why[lang]}</p>}
      </div>

      <div className="space-y-3">
        <ReadButton key={`read-${current.id}`} activity={current} />
        <Logger key={current.id} activity={current} day={today} />
      </div>
    </Overlay>
  );
}
