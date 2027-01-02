/* Adresses transmises à la mesure (GA4 page_location/page_referrer, PostHog $current_url, $referrer…) : aucune donnée
   saisie ne doit pouvoir y passer (revue Codex M3). Règles, appliquées à l'identique par le script d'amorçage GA4
   (URL_JS, embarqué dans components/site/analytics-head.tsx) et par PostHog (lib/posthog.ts) :
   - chemin du site : gardé seulement s'il est celui d'une page publiée (liste fermée tirée de la carte de routage
     lib/routes.ts, contre-revue Codex M3 : une forme plausible comme /fr/jean-dupont/ ne suffit pas) ; sinon /404/ ;
   - paramètres : seulement utm_source, utm_medium et utm_campaign, et seulement si la valeur figure dans la liste
     fermée ci-dessous (insensible à la casse) ; tout le reste est retiré ;
   - adresse d'un autre site (référent externe) : réduite à son origine.
   Une nouvelle campagne s'ajoute à CAMPAGNES avant d'être utilisée dans un lien. */
import { LOCALES } from "./site.ts";
import { pathFor } from "./paths.ts";
import { hasLocale, ROUTES, slugFor, type RouteId } from "./routes.ts";

export const SOURCES = [
  "google", "bing", "duckduckgo", "ecosia", "qwant", "yahoo", "brave", "linkedin", "facebook", "instagram", "x", "twitter",
  "youtube", "newsletter", "email", "chatgpt.com", "chatgpt", "openai", "perplexity", "perplexity.ai", "claude.ai", "claude",
  "copilot", "copilot.microsoft.com", "gemini", "gemini.google.com", "mistral", "chat.mistral.ai", "you.com", "phind", "kagi",
] as const;
export const SUPPORTS = ["cpc", "ppc", "paid", "paid_social", "organic", "social", "email", "newsletter", "referral", "display", "affiliate", "partner", "qr"] as const;
export const CAMPAGNES: readonly string[] = [];

const LISTES = { utm_source: SOURCES as readonly string[], utm_medium: SUPPORTS as readonly string[], utm_campaign: CAMPAGNES };

/* Chemins publiés : racine + chaque page de la carte de routage dans chacune de ses langues. */
export const CHEMINS: readonly string[] = [...new Set(["/", ...(Object.keys(ROUTES) as RouteId[]).flatMap((id) =>
  LOCALES.filter((l) => hasLocale(id, l)).map((l) => pathFor(l, slugFor(id, l)!)))])].sort();
const PUBLIES = new Set(CHEMINS);

export function chemin(p: string): string {
  return PUBLIES.has(p) ? p : PUBLIES.has(`${p}/`) ? `${p}/` : "/404/";
}

/* v : adresse complète ; origine : origine du site (location.origin). Renvoie "" si v n'est pas une adresse http(s). */
export function urlMesure(v: string, origine: string): string {
  let u: URL;
  try { u = new URL(v); } catch { return ""; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return "";
  if (u.origin !== origine) return u.origin + "/";
  const k = new URLSearchParams();
  for (const [n, liste] of Object.entries(LISTES)) {
    const x = (u.searchParams.get(n) ?? "").toLowerCase();
    if (x && liste.includes(x)) k.append(n, x);
  }
  const s = k.toString();
  return u.origin + chemin(u.pathname) + (s ? `?${s}` : "");
}

/* Lien d'un élément cliqué (autocapture PostHog : href, attr__href, et dans la chaîne $elements_chain) : même règle que
   les adresses, chemin publié sans paramètres. Le lien de langue du formulaire porte la sélection de l'estimateur
   (prestations, suggérées) : elle ne doit jamais partir vers la mesure (revue Codex rev23, n° 1). base : location.href. */
export function hrefMesure(v: string, base: string, origine: string): string {
  if (/^(mailto|tel):/i.test(v)) return v.replace(/[?#].*$/, "");
  try { return urlMesure(new URL(v, base).href, origine); } catch { return ""; }
}
/* Sans assertion arrière : Safari 16.3 et antérieurs la refusent (revue rev26, I5). Le caractère qui précède est lu
   par sa position ; un nom d'attribut plus long se terminant par href, data-href par exemple, reste intact. */
const HREF_CHAINE = /((?:attr__)?href)="((?:[^"\\]|\\.)*)"/g;
export function chaineMesure(v: string, base: string, origine: string): string {
  return v.replace(HREF_CHAINE, (m: string, n: string, x: string, i: number) => /[\w-]/.test(v.charAt(i - 1)) ? m : `${n}="${hrefMesure(x.replace(/\\(.)/g, "$1"), base, origine).replace(/["\\]/g, "\\$&")}"`);
}

/* Même règle en JavaScript ES5 autonome, pour le script d'amorçage GA4 (exécuté avant tout bundle). Définit U(v, o). */
export const URL_JS = `var L=${JSON.stringify(LISTES)};function U(v,o){var u;try{u=new URL(v)}catch(e){return''}if(u.protocol!=='https:'&&u.protocol!=='http:')return'';if(u.origin!==o)return u.origin+'/';var k=[];for(var n in L){var x=(u.searchParams.get(n)||'').toLowerCase();if(x&&L[n].indexOf(x)>=0)k.push(n+'='+encodeURIComponent(x))}var C=${JSON.stringify(Object.fromEntries(CHEMINS.map((c) => [c, 1])))},p=u.pathname;p=C[p]?p:C[p+'/']?p+'/':'/404/';return u.origin+p+(k.length?'?'+k.join('&'):'')}`;

/* Mesure seulement sur les hôtes de production (jamais en local, en préproduction ni sur une copie du site). Les tests
   navigateur posent window.__justeoMesureTest avant le chargement pour exercer la mesure sur 127.0.0.1. */
export const HOTES_MESURE = ["justeo.ch", "www.justeo.ch"] as const;

/* La seule question « cet hôte est-il un hôte de production mesuré ? », posée par chaque amorce de mesure (GA4 :
   lib/ga4-bootstrap.ts ; PostHog : lib/posthog.ts). Liste fermée : localhost, 127.0.0.1, ::1, adresse privée, hôte de
   préproduction ou inconnu donnent faux. Casse ignorée. */
export function hoteMesure(hote: string | null | undefined): boolean {
  const h = String(hote ?? "").trim().toLowerCase();
  return (HOTES_MESURE as readonly string[]).includes(h);
}
/* Dans le navigateur : hôte de la page ; au rendu serveur (pas de window) : faux. Le drapeau des tests navigateur
   (tests/browser.test.mts, réseau de mesure intercepté) laisse la mesure s'exécuter sur le serveur de test. */
export function mesureSurCetHote(): boolean {
  if (typeof window === "undefined") return false;
  return hoteMesure(window.location?.hostname) || Boolean((window as unknown as { __justeoMesureTest?: boolean }).__justeoMesureTest);
}
/* Même règle en JavaScript ES5 autonome, pour le script d'amorçage GA4. Définit H(h). */
export const HOTE_JS = `function H(h){h=String(h==null?'':h).trim().toLowerCase();return ${JSON.stringify(HOTES_MESURE)}.indexOf(h)>=0}`;
