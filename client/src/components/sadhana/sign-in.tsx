import { useEffect, useRef, useState } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/lib/sadhana/account";
import { Chip, useLang } from "./parts";

const GOOGLE_SCRIPT = "https://accounts.google.com/gsi/client";
const APPLE_SCRIPT = "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";

interface GoogleIdentity {
  accounts: {
    id: {
      initialize: (options: { client_id: string; nonce: string; callback: (response: { credential: string }) => void }) => void;
      renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
    };
  };
}

interface AppleIdentity {
  auth: {
    init: (options: { clientId: string; scope: string; redirectURI: string; nonce: string; usePopup: boolean }) => void;
    signIn: () => Promise<{ authorization: { id_token: string }; user?: { name?: { firstName?: string; lastName?: string } } }>;
  };
}

/**
 * Loads a provider's sign-in script once.
 */
function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Could not load ${src}`));
    document.head.appendChild(script);
  });
}

/**
 * Welcomes a first-time visitor to Sadhana and asks them to sign in before anything is tracked.
 */
export function SignIn() {
  const { lang, t } = useLang();
  const { config, signIn, refreshNonce } = useAccount();
  const googleButton = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  /**
   * Completes a sign-in, showing a retry message and a fresh nonce when it fails.
   */
  const complete = async (provider: "google" | "apple", idToken: string, displayName?: string) => {
    setBusy(true);
    setError(false);
    try {
      await signIn(provider, idToken, displayName);
    } catch {
      setError(true);
      await refreshNonce().catch(() => {});
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!config?.googleClientId || !googleButton.current) return;
    let cancelled = false;
    loadScript(GOOGLE_SCRIPT)
      .then(() => {
        const google = (window as unknown as { google?: GoogleIdentity }).google;
        if (cancelled || !google || !googleButton.current) return;
        google.accounts.id.initialize({ client_id: config.googleClientId, nonce: config.nonce, callback: response => complete("google", response.credential) });
        google.accounts.id.renderButton(googleButton.current, { theme: "outline", size: "large", shape: "pill", text: "continue_with", width: 300, locale: lang === "te" ? "te" : "en" });
      })
      .catch(() => setError(true));
    return () => {
      cancelled = true;
    };
  }, [config?.googleClientId, config?.nonce, lang]);

  useEffect(() => {
    const timer = setInterval(() => refreshNonce().catch(() => {}), 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, [refreshNonce]);

  /**
   * Opens Sign in with Apple in a popup and completes the sign-in with its ID token.
   */
  const withApple = async () => {
    if (!config) return;
    try {
      await loadScript(APPLE_SCRIPT);
      const apple = (window as unknown as { AppleID: AppleIdentity }).AppleID;
      apple.auth.init({ clientId: config.appleServicesId, scope: "name", redirectURI: `${window.location.origin}/sadhana`, nonce: config.nonce, usePopup: true });
      const result = await apple.auth.signIn();
      const name = [result.user?.name?.firstName, result.user?.name?.lastName].filter(Boolean).join(" ");
      await complete("apple", result.authorization.id_token, name || undefined);
    } catch {
      setError(true);
    }
  };

  const points: [string, string][] = [
    ["7 చిన్న ప్రశ్నలతో మీ దైవం, సమయం, లక్ష్యానికి తగిన సాధన క్రమం", "A regimen suggested for your devata, your time and your goal, from 7 short questions"],
    ["రోజువారీ జపం, పారాయణ, స్తోత్రాలకు వరుసలు, సమయంతో కూడిన సాధన", "Streaks and timed sessions for your daily japa, parayana and stotras"],
    ["మీ ప్రగతిని కుటుంబం, మిత్రులతో పంచుకునే లింక్", "A link to share your progress with family and friends"],
  ];

  return (
    <section className="cel-hero rounded-[18px] p-7 md:p-10 max-w-2xl mx-auto" data-testid="sadhana-sign-in">
      <Chip size="h-14 w-14 text-2xl">🪔</Chip>
      <div className="cel-eyebrow mt-5">{t("సాధన", "Sadhana")}</div>
      <h2 className="cel-headline text-3xl md:text-4xl mt-2">{t("రోజూ నిలిచే సాధన", "A daily sadhana that lasts")}</h2>
      <ul className="mt-4 space-y-2.5">
        {points.map(point => (
          <li key={point[1]} className="flex gap-3 text-muted-foreground">
            <span className="text-primary flex-none">✦</span>
            <span>{t(...point)}</span>
          </li>
        ))}
      </ul>

      <div className="cel-rule my-6" />
      <p className="font-medium">{t("ప్రారంభించడానికి సైన్ ఇన్ చేయండి", "Sign in to begin")}</p>
      <p className="text-sm text-muted-foreground mt-1">
        {t("మీ సాధన మీ ఖాతాలో భద్రంగా ఉంటుంది, ఏ పరికరంలోనైనా కొనసాగించవచ్చు.", "Your sadhana is kept safe in your account and follows you to any device.")}
      </p>
      <div className={`flex flex-col items-start gap-3 mt-4 ${busy ? "opacity-50 pointer-events-none" : ""}`}>
        {config?.googleClientId && <div ref={googleButton} className="min-h-[44px]" data-testid="button-google-sign-in" />}
        {config?.appleServicesId && (
          <Button onClick={withApple} className="min-h-11 w-[300px] max-w-full rounded-full bg-black text-white border-black hover:bg-black" data-testid="button-apple-sign-in">
             {t("Appleతో సైన్ ఇన్", "Sign in with Apple")}
          </Button>
        )}
      </div>
      {error && <p className="text-sm text-destructive mt-3" role="alert">{t("సైన్ ఇన్ జరగలేదు. మళ్ళీ ప్రయత్నించండి.", "Sign-in did not work. Please try again.")}</p>}
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground mt-5">
        <Lock className="h-3 w-3 mt-0.5 flex-none" />
        {t(
          "మేము మీ పేరు, మీ సాధన నమోదులు, మీరు పెట్టుకుంటే గుర్తు చేసే సమయం మాత్రమే భద్రపరుస్తాము. ప్రశ్నలకు మీ సమాధానాలు ఈ పరికరం దాటి వెళ్ళవు. ఖాతాను ఎప్పుడైనా తొలగించవచ్చు.",
          "We store only your name, your practice log and, if you set one, your reminder time. Your answers to the questions never leave this device. You can delete your account at any time.",
        )}
      </p>
    </section>
  );
}
