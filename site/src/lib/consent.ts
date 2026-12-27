/* Choix de mesure du visiteur, enregistré dans un cookie propre au site (DECISIONS 2026-12-22) :
   « justeo_consent » = all (GA4 et PostHog) | none (aucun) | ga (GA4 seul) | ph (PostHog seul), 12 mois.
   Valeurs des versions précédentes, données quand le bandeau ne nommait que GA4 : accepted vaut ga (jamais un accord
   à PostHog), denied vaut none, path=/, SameSite=Lax, Secure en HTTPS. Un ancien choix en
   localStorage (« justeo-consent », versions précédentes) est repris puis supprimé dès que le cookie a pris ; si les
   cookies sont bloqués, localStorage garde le choix courant (all|none|ga|ph), relu aussi par l'amorçage GA4.
   Le script d'amorçage GA4 (components/site/analytics-head.tsx) lit le même cookie avant tout chargement. */
export const COOKIE = "justeo_consent";
export const MAX_AGE = 60 * 60 * 24 * 365;
export const EVENEMENT = "justeo-consent-changed";
export type Choix = "all" | "none" | "ga" | "ph";
export const gaAccorde = (c: Choix | null) => c === "all" || c === "ga";
export const phAccorde = (c: Choix | null) => c === "all" || c === "ph";
/* Statistiques par défaut, aucune mesure après « Refuser » (décision Sam 25.12.2026) : sans choix enregistré, un outil
   est autorisé ; tout choix qui l'exclut (none, ou le choix de l'autre outil seul) le coupe. */
export const gaAutorise = (c: Choix | null) => c === null || gaAccorde(c);
export const phAutorise = (c: Choix | null) => c === null || phAccorde(c);
export const choixDe = (ga: boolean, ph: boolean): Choix => (ga && ph ? "all" : ga ? "ga" : ph ? "ph" : "none");

/* Copie de secours (cookies bloqués) dans localStorage : « <choix>:<expiration en ms> », 12 mois comme le cookie.
   Cookie et copie présents et différents (cookie ancien devenu impossible à réécrire) : le plus restrictif des deux
   l'emporte, outil par outil (contre-revue Codex B2). */
export const LS = "justeo-consent";
export function lireSecours(maintenant = Date.now()): Choix | "accepted" | "denied" | null {
  try {
    const v = localStorage.getItem(LS);
    if (v === "accepted" || v === "denied") return v;
    const m = /^(all|none|ga|ph):(\d{10,16})$/.exec(v ?? "");
    if (m && Number(m[2]) > maintenant) return m[1] as Choix;
    // Forme sans échéance (versions de travail) : gardée seulement si elle restreint (refus GA4), jamais comme accord.
    if (v === "none" || v === "ph") return "none"; // sans échéance : refus total, jamais un accord indéfini
    if (v !== null) localStorage.removeItem(LS); // expirée ou illisible
  } catch { /* stockage indisponible */ }
  return null;
}

export function lireChoix(): Choix | null {
  if (typeof document === "undefined") return null;
  const c = cookie();
  const l = lireSecours();
  if (l === "accepted" || l === "denied") {
    if (c) return choixDe(gaAccorde(c) && HERITE[l] === "ga", false);
    const c2 = HERITE[l];
    ecrireChoix(c2, false); // cookie si possible, sinon copie de secours (forme actuelle)
    return c2;
  }
  if (c && l) return choixDe(gaAccorde(c) && gaAccorde(l), phAccorde(c) && phAccorde(l));
  return c ?? l;
}

const HERITE = { accepted: "ga", denied: "none" } as const satisfies Record<string, Choix>;

function cookie(): Choix | null {
  try {
    const m = document.cookie.match(/(?:^|;\s*)justeo_consent=(all|none|ga|ph|accepted|denied)(?:;|$)/);
    return m ? (m[1] === "accepted" || m[1] === "denied" ? HERITE[m[1]] : (m[1] as Choix)) : null;
  } catch { return null; }
}

export function ecrireChoix(c: Choix, annoncer = true): void {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  try { document.cookie = `${COOKIE}=${c}; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax${secure}`; } catch { /* cookies bloqués */ }
  /* Cookies bloqués : le choix est copié dans localStorage, où il remplace tout ancien choix (un refus prime toujours sur
     un ancien « accepted », contre-revue Codex B2) ; sinon la copie est supprimée. */
  try {
    if (cookie() === c) localStorage.removeItem(LS);
    else localStorage.setItem(LS, `${c}:${Date.now() + MAX_AGE * 1000}`);
  } catch { /* stockage indisponible */ }
  if (annoncer) dispatchEvent(new Event(EVENEMENT));
}
