import { useState } from "react";
import { ChevronRight, Flame, X } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";

const DISMISS_KEY = "sadhana-cta-dismissed";
const STATE_KEY = "sadhana-v1";

interface SadhanaCtaProps {
  onOpen: () => void;
}

/**
 * Tells whether this browser should be shown the invitation: not dismissed, and no practices set up yet.
 */
function shouldInvite(): boolean {
  try {
    if (localStorage.getItem(DISMISS_KEY)) return false;
    const saved = JSON.parse(localStorage.getItem(STATE_KEY) || "{}");
    return !(Array.isArray(saved.activities) && saved.activities.length > 0);
  } catch {
    return false;
  }
}

/**
 * A quiet strip on the home page inviting visitors who have not started a sadhana to open the Sadhana tab.
 */
export function SadhanaCta({ onOpen }: SadhanaCtaProps) {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(shouldInvite);

  if (!visible) return null;

  /**
   * Hides the strip on this browser for good.
   */
  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
  };

  return (
    <div
      className="group mb-6 flex items-center gap-3 rounded-2xl border bg-card/60 py-2.5 pl-3 pr-1.5 transition-colors hover:bg-card"
      style={{ borderColor: "hsl(var(--gold) / 0.3)" }}
      data-testid="sadhana-cta"
    >
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left" data-testid="button-sadhana-cta">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          style={{ background: "hsl(var(--saffron) / 0.14)", color: "hsl(var(--saffron))" }}
          aria-hidden="true"
        >
          <Flame className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium leading-snug">{t("రోజువారీ సాధన మొదలుపెట్టండి", "Start a daily sadhana")}</span>
          <span className="block text-xs leading-snug text-muted-foreground">
            {t("జపం, పారాయణం, స్తోత్రాలు · వరుస రోజులు, రిమైండర్లతో", "Japa, parayana and stotras, with streaks and reminders")}
          </span>
        </span>
        <span className="hidden shrink-0 items-center gap-0.5 text-sm font-medium text-primary sm:flex">
          {t("మొదలుపెట్టండి", "Begin")}
          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-primary sm:hidden" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={dismiss}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label={t("మూసివేయి", "Dismiss")}
        data-testid="button-sadhana-cta-dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
