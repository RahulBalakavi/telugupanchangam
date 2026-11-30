import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trackPageview } from "@/lib/track";
import { estimateMinutes } from "@/lib/sadhana/core";
import { regimenMinutes } from "@/lib/sadhana/regimen";
import { useSadhana } from "@/lib/sadhana/store";
import { Chip, KIND_EMOJI, useLang } from "./parts";
import { Quiz } from "./quiz";
import { RegimenEditor } from "./regimen-editor";
import { SignInButtons } from "./sign-in";

type View = "home" | "quiz" | "suggested" | "edit";

/**
 * Invites a first-time visitor to answer the questions, with sign-in below for those who already have an account.
 */
function Welcome({ onQuiz }: { onQuiz: () => void }) {
  const { t } = useLang();
  const points: [string, string][] = [
    ["సూచించిన క్రమాన్ని మీకు నచ్చినట్టు మార్చుకోవచ్చు", "Change the suggested regimen until it fits you"],
    ["రోజువారీ జపం, పారాయణ, స్తోత్రాలకు వరుసలు, సమయంతో కూడిన సాధన", "Streaks and timed sessions for your daily japa, parayana and stotras"],
    ["మీ ప్రగతిని కుటుంబం, మిత్రులతో పంచుకునే లింక్", "A link to share your progress with family and friends"],
  ];

  return (
    <section className="cel-hero rounded-[18px] p-6 md:p-10 max-w-2xl mx-auto" data-testid="sadhana-welcome">
      <div className="flex items-center gap-3">
        <Chip size="h-10 w-10 text-lg">🪔</Chip>
        <div className="cel-eyebrow">{t("సాధన", "Sadhana")}</div>
      </div>
      <h2 className="cel-headline text-3xl md:text-4xl mt-4">{t("రోజూ నిలిచే సాధన", "A daily sadhana that lasts")}</h2>
      <p className="text-muted-foreground mt-2">{t("7 చిన్న ప్రశ్నలకు జవాబివ్వండి; మీ దైవం, సమయం, లక్ష్యానికి తగిన క్రమం సూచిస్తాము.", "Answer 7 short questions and get a regimen suggested for your devata, your time and your goal.")}</p>
      <Button className="w-full sm:w-auto min-h-12 text-base mt-5" onClick={onQuiz} data-testid="button-guest-quiz">
        {t("నా సాధన క్రమం సూచించు", "Suggest my regimen")} <ArrowRight />
      </Button>
      <p className="text-sm text-muted-foreground mt-2">{t("2 నిమిషాలు · సైన్ ఇన్ అవసరం లేదు", "2 minutes · no sign-in needed")}</p>
      <ul className="mt-6 space-y-2.5">
        {points.map(point => (
          <li key={point[1]} className="flex gap-3 text-muted-foreground">
            <span className="text-primary flex-none">✦</span>
            <span>{t(...point)}</span>
          </li>
        ))}
      </ul>

      <div className="cel-rule my-6" />
      <p className="font-medium">{t("ఇప్పటికే ఖాతా ఉందా?", "Already have an account?")}</p>
      <p className="text-sm text-muted-foreground mt-1 mb-4">{t("సైన్ ఇన్ చేసి మీ సాధనను కొనసాగించండి.", "Sign in to pick up your sadhana where you left it.")}</p>
      <SignInButtons />
    </section>
  );
}

/**
 * Shows the regimen a visitor has built and asks them to sign in to start it.
 */
function Ready({ onEdit, onQuiz }: { onEdit: () => void; onQuiz: () => void }) {
  const { lang, t } = useLang();
  const { activities } = useSadhana();
  const minutes = regimenMinutes(activities).daily;

  return (
    <section className="cel-hero rounded-[18px] p-6 md:p-10 max-w-2xl mx-auto" data-testid="sadhana-ready">
      <div className="cel-eyebrow">{t("మీ సాధన క్రమం సిద్ధం", "Your regimen is ready")}</div>
      <h2 className="cel-headline text-3xl md:text-4xl mt-2" data-testid="text-ready-summary">
        {lang === "te" ? `${activities.length} సాధనలు · రోజుకు ~${minutes} ని.` : `${activities.length} practices · ~${minutes} min a day`}
      </h2>
      <p className="font-medium mt-5">{t("ప్రారంభించడానికి సైన్ ఇన్ చేయండి", "Sign in to start")}</p>
      <p className="text-sm text-muted-foreground mt-1 mb-4">
        {t(
          "ఈ క్రమం మీ ఖాతాలో భద్రమవుతుంది; వరుసలు, గుర్తు చేయడం, పంచుకోవడం అక్కడి నుంచే. ఖాతాలో ఇప్పటికే సాధన ఉంటే అదే కొనసాగుతుంది.",
          "This regimen is saved to your account, which keeps your streaks, reminder and sharing. If the account already has a sadhana, that one is kept instead.",
        )}
      </p>
      <SignInButtons />

      <div className="cel-rule my-5" />
      <ul className="divide-y rounded-[14px] border bg-background/40">
        {activities.map(activity => (
          <li key={activity.id} className="flex items-center gap-3 px-4 py-3">
            <span className="text-lg flex-none" aria-hidden>{KIND_EMOJI[activity.kind]}</span>
            <span className="min-w-0 flex-1 font-telugu text-base font-semibold leading-tight">{activity.name[lang]}</span>
            <span className="text-sm text-muted-foreground tabular-nums flex-none">~{estimateMinutes(activity)} {t("ని.", "min")}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-x-2 mt-2">
        <Button variant="ghost" className="min-h-11 text-primary px-2" onClick={onEdit} data-testid="button-guest-edit">{t("క్రమాన్ని మార్చు", "Edit regimen")}</Button>
        <Button variant="ghost" className="min-h-11 text-primary px-2" onClick={onQuiz} data-testid="button-guest-retake">{t("ప్రశ్నలకు మళ్ళీ జవాబివ్వు", "Answer the questions again")}</Button>
      </div>
    </section>
  );
}

/**
 * The Sadhana tab before sign-in: anyone can answer the questions and shape a regimen, and signs in only to start it.
 */
export function Guest() {
  const { t } = useLang();
  const { activities } = useSadhana();
  const [view, setView] = useState<View>("home");
  const built = activities.length > 0;

  useEffect(() => {
    trackPageview(view === "home" ? (built ? "/sadhana/guest-ready" : "/sadhana/welcome") : `/sadhana/guest-${view}`);
  }, [view, built]);

  const home = () => setView("home");

  return (
    <>
      {built ? <Ready onEdit={() => setView("edit")} onQuiz={() => setView("quiz")} /> : <Welcome onQuiz={() => setView("quiz")} />}
      {view === "quiz" && <Quiz onClose={home} onDone={() => setView("suggested")} />}
      {(view === "suggested" || view === "edit") && <RegimenEditor suggested={view === "suggested"} startAdding={false} onClose={home} saveLabel={t("ఈ క్రమంతో కొనసాగు", "Continue with this regimen")} />}
    </>
  );
}
