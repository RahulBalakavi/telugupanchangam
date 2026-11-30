import { useState } from "react";
import { ChevronLeft, Minus, Plus, Share2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MALA, WEEKDAYS, addDays, formatCount, formatDateKey, getStats, isScheduledOn, targetOn, weekdayOf, UnitOption, unitLabel } from "@/lib/sadhana/core";
import { useSadhana } from "@/lib/sadhana/store";
import { Logger, Overlay } from "./logger";
import { DayPicker, Diya, UnitPicker, useLang } from "./parts";
import { ReadButton } from "./reader";
import { Resources } from "./resources";

const CALENDAR_DAYS = 35;

/**
 * Lets the user log one practice for today or a missed day, and review and adjust it.
 */
export function Detail({ id, onClose, onShare }: { id: string; onClose: () => void; onShare: (id: string) => void }) {
  const { lang, t } = useLang();
  const { activities, entries, today, updateActivity, removeActivity, setUnit } = useSadhana();
  const [picked, setPicked] = useState<string | null>(null);
  const [totalText, setTotalText] = useState<string | null>(null);
  const activity = activities.find(a => a.id === id);

  if (!activity) {
    return (
      <Overlay testId="sadhana-detail">
        <p className="text-center text-muted-foreground pt-16">{t("ఈ సాధన ఇక లేదు.", "This practice no longer exists.")}</p>
        <div className="flex justify-center mt-4"><Button variant="outline" onClick={onClose}>{t("వెనుకకు", "Back")}</Button></div>
      </Overlay>
    );
  }

  const days = entries[activity.id] || {};
  const stats = getStats(activity, days, today);
  const day = picked && picked <= today ? picked : today;
  const step = activity.kind === "count" ? MALA : 1;
  const firstDay = addDays(today, -(CALENDAR_DAYS - 1) - weekdayOf(addDays(today, -(CALENDAR_DAYS - 1))));
  const lastDay = addDays(today, 6 - weekdayOf(today));
  const calendar: string[] = [];
  for (let key = firstDay; key <= lastDay; key = addDays(key, 1)) calendar.push(key);

  /**
   * Deletes the practice after confirmation.
   */
  const remove = () => {
    if (!window.confirm(t("ఈ సాధనను, దాని చరిత్రను తొలగించాలా?", "Delete this practice and its history?"))) return;
    removeActivity(activity.id);
    onClose();
  };

  /**
   * Applies a typed overall goal; an empty value clears it where a goal is optional.
   */
  const commitTotal = () => {
    if (totalText === null) return;
    const parsed = parseInt(totalText.replace(/[^0-9]/g, ""), 10);
    if (parsed > 0) updateActivity(activity.id, { totalTarget: parsed });
    else updateActivity(activity.id, { totalTarget: undefined });
    setTotalText(null);
  };

  /**
   * Switches the unit the text is read in, confirming first when that clears what has been logged.
   */
  const changeUnit = (option: UnitOption) => {
    const warning = t("యూనిట్ మారిస్తే ఈ పారాయణ ప్రగతి మళ్ళీ మొదలవుతుంది. మార్చాలా?", "Changing the unit restarts this reading's progress. Change it?");
    if (stats.total > 0 && !window.confirm(warning)) return;
    setTotalText(null);
    setUnit(activity.id, option);
  };

  const figures = [
    { label: t("రోజుల వరుస", "Day streak"), value: String(stats.streak), lamp: true },
    { label: t("ఉత్తమ వరుస", "Best streak"), value: String(stats.bestStreak), lamp: false },
    activity.kind === "count"
      ? { label: t("మొత్తం", "Total"), value: formatCount(stats.total), lamp: false }
      : { label: t("పూర్తయిన రోజులు", "Days done"), value: String(stats.activeDays), lamp: false },
  ];

  return (
    <Overlay testId="sadhana-detail">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" className="h-10 w-10 rounded-full" onClick={onClose} aria-label={t("వెనుకకు", "Back")}><ChevronLeft /></Button>
        <h2 className="flex-1 min-w-0 font-telugu text-2xl font-semibold text-center truncate">{activity.name[lang]}</h2>
        <Button variant="outline" size="icon" className="h-10 w-10 rounded-full" onClick={() => onShare(activity.id)} aria-label={t("ప్రగతిని పంచుకోండి", "Share progress")}><Share2 /></Button>
      </div>
      {activity.why && <p className="text-sm text-muted-foreground text-center mt-1">{activity.why[lang]}</p>}

      {day !== today && (
        <div className="flex items-center gap-3 rounded-xl border px-4 py-3 mt-4" style={{ borderColor: "hsl(var(--gold-deep))", background: "hsl(var(--gold) / .12)" }}>
          <span className="flex-1 text-sm font-medium">{t("నమోదు చేస్తున్న రోజు:", "Logging for")} {formatDateKey(day, lang)}</span>
          <Button variant="outline" size="sm" onClick={() => setPicked(null)}>{t("ఈరోజుకు", "Back to today")}</Button>
        </div>
      )}

      <div className="mt-6 space-y-3"><ReadButton activity={activity} /><Logger activity={activity} day={day} /></div>
      <Resources activity={activity} />

      <div className="grid grid-cols-3 gap-px cel-strip rounded-[14px] overflow-hidden mt-6">
        {figures.map(figure => (
          <div key={figure.label} className="cel-strip-cell p-4">
            <div className="cel-metric-k !tracking-[0.08em] text-[0.64rem] whitespace-nowrap">{figure.label}</div>
            <p className="font-telugu text-2xl mt-2 flex items-center gap-2 tabular-nums">{figure.lamp && <Diya size={20} lit={stats.streak > 0} />}{figure.value}</p>
          </div>
        ))}
      </div>

      {activity.kind === "count" && stats.percent !== null && (
        <Card className="mt-4">
          <CardContent className="p-4 space-y-2">
            <div className="cel-metric-k">{t("సంకల్పం", "Sankalpa")}</div>
            <div className="flex justify-between text-sm"><span>{formatCount(stats.total)} / {formatCount(activity.totalTarget || 0)}</span><span className="text-primary font-semibold">{stats.percent}%</span></div>
            <div className="h-1.5 rounded-full bg-muted overflow-hidden"><div className="h-full rounded-full bg-primary" style={{ width: `${stats.percent}%` }} /></div>
            {stats.finishOn && <p className="text-sm text-muted-foreground">{t("ఈ వేగంతో పూర్తయ్యే తేదీ", "At this pace you finish on")} {formatDateKey(stats.finishOn, lang)}</p>}
          </CardContent>
        </Card>
      )}

      <Card className="mt-4">
        <CardContent className="p-3">
          <div className="cel-metric-k px-1.5 pt-1.5 pb-2">{t("మరచిన రోజును నమోదు చేయడానికి నొక్కండి", "Tap a day to fill in what you missed")}</div>
          <div className="grid grid-cols-7">
            {WEEKDAYS.map((weekday, i) => <span key={i} className="h-8 grid place-items-center text-xs text-muted-foreground">{weekday.letter[lang]}</span>)}
            {calendar.map(key => {
              const future = key > today;
              const ratio = Math.min(1, (days[key] || 0) / targetOn(activity, key));
              const full = ratio >= 1;
              const rest = !isScheduledOn(activity, key) && ratio === 0;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={future}
                  onClick={() => setPicked(key === today ? null : key)}
                  aria-label={formatDateKey(key, lang)}
                  aria-pressed={key === day}
                  className="h-11 grid place-items-center"
                >
                  <span
                    className={`grid place-items-center h-9 w-9 rounded-md border text-sm tabular-nums ${full ? "bg-primary text-primary-foreground border-primary-border" : ratio > 0 ? "bg-secondary border-transparent" : key === day ? "border-primary" : "border-transparent text-muted-foreground"} ${future ? "opacity-30" : rest ? "opacity-45" : ""}`}
                  >
                    {Number(key.slice(8))}
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="p-0 divide-y">
          {activity.kind === "text" && (
            <div className="p-4 space-y-2">
              <span className="font-medium">{t("దేనిలో లెక్కించాలి", "Count in")}</span>
              <UnitPicker activity={activity} onChange={changeUnit} />
            </div>
          )}
          {activity.kind !== "check" && (
            <div className="flex items-center gap-3 p-4">
              <span className="flex-1 font-medium">{t("రోజువారీ లక్ష్యం", "Daily target")}</span>
              <Button variant="secondary" size="icon" className="h-11 w-11" onClick={() => updateActivity(activity.id, { dailyTarget: Math.max(step, activity.dailyTarget - step) })} aria-label={t("తగ్గించు", "Decrease daily target")}><Minus /></Button>
              <span className="min-w-[4rem] text-center font-medium tabular-nums" data-testid="text-daily-target">{activity.kind === "count" ? `${activity.dailyTarget / MALA} ${t("మాల", "mala")}` : `${activity.dailyTarget} ${unitLabel(activity.unit, activity.dailyTarget, lang)}`}</span>
              <Button variant="secondary" size="icon" className="h-11 w-11" onClick={() => updateActivity(activity.id, { dailyTarget: activity.dailyTarget + step })} aria-label={t("పెంచు", "Increase daily target")}><Plus /></Button>
            </div>
          )}
          {activity.kind !== "check" && (
            <div className="flex items-center gap-3 p-4">
              <span className="flex-1 font-medium">{activity.kind === "count" ? t("సంకల్పం (మొత్తం లక్ష్యం)", "Sankalpa (total goal)") : `${t("మొత్తం", "Total")} ${activity.unit[lang]}`}</span>
              <Input
                value={totalText ?? (activity.totalTarget ? String(activity.totalTarget) : "")}
                onChange={event => setTotalText(event.target.value)}
                onBlur={commitTotal}
                onKeyDown={event => { if (event.key === "Enter") commitTotal(); }}
                placeholder={t("ఐచ్ఛికం", "Optional")}
                inputMode="numeric"
                aria-label={t("మొత్తం లక్ష్యం", "Total goal")}
                className="h-11 w-28 text-right"
              />
            </div>
          )}
          <div className="p-4 space-y-2">
            <span className="font-medium">{t("రోజులు", "Days")}</span>
            <DayPicker value={activity.days} onChange={picked => updateActivity(activity.id, { days: picked })} />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-center mt-5">
        <Button variant="ghost" className="min-h-11 text-destructive" onClick={remove}><Trash2 /> {t("ఈ సాధనను తొలగించు", "Delete this practice")}</Button>
      </div>
    </Overlay>
  );
}
