import { useMemo } from "react";
import { CalendarDays, ChevronRight, PlayCircle, Sparkles } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";
import type { Festival } from "@shared/schema";
import { festivalContent } from "@/lib/festival-content";

const LEAD_DAYS = 10;

interface FestivalSpotlightProps {
  festivals: Festival[] | undefined;
  onOpen: (festival: Festival) => void;
}

/** Whole days from today (local) until an ISO date; negative once it has passed. */
function daysUntil(date: string): number {
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = date.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - today) / 86_400_000);
}

/**
 * Homepage banner for the next festival that has a rich page (gallery or
 * videos), shown from LEAD_DAYS before the day through the day itself.
 */
export function FestivalSpotlight({ festivals, onOpen }: FestivalSpotlightProps) {
  const { language, t } = useLanguage();

  const pick = useMemo(() => {
    if (!festivals) return null;
    return (
      festivals
        .map((f) => ({ f, days: daysUntil(f.date), content: festivalContent(f.id) }))
        .filter((x) => x.days >= 0 && x.days <= LEAD_DAYS && (x.content?.gallery?.length || x.content?.videos?.length))
        .sort((a, b) => a.days - b.days)[0] ?? null
    );
  }, [festivals]);

  if (!pick) return null;
  const { f, days, content } = pick;
  const image = content?.gallery?.[0]?.src ?? content?.image;
  const name = language === "telugu" ? f.nameTelugu : f.name;
  const altName = language === "telugu" ? f.name : f.nameTelugu;
  const blurb = language === "telugu" ? f.descriptionTelugu || f.description : f.description;
  const when =
    days === 0
      ? t("నేడే", "Today")
      : days === 1
        ? t("రేపు", "Tomorrow")
        : t(`${days} రోజుల్లో`, `In ${days} days`);
  const dateLabel = new Date(f.date + "T12:00:00").toLocaleDateString(language === "telugu" ? "te-IN" : "en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const videoCount = content?.videos?.length ?? 0;

  return (
    <button
      type="button"
      onClick={() => onOpen(f)}
      className="group relative mb-6 block w-full overflow-hidden rounded-[22px] border text-left hover-elevate"
      style={{
        borderColor: "hsl(var(--gold) / 0.45)",
        boxShadow: "0 24px 60px -28px hsl(var(--saffron) / 0.75)",
      }}
      data-testid={`festival-spotlight-${f.id}`}
    >
      {image && (
        <img
          src={image}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-[center_30%] transition-transform duration-700 group-hover:scale-105"
        />
      )}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(100deg, rgba(20,10,4,.92) 0%, rgba(40,18,6,.78) 45%, rgba(40,18,6,.25) 100%)",
        }}
      />
      <div
        className="absolute inset-y-0 left-0 w-1.5"
        style={{ background: "linear-gradient(180deg, hsl(var(--saffron)), hsl(var(--gold)))" }}
      />

      <div className="relative flex items-center gap-4 p-5 md:p-7">
        <div className="min-w-0 flex-1 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white"
              style={{ background: "linear-gradient(120deg, hsl(var(--saffron)), hsl(var(--gold)))" }}
            >
              <Sparkles className="h-3 w-3" />
              {when}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-white/75">
              <CalendarDays className="h-3.5 w-3.5" />
              {dateLabel}
            </span>
          </div>
          <p className="mt-2 font-telugu text-2xl md:text-4xl font-semibold leading-tight">{name}</p>
          <p className="font-telugu text-sm md:text-base text-white/70">{altName}</p>
          <p className="mt-2 max-w-xl text-sm text-white/85 line-clamp-2">{blurb}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/80">
            {videoCount > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <PlayCircle className="h-3.5 w-3.5" />
                {t(`${videoCount} వీడియోలు`, `${videoCount} video${videoCount > 1 ? "s" : ""}`)}
              </span>
            )}
            <span className="font-semibold text-white underline-offset-4 group-hover:underline">
              {t("పూర్తి వివరాలు చూడండి", "See how to observe")} →
            </span>
          </div>
        </div>
        <ChevronRight className="hidden h-7 w-7 flex-none text-white/80 transition-transform group-hover:translate-x-1 sm:block" />
      </div>
    </button>
  );
}
