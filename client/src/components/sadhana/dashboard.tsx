import { useEffect, useState } from "react";
import { Check, Compass, Play, Plus, Share2, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CatalogItem, WEEKDAYS, addDays, dayCompletion, estimateMinutes, formatCount, formatDateKey, getStats, getSuggestion, isScheduledOn, regimenStreak, weekdayOf } from "@/lib/sadhana/core";
import { useSadhana } from "@/lib/sadhana/store";
import { formatClock } from "./logger";
import { Chip, Diya, PracticeRow, ProgressRing, useLang } from "./parts";
import { ReminderCard } from "./reminder";

interface DashboardProps {
  dayLine: string;
  tithi?: string;
  onQuiz: () => void;
  onEdit: (adding: boolean) => void;
  onSession: () => void;
  onOpen: (id: string) => void;
  onShare: () => void;
}

/**
 * Shows today's sadhana as a plan to start, with the week's rhythm, running totals and past sessions.
 */
export function Dashboard({ dayLine, tithi, onQuiz, onEdit, onSession, onOpen, onShare }: DashboardProps) {
  const { lang, t } = useLang();
  const { activities, entries, today, profile, sessions, active, addActivity } = useSadhana();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);

  if (activities.length === 0) {
    return (
      <section className="cel-hero rounded-[18px] p-7 md:p-10 max-w-2xl mx-auto" data-testid="sadhana-welcome">
        <Chip size="h-14 w-14 text-2xl">🪔</Chip>
        <div className="cel-eyebrow mt-5">{t("సాధన", "Sadhana")}</div>
        <h2 className="cel-headline text-3xl md:text-4xl mt-2">{t("మీకు సరిపడే సాధన", "A sadhana that fits you")}</h2>
        <p className="text-muted-foreground mt-3">
          {t(
            "7 చిన్న ప్రశ్నలకు సమాధానమిస్తే, మీ దైవం, సమయం, లక్ష్యానికి తగిన రోజువారీ సాధన క్రమం వస్తుంది. దేన్నైనా మార్చుకోవచ్చు.",
            "Answer 7 short questions and get a daily regimen for your devata, your time and your goal. You can change anything in it.",
          )}
        </p>
        <div className="flex flex-wrap gap-2 mt-6">
          <Button className="min-h-12 px-6 text-base" onClick={onQuiz} data-testid="button-build-regimen">
            {t("నా సాధన క్రమం రూపొందించు", "Build my regimen")}
          </Button>
          <Button variant="ghost" className="min-h-12" onClick={() => onEdit(true)} data-testid="button-choose-myself">
            {t("నేనే ఎంచుకుంటాను", "Choose practices myself")}
          </Button>
        </div>
      </section>
    );
  }

  const due = activities.filter(a => isScheduledOn(a, today));
  const resting = activities.filter(a => !isScheduledOn(a, today));
  const doneFlags = due.map(a => getStats(a, entries[a.id] || {}, today).doneToday);
  const todo = due.filter((_, i) => !doneFlags[i]);
  const done = due.filter((_, i) => doneFlags[i]);
  const minutesLeft = todo.reduce((sum, a) => sum + estimateMinutes(a), 0);
  const week = [6, 5, 4, 3, 2, 1, 0].map(back => addDays(today, -back));
  const ratios = week.map(key => dayCompletion(activities, entries, key));
  const streak = regimenStreak(activities, entries, today);
  const totalJapa = activities
    .filter(a => a.kind === "count")
    .reduce((sum, a) => sum + Object.values(entries[a.id] || {}).reduce((s, n) => s + n, 0), 0);
  const allDone = due.length > 0 && todo.length === 0;
  const elapsed = active ? Math.max(0, Math.floor((now - active.startedAt) / 1000)) : 0;
  const suggestion = getSuggestion(tithi, today);
  const showSuggestion = suggestion !== null && !activities.some(a => a.catalogId === suggestion.id);

  /**
   * Starts tracking a catalog practice with its default targets.
   */
  const start = (item: CatalogItem) => {
    const { id, ...rest } = item;
    addActivity({ ...rest, catalogId: id });
  };

  const metrics = [
    { label: t("రోజుల వరుస", "Day streak"), value: String(streak), lamp: true },
    { label: t("ఈ వారం", "This week"), value: `${ratios.filter(r => r !== null && r >= 1).length}/${ratios.filter(r => r !== null).length}`, lamp: false },
    { label: t("మొత్తం జపం", "Total japa"), value: formatCount(totalJapa), lamp: false },
  ];

  return (
    <div className="space-y-6 max-w-2xl mx-auto" data-testid="sadhana-dashboard">
      <section className="cel-hero rounded-[18px] p-6 md:p-8">
        <div className="flex items-center gap-5">
          <div className="min-w-0 flex-1">
            <div className="cel-eyebrow">{dayLine}</div>
            <h2 className="cel-headline text-3xl md:text-4xl mt-2" data-testid="text-sadhana-today">
              {due.length === 0
                ? t("ఈరోజు విరామం", "A rest day")
                : allDone
                  ? t("నేటి సాధన పూర్తయింది", "Today's sadhana is complete")
                  : lang === "te" ? `~${minutesLeft} ని. మిగిలింది` : `~${minutesLeft} min left`}
            </h2>
            {todo.length > 0 && <p className="text-muted-foreground mt-2 line-clamp-2">{todo.map(a => a.name[lang]).join(" · ")}</p>}
          </div>
          <ProgressRing size={96} ratio={due.length > 0 ? done.length / due.length : 0}>
            <span className="font-display text-2xl font-semibold tabular-nums">{done.length}/{due.length}</span>
          </ProgressRing>
        </div>
        {due.length > 0 && (!allDone || active) && (
          <Button className="w-full min-h-12 text-base mt-6" onClick={onSession} data-testid="button-start-session">
            <Play />
            {active
              ? `${t("కొనసాగించు", "Resume")} · ${formatClock(elapsed)}`
              : done.length > 0 ? t("సాధన కొనసాగించు", "Continue sadhana") : t("సాధన ప్రారంభించు", "Start sadhana")}
          </Button>
        )}
      </section>

      <div className="grid grid-cols-3 gap-px cel-strip rounded-[14px] overflow-hidden">
        {metrics.map(metric => (
          <div key={metric.label} className="cel-strip-cell p-4">
            <div className="cel-metric-k !tracking-[0.08em] text-[0.64rem] whitespace-nowrap">{metric.label}</div>
            <p className="font-telugu text-2xl mt-2 flex items-center gap-2 tabular-nums">
              {metric.lamp && <Diya size={20} lit={streak > 0} />}
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      <Card>
        <CardContent className="p-4 flex justify-between">
          {week.map((key, i) => {
            const ratio = ratios[i];
            const full = ratio !== null && ratio >= 1;
            const isToday = key === today;
            return (
              <div key={key} className={`flex flex-col items-center gap-2 ${ratio === null ? "opacity-40" : ""}`}>
                <span className={`text-xs ${isToday ? "font-bold text-foreground" : "text-muted-foreground"}`}>{WEEKDAYS[weekdayOf(key)].letter[lang]}</span>
                <span
                  className={`relative grid place-items-center h-9 w-9 rounded-md border overflow-hidden ${full ? "bg-primary border-primary-border" : isToday ? "border-primary" : ""}`}
                  aria-label={formatDateKey(key, lang)}
                >
                  {full ? (
                    <Check className="h-4 w-4 text-primary-foreground" />
                  ) : ratio ? (
                    <span className="absolute inset-x-0 bottom-0" style={{ height: `${Math.round(ratio * 100)}%`, background: "hsl(var(--gold))" }} />
                  ) : null}
                </span>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {showSuggestion && suggestion && (
        <div className="flex items-center gap-3 rounded-xl border px-4 py-3" style={{ borderColor: "hsl(var(--gold-deep))", background: "hsl(var(--gold) / .12)" }}>
          <span className="flex-1 text-sm font-medium">✦ {t("ఈరోజు అనుకూలం:", "A good day for")} {suggestion.name[lang]}</span>
          <Button variant="outline" size="sm" onClick={() => start(suggestion)}>{t("జోడించు", "Add")}</Button>
        </div>
      )}

      {todo.length > 0 && (
        <div className="space-y-3">
          <h3 className="cel-panel-title">{t("ఈరోజు చేయవలసినవి", "To do today")}</h3>
          {todo.map(a => <PracticeRow key={a.id} activity={a} onOpen={onOpen} />)}
        </div>
      )}
      {done.length > 0 && (
        <div className="space-y-3">
          <h3 className="cel-panel-title">{t("ఈరోజు పూర్తయినవి", "Done today")}</h3>
          {done.map(a => <PracticeRow key={a.id} activity={a} onOpen={onOpen} />)}
        </div>
      )}
      {resting.length > 0 && (
        <div className="space-y-3">
          <h3 className="cel-panel-title">{t("ఇతర రోజుల్లో", "On other days")}</h3>
          {resting.map(a => <PracticeRow key={a.id} activity={a} resting onOpen={onOpen} />)}
        </div>
      )}

      {sessions.length > 0 && (
        <div className="space-y-3">
          <h3 className="cel-panel-title">{t("ఇటీవలి సాధనలు", "Recent sessions")}</h3>
          <Card>
            <CardContent className="p-0 divide-y">
              {sessions.slice(0, 3).map(session => (
                <div key={session.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="font-medium">{session.day === today ? t("ఈరోజు", "Today") : formatDateKey(session.day, lang)}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {Math.max(1, Math.round((session.endedAt - session.startedAt) / 60000))} {t("ని.", "min")} · {session.done}/{session.planned}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      <ReminderCard />

      <div className="cel-rule" />
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="ghost" onClick={onShare} data-testid="button-share-regimen"><Share2 /> {t("పంచుకోండి & ఖాతా", "Share & account")}</Button>
        <Button variant="ghost" onClick={() => onEdit(false)} data-testid="button-edit-regimen"><SlidersHorizontal /> {t("క్రమం మార్చు", "Edit regimen")}</Button>
        <Button variant="ghost" onClick={() => onEdit(true)}><Plus /> {t("సాధన జోడించు", "Add a practice")}</Button>
        <Button variant="ghost" onClick={onQuiz}><Compass /> {profile ? t("ప్రశ్నలు మళ్ళీ", "Retake the questions") : t("నా కోసం సూచించు", "Suggest a regimen for me")}</Button>
      </div>
    </div>
  );
}
