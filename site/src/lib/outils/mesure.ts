/* Événement de mesure GA4 des outils : « tool_use », avec le nom de l'outil et l'action (calcul ou clic vers le contact),
   rien d'autre (revue codex rev26, I8) : aucune sélection du visiteur, ni canton, ni forme, ni tranche d'âge, ni prestation.
   gtag n'existe que si GA4 est configuré (et le consentement géré par la balise) ; appareil interne : rien n'est envoyé. */
import { phCapture } from "../posthog";
import { sansSaisies } from "../analytics-cles";

type FenetreMesure = { gtag?: (...a: unknown[]) => void; __mesureInterne?: boolean };

export function mesurer(outil: string, action: "calcul" | "contact"): void {
  if (typeof window === "undefined") return;
  const w = window as unknown as FenetreMesure;
  if (w.__mesureInterne) return;
  const params = sansSaisies({ tool_name: outil, tool_action: action });
  phCapture("tool_use", params);
  if (typeof w.gtag !== "function") return;
  try { w.gtag("event", "tool_use", params); } catch { /* jamais bloquant */ }
}
