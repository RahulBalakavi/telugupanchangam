import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronUp, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ActivityKind, CATALOG, CatalogItem, Lang, MALA, MAX_NAME, customPractice, estimateMinutes, unitFields, unitLabel } from "@/lib/sadhana/core";
import { DEFAULT_MINUTES, RegimenItem, buildRegimen, regimenMinutes } from "@/lib/sadhana/regimen";
import { useSadhana } from "@/lib/sadhana/store";
import { Overlay } from "./logger";
import { Chip, DayPicker, KIND_EMOJI, UnitPicker, daysLabel, useLang } from "./parts";

const KINDS: { kind: ActivityKind; label: [string, string] }[] = [
  { kind: "count", label: ["జపం", "Japa"] },
  { kind: "text", label: ["పారాయణ", "Parayana"] },
  { kind: "check", label: ["నిత్యం", "Daily"] },
];

/**
 * Words a practice's target, such as "2 malas" or "1 chapter"; a daily practice has none.
 */
function targetLabel(item: RegimenItem, lang: Lang): string {
  if (item.kind === "count") {
    const malas = item.dailyTarget / MALA;
    return lang === "te" ? `${malas} ${malas === 1 ? "మాల" : "మాలలు"}` : `${malas} ${malas === 1 ? "mala" : "malas"}`;
  }
  return item.kind === "text" ? `${item.dailyTarget} ${unitLabel(item.unit, item.dailyTarget, lang)}` : "";
}

/**
 * Shows a regimen as an editable list: the one suggested from the questionnaire, or the one in use.
 */
export function RegimenEditor({ suggested, startAdding, onClose, saveLabel }: { suggested: boolean; startAdding: boolean; onClose: () => void; saveLabel?: string }) {
  const { lang, t } = useLang();
  const { activities, entries, profile, applyRegimen } = useSadhana();
  const [suggestedCount] = useState(() => (suggested ? buildRegimen(profile || {}).length : 0));
  const [items, setItems] = useState<RegimenItem[]>(() => {
    const current: RegimenItem[] = activities.map(({ id, createdOn, ...rest }) => ({ ...rest, activityId: id }));
    if (!suggested) return current;
    const fresh = buildRegimen(profile || {}).map(item => ({ ...item, activityId: activities.find(a => a.catalogId === item.catalogId)?.id }));
    return [...fresh, ...current.filter(item => !fresh.some(f => f.activityId === item.activityId))];
  });
  const [open, setOpen] = useState<number | null>(null);
  const [adding, setAdding] = useState(startAdding);
  const [kind, setKind] = useState<ActivityKind>("count");
  const [ownName, setOwnName] = useState("");

  const budget = profile?.minutes || DEFAULT_MINUTES;
  const minutes = regimenMinutes(items);
  const available = CATALOG.filter(c => c.kind === kind && !items.some(item => item.catalogId === c.id));
  const removed = activities.filter(a => !items.some(item => item.activityId === a.id));
  const over = minutes.daily > budget * 1.15;
  const restarted = items.filter(item => {
    const before = activities.find(a => a.id === item.activityId);
    return !!before && before.unit.en !== item.unit.en && Object.keys(entries[before.id] || {}).length > 0;
  });

  /**
   * Changes one practice in the draft.
   */
  const patch = (index: number, partial: Partial<RegimenItem>) => setItems(items.map((item, i) => (i === index ? { ...item, ...partial } : item)));

  /**
   * Swaps a practice with its neighbour to reorder the session.
   */
  const move = (index: number, by: number) => {
    const target = index + by;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    setItems(next);
    setOpen(target);
  };

  /**
   * Appends a catalog practice with its default target.
   */
  const add = (catalogItem: CatalogItem) => {
    const { id, ...rest } = catalogItem;
    setItems([...items, { ...rest, catalogId: id, activityId: activities.find(a => a.catalogId === id)?.id }]);
  };

  /**
   * Appends a practice the user named themselves, of the kind whose tab is open.
   */
  const addOwn = () => {
    if (!ownName.trim()) return;
    setItems([...items, customPractice(kind, ownName)]);
    setOwnName("");
  };

  /**
   * Saves the draft, first confirming when that deletes the history of removed practices or restarts a text whose unit changed.
   */
  const save = () => {
    const warning = t("తీసివేసిన సాధనల చరిత్ర పోతుంది. అయినా భద్రపరచాలా?", "Practices you removed will lose their history. Save anyway?");
    const restart = t("యూనిట్ మార్చిన పారాయణల ప్రగతి మళ్ళీ మొదలవుతుంది. అయినా భద్రపరచాలా?", "Readings whose unit you changed will restart their progress. Save anyway?");
    if (removed.length > 0 && !window.confirm(warning)) return;
    if (restarted.length > 0 && !window.confirm(restart)) return;
    applyRegimen(items);
    onClose();
  };

  return (
    <Overlay
      testId="sadhana-regimen"
      footer={
        <Button className="w-full min-h-12 text-base" onClick={save} disabled={items.length === 0} data-testid="button-save-regimen">
          {saveLabel || (suggested ? t("ఈ క్రమంతో ప్రారంభించు", "Start this regimen") : t("మార్పులు భద్రపరచు", "Save changes"))}
        </Button>
      }
    >
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" className="h-10 w-10 rounded-full" onClick={onClose} aria-label={t("వెనుకకు", "Back")}>
          <ChevronLeft />
        </Button>
        <div>
          <div className="cel-eyebrow">{t("సాధన", "Sadhana")}</div>
          <h2 className="font-telugu text-2xl font-semibold leading-tight">{suggested ? t("మీ కోసం సూచన", "Suggested for you") : t("మీ సాధన క్రమం", "Your regimen")}</h2>
        </div>
      </div>

      <section className="cel-hero rounded-[18px] p-5 mt-5 space-y-3">
        <div className="flex items-baseline gap-2">
          <span className="cel-headline text-4xl tabular-nums" data-testid="text-regimen-minutes">~{minutes.daily}</span>
          <span className="flex-1 font-medium">{t("ని. రోజుకు", "min a day")}</span>
          <span className="text-sm text-muted-foreground">{items.length} {t("సాధనలు", "practices")}</span>
        </div>
        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
          <div className={`h-full rounded-full ${over ? "bg-destructive" : "bg-primary"}`} style={{ width: `${Math.min(100, Math.round((minutes.daily / budget) * 100))}%` }} />
        </div>
        <p className="text-sm text-muted-foreground">
          {lang === "te" ? `మీకున్న ${budget} నిమిషాల్లో` : `of the ${budget} min you have`}
          {minutes.extra > 0 && (lang === "te" ? ` · కొన్ని రోజుల్లో మరో ${minutes.extra} ని. వరకు` : ` · up to ${minutes.extra} min more on some days`)}
        </p>
        {suggested && activities.length > 0 && items.length > suggestedCount && (
          <p className="text-sm text-muted-foreground">
            {t("మీరు ఇప్పటికే చేస్తున్న సాధనలు కూడా ఉన్నాయి. వద్దనుకున్నవి తీసివేయండి.", "Includes practices you already do. Remove any you want to drop.")}
          </p>
        )}
      </section>

      <div className="space-y-3 mt-4">
        {items.map((item, index) => {
          const expanded = open === index;
          const step = item.kind === "count" ? MALA : 1;
          const summary = [targetLabel(item, lang), daysLabel(item.days, lang), `~${estimateMinutes(item)} ${t("ని.", "min")}`].filter(Boolean).join(" · ");
          return (
            <Card key={item.catalogId || item.activityId || index} className={expanded ? "border-primary" : ""} data-testid={`regimen-item-${item.catalogId || index}`}>
              <CardContent className="p-0">
                <button type="button" onClick={() => setOpen(expanded ? null : index)} aria-expanded={expanded} className="w-full flex items-center gap-3 p-4 text-left">
                  <Chip>{KIND_EMOJI[item.kind]}</Chip>
                  <span className="min-w-0 flex-1 block">
                    <span className="font-telugu text-lg font-semibold leading-tight block">{item.name[lang]}</span>
                    <span className="text-sm block mt-0.5">{summary}</span>
                    {item.why && <span className="text-sm text-muted-foreground block mt-0.5">{item.why[lang]}</span>}
                  </span>
                  {expanded ? <ChevronUp className="h-5 w-5 text-muted-foreground flex-none" /> : <Pencil className="h-4 w-4 text-muted-foreground flex-none" />}
                </button>
                {expanded && (
                  <div className="border-t p-4 space-y-4">
                    {item.kind === "text" && (
                      <div className="space-y-2">
                        <span className="cel-metric-k">{t("దేనిలో లెక్కించాలి", "Count in")}</span>
                        <UnitPicker activity={item} onChange={option => patch(index, unitFields(option))} />
                      </div>
                    )}
                    {item.kind !== "check" && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="cel-metric-k">{t("రోజువారీ లక్ష్యం", "Daily target")}</span>
                        <div className="flex items-center gap-2">
                          <Button variant="secondary" size="icon" className="h-11 w-11" onClick={() => patch(index, { dailyTarget: Math.max(step, item.dailyTarget - step) })} aria-label={t("తగ్గించు", "Decrease daily target")}>
                            <Minus />
                          </Button>
                          <span className="min-w-[5.5rem] text-center font-medium tabular-nums">{targetLabel(item, lang)}</span>
                          <Button variant="secondary" size="icon" className="h-11 w-11" onClick={() => patch(index, { dailyTarget: item.dailyTarget + step })} aria-label={t("పెంచు", "Increase daily target")}>
                            <Plus />
                          </Button>
                        </div>
                      </div>
                    )}
                    <div className="space-y-2">
                      <span className="cel-metric-k">{t("రోజులు", "Days")}</span>
                      <DayPicker value={item.days} onChange={days => patch(index, { days })} />
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="secondary" size="icon" className="h-11 w-11" onClick={() => move(index, -1)} disabled={index === 0} aria-label={t("పైకి", "Move up")}><ArrowUp /></Button>
                      <Button variant="secondary" size="icon" className="h-11 w-11" onClick={() => move(index, 1)} disabled={index === items.length - 1} aria-label={t("కిందికి", "Move down")}><ArrowDown /></Button>
                      <span className="flex-1" />
                      <Button variant="ghost" className="min-h-11 text-destructive" onClick={() => { setItems(items.filter((_, i) => i !== index)); setOpen(null); }}>
                        <Trash2 /> {t("తీసివేయి", "Remove")}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {items.length === 0 && <p className="text-center text-muted-foreground mt-6">{t("ప్రారంభించడానికి కనీసం ఒక సాధన జోడించండి.", "Add at least one practice to begin.")}</p>}

      <div className="flex justify-center mt-3">
        <Button variant="ghost" className="min-h-11 text-primary" onClick={() => setAdding(!adding)} aria-expanded={adding} data-testid="button-add-practice">
          {adding ? <ChevronUp /> : <Plus />} {t("సాధన జోడించు", "Add a practice")}
        </Button>
      </div>

      {adding && (
        <div className="space-y-3 mt-2">
          <div className="grid grid-cols-3 gap-1 rounded-md bg-muted p-1" role="tablist">
            {KINDS.map(option => (
              <button
                key={option.kind}
                type="button"
                role="tab"
                aria-selected={option.kind === kind}
                onClick={() => setKind(option.kind)}
                className={`h-10 rounded-sm text-sm font-medium ${option.kind === kind ? "bg-background shadow-sm" : "text-muted-foreground"}`}
              >
                {t(...option.label)}
              </button>
            ))}
          </div>
          <form className="flex gap-2" onSubmit={event => { event.preventDefault(); addOwn(); }} data-testid="form-own-practice">
            <Input
              value={ownName}
              onChange={event => setOwnName(event.target.value)}
              maxLength={MAX_NAME}
              placeholder={t("మీ సొంత సాధన పేరు", "Name your own practice")}
              aria-label={t("మీ సొంత సాధన పేరు", "Name your own practice")}
              className="h-11 flex-1"
              data-testid="input-own-practice"
            />
            <Button type="submit" className="min-h-11" disabled={!ownName.trim()} data-testid="button-add-own">
              <Plus /> {t("జోడించు", "Add")}
            </Button>
          </form>
          {available.map(catalogItem => (
            <button key={catalogItem.id} type="button" onClick={() => add(catalogItem)} className="w-full text-left" data-testid={`catalog-${catalogItem.id}`}>
              <Card className="hover-elevate">
                <CardContent className="p-4 flex items-center gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="font-telugu text-lg font-semibold block">{catalogItem.name[lang]}</span>
                    <span className="text-sm text-muted-foreground">~{estimateMinutes(catalogItem)} {t("ని.", "min")}</span>
                  </span>
                  <Plus className="h-5 w-5 text-primary flex-none" />
                </CardContent>
              </Card>
            </button>
          ))}
        </div>
      )}
    </Overlay>
  );
}
