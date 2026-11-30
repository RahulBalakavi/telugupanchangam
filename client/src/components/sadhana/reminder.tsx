import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { subscribeToPush } from "@/components/notification-settings";
import { REMINDER_FLAG, api } from "@/lib/sadhana/account";
import { useLang } from "./parts";

interface Reminder {
  time: string;
  timezone: string;
  lang: string;
}

const DEFAULT_TIME = "06:00";

/**
 * Lets the signed-in user switch on one push notification a day, at a time they choose, on this device.
 */
export function ReminderCard() {
  const { lang, t } = useLang();
  const [supported, setSupported] = useState(false);
  const [reminder, setReminder] = useState<Reminder | null>(null);
  const [time, setTime] = useState(DEFAULT_TIME);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<"denied" | "failed" | null>(null);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
    let live = true;
    Promise.all([fetch("/api/push/vapid-public-key").then(r => r.json()), api<{ reminder: Reminder | null }>("GET", "/reminder")])
      .then(([key, saved]) => {
        if (!live || !key.publicKey) return;
        setSupported(true);
        setReminder(saved.reminder);
        if (saved.reminder) setTime(saved.reminder.time);
        localStorage.setItem(REMINDER_FLAG, saved.reminder ? "1" : "0");
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  /**
   * Saves the reminder for this device at the given time, in the device's own timezone.
   */
  const save = async (at: string) => {
    const next = { time: at, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, lang };
    await api("PUT", "/reminder", next);
    localStorage.setItem(REMINDER_FLAG, "1");
    setReminder(next);
  };

  /**
   * Turns the reminder on, asking for notification permission first, or turns it off.
   */
  const toggle = async (on: boolean) => {
    setBusy(true);
    setProblem(null);
    try {
      if (!on) {
        await api("DELETE", "/reminder");
        localStorage.setItem(REMINDER_FLAG, "0");
        setReminder(null);
        return;
      }
      const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
      if (permission !== "granted") return setProblem("denied");
      if (!(await subscribeToPush())) return setProblem("failed");
      await save(time);
    } catch {
      setProblem("failed");
    } finally {
      setBusy(false);
    }
  };

  /**
   * Changes the reminder time, saving at once when the reminder is on.
   */
  const changeTime = (at: string) => {
    if (!/^\d{2}:\d{2}$/.test(at)) return;
    setTime(at);
    if (reminder) save(at).catch(() => setProblem("failed"));
  };

  if (!supported) return null;

  return (
    <Card data-testid="card-sadhana-reminder">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <Bell className={`h-5 w-5 shrink-0 ${reminder ? "text-primary" : "text-muted-foreground"}`} aria-hidden />
          <div className="min-w-0 flex-1">
            <label htmlFor="sadhana-reminder" className="block font-medium">{t("రోజువారీ గుర్తు", "Daily reminder")}</label>
            <p className="text-sm text-muted-foreground">
              {reminder
                ? t("ప్రతి రోజూ ఈ సమయానికి ఈ పరికరానికి నోటిఫికేషన్ వస్తుంది.", "One notification a day on this device, at this time.")
                : t("సాధన సమయానికి నోటిఫికేషన్ పొందండి.", "Get a notification when it is time for your sadhana.")}
            </p>
          </div>
          <Switch id="sadhana-reminder" checked={!!reminder} disabled={busy} onCheckedChange={toggle} data-testid="switch-sadhana-reminder" />
        </div>
        <div className="flex items-center justify-between gap-3 mt-3 pl-8">
          <span className="text-sm text-muted-foreground">{t("గుర్తు చేసే సమయం", "Remind me at")}</span>
          <input
            type="time"
            value={time}
            onChange={event => changeTime(event.target.value)}
            aria-label={t("గుర్తు చేసే సమయం", "Reminder time")}
            className="h-10 rounded-md border bg-background px-2 text-sm tabular-nums"
            data-testid="input-reminder-time"
          />
        </div>
        {problem && (
          <p className="text-sm text-destructive mt-3" role="alert">
            {problem === "denied"
              ? t("ఈ సైట్‌కు నోటిఫికేషన్లు నిరోధించబడ్డాయి. బ్రౌజర్ సెట్టింగ్‌లలో అనుమతించి మళ్ళీ ప్రయత్నించండి.", "Notifications are blocked for this site. Allow them in your browser settings, then try again.")
              : t("గుర్తును సెట్ చేయలేకపోయాం. మళ్ళీ ప్రయత్నించండి.", "Could not set the reminder. Please try again.")}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
