import type { ReactNode } from "react";
import { BookOpen, ExternalLink, ListVideo } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { Activity } from "@/lib/sadhana/core";
import { isPlaylist, linksFor } from "@/lib/sadhana/links";
import { useLang } from "./parts";

/**
 * Shows one outside page as a row that opens in a new tab.
 */
function LinkRow({ href, icon, title, detail, testId }: { href: string; icon: ReactNode; title: string; detail: string; testId: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-4 py-3 min-h-14 hover-elevate" data-testid={testId}>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full [&_svg]:size-5" style={{ background: "hsl(var(--gold) / .16)", color: "hsl(var(--gold-deep))" }}>{icon}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-base font-medium">{title}</span>
        <span className="block text-sm text-muted-foreground">{detail}</span>
      </span>
      <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </a>
  );
}

/**
 * Links a practice to its Gita Press book and a YouTube recitation to follow; renders nothing when neither has been chosen.
 */
export function Resources({ activity }: { activity: Activity }) {
  const { t } = useLang();
  const links = linksFor(activity.catalogId);
  if (!links) return null;

  return (
    <Card className="mt-4" data-testid="sadhana-resources">
      <CardContent className="p-0 divide-y">
        <div className="cel-metric-k px-4 pt-4 pb-2">{t("పుస్తకం, పారాయణం", "Book and recitation")}</div>
        {links.book && (
          <LinkRow href={links.book} icon={<BookOpen />} title={t("గీతా ప్రెస్ పుస్తకం (తెలుగు)", "Gita Press book (Telugu)")} detail="gitapress.org" testId="link-gita-press" />
        )}
        {links.youtube && (
          <LinkRow href={links.youtube.url} icon={<ListVideo />} title={t("యూట్యూబ్‌లో వినండి", "Listen on YouTube")} detail={`${links.youtube.channel} · ${isPlaylist(links.youtube.url) ? t("ప్లేలిస్ట్", "playlist") : t("వీడియో", "video")}`} testId="link-youtube" />
        )}
      </CardContent>
    </Card>
  );
}
