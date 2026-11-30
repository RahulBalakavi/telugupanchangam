import { useState } from "react";
import { Check, ChevronLeft, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEITIES, FESTIVALS, GOALS, GOTRAS, MAX_CHOICES, Profile, TIME_OPTIONS, many } from "@/lib/sadhana/regimen";
import { savedGotra, useSadhana } from "@/lib/sadhana/store";
import { Overlay } from "./logger";
import { useLang } from "./parts";

interface Option {
  value: string | number;
  label: string;
  detail?: string;
}

interface Step {
  key: keyof Profile;
  title: [string, string];
  hint?: [string, string];
  multi?: boolean;
}

const STEPS: Step[] = [
  { key: "kula", multi: true, title: ["మీ కులదైవం ఎవరు?", "Who is your kula devata?"], hint: ["మీ కుటుంబం తరతరాలుగా కొలిచే దైవం.", "The deity your family has worshipped for generations."] },
  { key: "ishta", multi: true, title: ["మీ ఇష్టదైవం ఎవరు?", "Who is your ishta devata?"], hint: ["మీ మనసుకు దగ్గరైన దైవం. మీ రోజువారీ జపం దీని ఆధారంగా ఉంటుంది.", "The deity you feel closest to. Your daily japa is built around this."] },
  { key: "gotra", title: ["మీ గోత్రం ఏమిటి?", "What is your gotra?"], hint: ["మీ సంకల్ప వాక్యంలో మాత్రమే వాడతాం. సూచించే సాధనలు దీనివల్ల మారవు.", "Used only in your sankalpa line. It does not change the practices suggested."] },
  { key: "temple", multi: true, title: ["చిన్నప్పుడు ఎక్కువగా ఏ దైవం ఆలయానికి వెళ్ళేవారు?", "Whose temple did you visit most as a child?"], hint: ["చిన్ననాటి అనుబంధం సాధనను నిలబెడుతుంది.", "Early bonds make a practice easier to keep."] },
  { key: "festival", multi: true, title: ["మీకు బాగా ఇష్టమైన పండుగ ఏది?", "Which festival do you love most?"] },
  { key: "minutes", title: ["రోజూ ఎంత సమయం కేటాయించగలరు?", "How much time can you give each day?"], hint: ["నిజాయితీగా చెప్పండి. రోజూ చేసే చిన్న సాధన, మానేసే పెద్ద సాధన కంటే మేలు.", "Be honest. A short practice kept daily beats a long one dropped."] },
  { key: "goal", multi: true, title: ["ప్రస్తుతం మీకు ఏది ఎక్కువ కావాలి?", "What do you want most right now?"] },
];

const TIME_DETAIL: Record<number, [string, string]> = {
  5: ["ఒక చిన్న సాధన", "One short practice"],
  15: ["జపం, మరొక సాధన", "Japa and one more practice"],
  30: ["జపం, స్తోత్రం, కొంత పారాయణ", "Japa, a stotra and some reading"],
  60: ["పూర్తి ఉదయ సాధన", "A full morning sadhana"],
};

/**
 * Asks the seven questions a regimen is suggested from, one per screen, each of which can be skipped.
 */
export function Quiz({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { lang, t } = useLang();
  const { profile, setProfile } = useSadhana();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Profile>(() => ({ ...profile, gotra: profile?.gotra || savedGotra() || undefined }));
  const step = STEPS[index];
  const last = index === STEPS.length - 1;

  /**
   * Lists the choices offered for a question.
   */
  const optionsFor = (key: keyof Profile): Option[] => {
    if (key === "festival") return FESTIVALS.map(f => ({ value: f.id, label: f.name[lang] }));
    if (key === "goal") return GOALS.map(g => ({ value: g.id, label: g.name[lang] }));
    if (key === "minutes") return TIME_OPTIONS.map(m => ({ value: m, label: `${m} ${t("నిమిషాలు", "min")}`, detail: t(...TIME_DETAIL[m]) }));
    if (key === "gotra") return GOTRAS.map(g => ({ value: g.en, label: g[lang] }));
    return DEITIES.map(d => ({ value: d.id, label: d.name[lang] }));
  };

  /**
   * Moves to the next question, or saves the answers and hands over to the suggested regimen after the last one.
   */
  const advance = (next: Profile) => {
    if (!last) return setIndex(index + 1);
    setProfile(next);
    onDone();
  };

  /**
   * Returns to the previous question with its answer intact, or leaves the questionnaire from the first.
   */
  const back = () => (index > 0 ? setIndex(index - 1) : onClose());

  /**
   * Records a tapped choice: toggles it where several can be chosen, else selects it and moves on.
   */
  const choose = (value: string | number) => {
    if (!step.multi) {
      const next = { ...answers, [step.key]: value };
      setAnswers(next);
      return advance(next);
    }
    const chosen = many(answers[step.key] as string | string[] | undefined);
    if (!chosen.includes(value as string) && chosen.length >= MAX_CHOICES) return;
    const picked = chosen.includes(value as string) ? chosen.filter(v => v !== value) : [...chosen, value as string];
    setAnswers({ ...answers, [step.key]: picked.length ? picked : undefined });
  };

  const current = answers[step.key];
  const chosen = many(current as string | number | (string | number)[] | undefined);
  const typedGotra = step.key === "gotra" && typeof current === "string" && !GOTRAS.some(g => g.en === current) ? current : "";
  const answered = chosen.length > 0 && (step.key !== "gotra" || String(current).trim() !== "");
  const full = !!step.multi && chosen.length >= MAX_CHOICES;

  return (
    <Overlay
      testId="sadhana-quiz"
      footer={
        <div className="flex flex-col items-center gap-2">
          <div className="flex w-full gap-2">
            <Button variant="outline" className="min-h-11 flex-1" onClick={back} data-testid="button-quiz-back">
              <ChevronLeft className="h-4 w-4" /> {t("వెనుకకు", "Back")}
            </Button>
            <Button variant={answered ? "default" : "ghost"} className={`min-h-11 flex-[2] ${answered ? "" : "text-primary"}`} onClick={() => advance(answers)} data-testid="button-quiz-next">
              {answered ? (last ? t("నా సాధన చూపించు", "See my regimen") : t("తదుపరి", "Next")) : t("తెలియదు, దాటవేయి", "Not sure, skip")}
            </Button>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="h-3 w-3" /> {t("మీ సమాధానాలు ఈ పరికరంలోనే ఉంటాయి.", "Your answers stay on this device.")}
          </p>
        </div>
      }
    >
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" className="h-10 w-10 rounded-full" onClick={back} aria-label={t("వెనుకకు", "Back")}>
          <ChevronLeft />
        </Button>
        <div className="flex-1 flex gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={index + 1}>
          {STEPS.map((s, i) => <span key={s.key} className={`flex-1 h-1.5 rounded-full ${i <= index ? "bg-primary" : "bg-muted"}`} />)}
        </div>
        <span className="text-sm text-muted-foreground tabular-nums">{index + 1}/{STEPS.length}</span>
      </div>

      <div className="cel-eyebrow mt-8">{t("సాధన", "Sadhana")}</div>
      <h2 className="font-telugu text-2xl md:text-3xl font-semibold mt-2" data-testid="text-quiz-question">{t(...step.title)}</h2>
      {step.hint && <p className="text-muted-foreground mt-2">{t(...step.hint)}</p>}
      {step.multi && (
        <p className="text-sm text-muted-foreground mt-2" data-testid="text-quiz-multi">
          {t(`${MAX_CHOICES} వరకు ఎంచుకోవచ్చు`, `Choose up to ${MAX_CHOICES}`)}{chosen.length > 0 && ` · ${chosen.length}/${MAX_CHOICES}`}
        </p>
      )}

      <div className={`grid gap-2.5 mt-6 ${step.key === "minutes" ? "grid-cols-1" : "grid-cols-2"}`}>
        {optionsFor(step.key).map(option => {
          const selected = chosen.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => choose(option.value)}
              role={step.multi ? "checkbox" : "radio"}
              aria-checked={selected}
              disabled={full && !selected}
              className={`hover-elevate relative text-left rounded-xl border px-4 py-3 min-h-[3.25rem] disabled:opacity-45 ${selected ? "bg-primary text-primary-foreground border-primary-border" : "bg-card border-card-border"}`}
              data-testid={`option-${option.value}`}
            >
              <span className={`block font-medium ${step.multi ? "pr-6" : ""}`}>{option.label}</span>
              {step.multi && selected && <Check className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4" aria-hidden />}
              {option.detail && <span className={`block text-sm ${selected ? "" : "text-muted-foreground"}`}>{option.detail}</span>}
            </button>
          );
        })}
      </div>

      {step.key === "gotra" && (
        <form className="mt-4" onSubmit={event => { event.preventDefault(); if (typedGotra.trim()) advance(answers); }}>
          <Input
            value={typedGotra}
            onChange={event => setAnswers({ ...answers, gotra: event.target.value })}
            placeholder={t("మీ గోత్రం టైప్ చేయండి", "Type your gotra")}
            aria-label={t("మీ గోత్రం టైప్ చేయండి", "Type your gotra")}
            className="h-11"
            data-testid="input-gotra"
          />
        </form>
      )}
    </Overlay>
  );
}
