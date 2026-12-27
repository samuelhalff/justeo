/* Mesure GA4 côté navigateur. gtag est défini par le script d'amorçage (components/site/analytics-head.tsx) seulement
   si NEXT_PUBLIC_GA4_ID est renseigné ; sur un appareil marqué interne (?interne=1) il ne fait rien.
   Aucune donnée personnelle dans les paramètres (ni nom, ni e-mail, ni texte saisi). */
import { sansSaisies } from "./analytics-cles";
import { phCapture } from "./posthog";

type W = { gtag?: (...a: unknown[]) => void; __mesureInterne?: boolean };

export function track(name: string, params: Record<string, string | number | boolean> = {}): void {
  if (typeof window === "undefined") return;
  const w = window as unknown as W;
  if (w.__mesureInterne) return;
  const p = sansSaisies(params);
  phCapture(name, p); // PostHog : mêmes noms et propriétés (lib/posthog.ts)
  if (typeof w.gtag !== "function") return;
  try { w.gtag("event", name, { transport_type: "beacon", ...p }); } catch { /* jamais bloquant */ }
}

/* generate_lead : une seule fois par demande envoyée (clé de déduplication en sessionStorage). */
export function trackLeadOnce(submissionId: string, params: Record<string, string | number | boolean>): boolean {
  const key = "justeo-lead-" + submissionId;
  try {
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, "1");
  } catch { /* stockage indisponible : on envoie quand même une fois (appel unique côté formulaire) */ }
  track("generate_lead", params);
  return true;
}
