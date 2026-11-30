import { useQuery } from "@tanstack/react-query";
import { Link, useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LanguageSelector } from "@/components/language-selector";
import { ThemeToggle } from "@/components/theme-toggle";
import { Chip, Diya, KIND_EMOJI, useLang } from "@/components/sadhana/parts";
import { progressLabel } from "@/components/sadhana/share";
import type { ActivitySummary } from "@/lib/sadhana/account";
import { formatDateKey } from "@/lib/sadhana/core";

interface SharedSadhana {
  displayName: string;
  asOf: string;
  regimen: { streak: number; weekDone: number; weekDue: number } | null;
  activities: ActivitySummary[];
}

/**
 * The public page behind a share link: one person's sadhana progress, with nothing else about them.
 */
export default function SharedSadhanaPage() {
  const { lang, t } = useLang();
  const [, params] = useRoute("/s/:shareId");
  const { data, isLoading, isError } = useQuery<SharedSadhana>({
    queryKey: ["/api/sadhana/public", params?.shareId],
    queryFn: async () => {
      const response = await fetch(`/api/sadhana/public/${params?.shareId}`);
      if (!response.ok) throw new Error("Not available");
      return response.json();
    },
    retry: false,
  });

  const streak = data ? (data.regimen ? data.regimen.streak : data.activities[0]?.streak ?? 0) : 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 min-w-0">
            <Chip size="h-11 w-11 text-xl rounded-full">🪔</Chip>
            <span className="hidden sm:inline text-xl font-telugu font-semibold leading-none">{t("తెలుగు పంచాంగం", "Telugu Panchangam")}</span>
          </Link>
          <div className="flex items-center gap-2 flex-none">
            <LanguageSelector />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 pt-6 pb-16 max-w-2xl space-y-6" data-testid="shared-sadhana">
        {isLoading && <p className="text-center text-muted-foreground pt-16">…</p>}

        {isError && (
          <section className="cel-hero rounded-[18px] p-7 text-center">
            <h1 className="font-telugu text-2xl font-semibold">{t("ఈ లింక్ ఇక అందుబాటులో లేదు", "This link is no longer available")}</h1>
            <p className="text-muted-foreground mt-2">{t("దీన్ని పంచుకున్నవారు ఆపివేసి ఉండవచ్చు.", "The person who shared it may have stopped sharing.")}</p>
          </section>
        )}

        {data && (
          <>
            <section className="cel-hero rounded-[18px] p-7 md:p-10">
              <div className="flex items-center gap-5">
                <div className="min-w-0 flex-1">
                  <div className="cel-eyebrow">{t("సాధన", "Sadhana")}</div>
                  <h1 className="cel-headline text-3xl md:text-4xl mt-2" data-testid="text-shared-name">
                    {lang === "te" ? `${data.displayName} సాధన` : `${data.displayName}'s sadhana`}
                  </h1>
                  <p className="text-muted-foreground mt-2">
                    {streak > 0
                      ? lang === "te" ? `${streak} రోజుల వరుస` : `${streak}-day streak`
                      : t("కొత్త వరుస కోసం సిద్ధం", "Ready for a new streak")}
                    {data.regimen && data.regimen.weekDue > 0 && ` · ${t("ఈ వారం", "this week")} ${data.regimen.weekDone}/${data.regimen.weekDue}`}
                  </p>
                </div>
                <span className="cel-halo grid place-items-center h-24 w-24 flex-none"><Diya size={56} lit={streak > 0} /></span>
              </div>
            </section>

            <div className="space-y-3">
              {data.activities.map(item => (
                <Card key={item.id} data-testid={`shared-practice-${item.id}`}>
                  <CardContent className="p-4 flex items-center gap-3">
                    <Chip>{KIND_EMOJI[item.kind]}</Chip>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-telugu text-lg font-semibold leading-tight">{item.name[lang]}</h2>
                      <p className="text-sm text-muted-foreground mt-0.5">{progressLabel(item, lang)}</p>
                      {item.percent !== null && (
                        <div className="h-1.5 rounded-full bg-muted mt-2 overflow-hidden">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${item.percent}%` }} />
                        </div>
                      )}
                    </div>
                    <span className="flex items-center gap-1.5 font-semibold tabular-nums"><Diya size={16} lit={item.streak > 0} /> {item.streak}</span>
                  </CardContent>
                </Card>
              ))}
            </div>

            <p className="text-center text-sm text-muted-foreground">{t("చివరిగా నవీకరించినది", "Last updated")} {formatDateKey(data.asOf, lang)}</p>
          </>
        )}

        <div className="cel-rule" />
        <div className="text-center space-y-3">
          <p className="text-muted-foreground">{t("మీ సొంత రోజువారీ సాధన ప్రారంభించండి.", "Begin a daily sadhana of your own.")}</p>
          <Link href="/sadhana"><Button className="min-h-12 px-6 text-base">{t("నా సాధన ప్రారంభించు", "Start my sadhana")}</Button></Link>
        </div>
      </main>
    </div>
  );
}
