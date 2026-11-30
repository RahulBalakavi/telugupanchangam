import { useEffect, useState } from "react";
import type { PanchangData } from "@shared/schema";
import { trackPageview } from "@/lib/track";
import { WEEKDAYS, weekdayOf } from "@/lib/sadhana/core";
import { AccountProvider, useAccount } from "@/lib/sadhana/account";
import { gotraLine } from "@/lib/sadhana/regimen";
import { SadhanaProvider, useSadhana } from "@/lib/sadhana/store";
import { Dashboard } from "./dashboard";
import { Detail } from "./detail";
import { Guest } from "./guest";
import { useLang } from "./parts";
import { Quiz } from "./quiz";
import { RegimenEditor } from "./regimen-editor";
import { Session } from "./session";
import { Share } from "./share";

type View =
  | { name: "home" }
  | { name: "quiz" }
  | { name: "regimen"; suggested: boolean; adding: boolean }
  | { name: "session" }
  | { name: "detail"; id: string }
  | { name: "share"; id: string | null };

/**
 * Switches between the Sadhana dashboard and the full-screen flows opened from it.
 */
function SadhanaViews({ panchang }: { panchang?: PanchangData }) {
  const { lang } = useLang();
  const { today, profile } = useSadhana();
  const { account, ready } = useAccount();
  const [view, setView] = useState<View>({ name: "home" });

  useEffect(() => {
    if (account) trackPageview(view.name === "home" ? "/sadhana" : `/sadhana/${view.name}`);
  }, [view.name, account]);

  const weekday = WEEKDAYS[weekdayOf(today)][lang];
  const tithi = panchang ? (lang === "te" ? `${panchang.pakshaTelugu} ${panchang.tithiTelugu}` : `${panchang.paksha} ${panchang.tithi}`) : "";
  const dayLine = tithi ? `${weekday} · ${tithi}` : weekday;
  const gotra = gotraLine(profile, lang);
  const home = () => setView({ name: "home" });

  if (!ready) return null;
  if (!account) return <Guest />;

  return (
    <>
      <Dashboard
        dayLine={dayLine}
        tithi={panchang?.tithi}
        onQuiz={() => setView({ name: "quiz" })}
        onEdit={adding => setView({ name: "regimen", suggested: false, adding })}
        onSession={() => setView({ name: "session" })}
        onOpen={id => setView({ name: "detail", id })}
        onShare={() => setView({ name: "share", id: null })}
      />
      {view.name === "quiz" && <Quiz onClose={home} onDone={() => setView({ name: "regimen", suggested: true, adding: false })} />}
      {view.name === "regimen" && <RegimenEditor suggested={view.suggested} startAdding={view.adding} onClose={home} />}
      {view.name === "session" && (
        <Session sankalpa={gotra ? `${dayLine} · ${gotra}` : dayLine} onClose={home} onFinished={() => trackPageview("/sadhana/session-done")} />
      )}
      {view.name === "detail" && <Detail id={view.id} onClose={home} onShare={id => setView({ name: "share", id })} />}
      {view.name === "share" && <Share id={view.id} onClose={home} />}
    </>
  );
}

/**
 * The Sadhana tab: track daily spiritual practices, with a regimen suggested from a short questionnaire.
 */
export default function Sadhana({ panchang }: { panchang?: PanchangData }) {
  return (
    <SadhanaProvider>
      <AccountProvider>
        <SadhanaViews panchang={panchang} />
      </AccountProvider>
    </SadhanaProvider>
  );
}
