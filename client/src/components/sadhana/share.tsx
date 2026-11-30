import { useState } from "react";
import { ChevronLeft, Link2, Loader2, Lock, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { buildSummary, useAccount, type ActivitySummary } from "@/lib/sadhana/account";
import { Lang, buildShareText, formatCount, getStats, unitLabel } from "@/lib/sadhana/core";
import { useSadhana } from "@/lib/sadhana/store";
import { Overlay } from "./logger";
import { Diya, useLang } from "./parts";

/**
 * Words a practice's shared progress, such as "7 / 18 chapters · 38%".
 */
export function progressLabel(item: ActivitySummary, lang: Lang): string {
  if (item.kind === "check") return lang === "te" ? `${item.activeDays} రోజులు పూర్తి` : `${item.activeDays} ${item.activeDays === 1 ? "day" : "days"} done`;
  const goal = item.totalTarget ? ` / ${formatCount(item.totalTarget)}` : "";
  const percent = item.percent !== null ? ` · ${item.percent}%` : "";
  return `${formatCount(item.total)}${goal} ${unitLabel(item.unit, item.totalTarget || item.total, lang)}${percent}`;
}

/**
 * Shows exactly what a share reveals, and lets the user send it as text or as a live link, and manage their account.
 */
export function Share({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { lang, t } = useLang();
  const { toast } = useToast();
  const { activities, entries, today } = useSadhana();
  const { account, share, revoke, rename, signOut, deleteAccount } = useAccount();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [nameText, setNameText] = useState<string | null>(null);

  const activity = id ? activities.find(a => a.id === id) : undefined;
  const scope = activity ? activity.id : null;
  const summary = buildSummary(activities, entries, today);
  const shown = activity ? summary.activities.filter(a => a.id === activity.id) : summary.activities;
  const link = account?.shares.find(s => s.activityId === scope);

  /**
   * Runs an account action with a spinner, surfacing a failure instead of throwing.
   */
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setFailed(false);
    try {
      await work();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  /**
   * Hands text to the system share sheet, copying it instead where there is none.
   */
  const send = async (text: string) => {
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        toast({ title: t("కాపీ అయింది", "Copied") });
      }
    } catch {}
  };

  /**
   * Saves a changed display name.
   */
  const saveName = () => {
    const next = nameText?.trim();
    setNameText(null);
    if (next && next !== account?.displayName) run(() => rename(next));
  };

  return (
    <Overlay testId="sadhana-share">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" className="h-10 w-10 rounded-full" onClick={onClose} aria-label={t("వెనుకకు", "Back")}><ChevronLeft /></Button>
        <div>
          <div className="cel-eyebrow">{t("సాధన", "Sadhana")}</div>
          <h2 className="font-telugu text-2xl font-semibold leading-tight">{t("ప్రగతిని పంచుకోండి", "Share progress")}</h2>
        </div>
      </div>

      <Card className="mt-5">
        <CardContent className="p-4">
          <div className="cel-metric-k">{t("ఇతరులకు కనిపించేది", "What others will see")}</div>
          <div className="divide-y mt-2">
            {!activity && (
              <div className="flex items-center gap-2 py-3">
                <span className="flex-1 font-telugu text-lg font-semibold">{t("మొత్తం సాధన క్రమం", "Whole regimen")}</span>
                <Diya size={16} lit={summary.regimen.streak > 0} />
                <span className="font-semibold tabular-nums">{summary.regimen.streak}</span>
              </div>
            )}
            {shown.map(item => (
              <div key={item.id} className="flex items-center gap-2 py-3">
                <span className="flex-1 min-w-0">
                  <span className="font-telugu text-lg font-semibold block truncate">{item.name[lang]}</span>
                  <span className="text-sm text-muted-foreground">{progressLabel(item, lang)}</span>
                </span>
                <Diya size={16} lit={item.streak > 0} />
                <span className="font-semibold tabular-nums">{item.streak}</span>
              </div>
            ))}
          </div>
          <p className="flex items-start gap-1.5 text-xs text-muted-foreground mt-2">
            <Lock className="h-3 w-3 mt-0.5 flex-none" />
            {t("ఇది, మీ పేరు మాత్రమే పంచుకోబడతాయి. ప్రశ్నలకు మీ సమాధానాలు ఎప్పుడూ కాదు.", "Only this and your name are shared. Never your answers to the questions.")}
          </p>
        </CardContent>
      </Card>

      {activity && (
        <Button variant="secondary" className="w-full min-h-12 text-base mt-3" onClick={() => send(buildShareText(activity, getStats(activity, entries[activity.id] || {}, today), lang))} data-testid="button-share-text">
          <MessageSquare /> {t("టెక్స్ట్‌గా పంచుకోండి", "Share as text")}
        </Button>
      )}

      <Card className="mt-3">
        <CardContent className="p-4 space-y-3">
          <div className="cel-metric-k">{t("లైవ్ లింక్", "Live link")}</div>
          <p className="text-sm text-muted-foreground">
            {t("లింక్ ఉన్నవారు మీ తాజా ప్రగతిని చూస్తారు. మీరు సాధన నమోదు చేసిన ప్రతిసారీ ఇది నవీకరించబడుతుంది.", "Anyone with the link sees your latest progress. It updates each time you log your practice.")}
          </p>
          {link && <p className="rounded-md bg-muted px-3 py-2.5 text-sm text-primary break-all select-all" data-testid="text-share-url">{link.url}</p>}
          <Button className="w-full min-h-12 text-base" disabled={busy} onClick={() => run(async () => send((link || (await share(scope))).url))} data-testid="button-share-link">
            {busy ? <Loader2 className="animate-spin" /> : <Link2 />} {link ? t("లింక్ పంచుకోండి", "Share link") : t("లింక్ సృష్టించి పంచుకోండి", "Create link and share")}
          </Button>
          {link && (
            <Button
              variant="ghost"
              className="w-full min-h-11 text-destructive"
              disabled={busy}
              onClick={() => { if (window.confirm(t("పంచుకోవడం ఆపాలా? లింక్ ఎవరికీ పనిచేయదు.", "Stop sharing? The link will stop working for everyone."))) run(() => revoke(link.id)); }}
              data-testid="button-stop-sharing"
            >
              {t("పంచుకోవడం ఆపు", "Stop sharing")}
            </Button>
          )}
          {failed && <p className="text-sm text-destructive" role="alert">{t("అది జరగలేదు. కనెక్షన్ చూసి మళ్ళీ ప్రయత్నించండి.", "That did not work. Check your connection and try again.")}</p>}
          <label className="flex items-center gap-3 border-t pt-3">
            <span className="font-medium text-sm">{t("కనిపించే పేరు", "Shown as")}</span>
            <Input
              value={nameText ?? account?.displayName ?? ""}
              onChange={event => setNameText(event.target.value)}
              onBlur={saveName}
              onKeyDown={event => { if (event.key === "Enter") saveName(); }}
              maxLength={60}
              className="h-11 flex-1"
              data-testid="input-display-name"
            />
          </label>
        </CardContent>
      </Card>

      <div className="flex justify-center gap-2 mt-4">
        <Button variant="ghost" className="min-h-11 text-primary" onClick={() => run(async () => { await signOut(); onClose(); })} data-testid="button-sign-out">{t("సైన్ అవుట్", "Sign out")}</Button>
        <Button
          variant="ghost"
          className="min-h-11 text-destructive"
          onClick={() => {
            const question = t("ఖాతా తొలగించాలా? మీ ఖాతాలోని సాధన, అన్ని లింక్‌లు తొలగిపోతాయి. ఈ పరికరంలోని సాధన అలాగే ఉంటుంది.", "Delete your account? Its copy of your sadhana and every share link are erased. Sadhana on this device is kept.");
            if (window.confirm(question)) run(async () => { await deleteAccount(); onClose(); });
          }}
          data-testid="button-delete-account"
        >
          {t("ఖాతా తొలగించు", "Delete account")}
        </Button>
      </div>
    </Overlay>
  );
}
