/* Formats de nombres des outils. Montants en CHF : même règle que le reste du site (src/lib/prix.ts, DESIGN.md §3),
   sans Intl : « CHF » + espace insécable, milliers séparés par « ’ », centimes après un point (CHF 1’234.50), dans
   toutes les langues (critique design 2026-12-22 : un seul format de nombre). Pourcentages : Intl par langue. */
import type { Locale } from "../site.ts";

export const intlLocale = (l: Locale) => `${l}-CH`;

const milliers = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "’");
export function formatChf(_l: Locale, n: number, decimales: 0 | 2 = 0): string {
  const neg = n < 0 ? "-" : "";
  const a = Math.abs(n);
  if (decimales === 0) return `CHF\u00a0${neg}${milliers(Math.round(a))}`;
  /* Arrondi au centime comme les calculs (round2 : correction de la représentation binaire), jamais toFixed. */
  const c = Math.round(Math.round(a * 1e6) / 1e4);
  return `CHF\u00a0${neg}${milliers(Math.floor(c / 100))}.${String(c % 100).padStart(2, "0")}`;
}

/* Montant entier affiché sans décimales, sinon au centime (ex. libération minimale de CHF 50 000,20). */
export const formatChfExact = (l: Locale, n: number) => formatChf(l, n, Number.isInteger(n) ? 0 : 2);

export function formatPct(l: Locale, n: number): string {
  return new Intl.NumberFormat(intlLocale(l), { style: "percent", minimumFractionDigits: 0, maximumFractionDigits: 4 }).format(n / 100);
}

/* Saisie numérique : espaces et apostrophes (séparateurs suisses des milliers) ignorés ; virgule décimale acceptée,
   sauf forme « 1,250,000 » (virgules de milliers à l'anglaise) ou « 1.250.000 » ; « 6.000 » / « 6,000 » : ambigu, refusé. Vide → null ; saisie invalide → NaN
   (jamais une valeur de remplacement silencieuse : l'outil affiche alors une erreur). */
export function lireNombre(s: string): number | null {
  let t = s.replace(/[\s  '’]/g, "");
  if (t === "") return null;
  /* Un seul séparateur suivi d'exactement trois chiffres (« 6.000 », « 6,000 ») : milliers ou décimales selon la langue,
     donc ambigu → NaN, le champ signale l'erreur au lieu de deviner (revue Codex n° 21). */
  if (/^-?[1-9]\d{0,2}[.,]\d{3}$/.test(t)) return Number.NaN;
  if (/^-?[1-9]\d{0,2}(\.\d{3}){2,}$/.test(t)) t = t.replace(/\./g, "");
  else if (/^-?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, "");
  else t = t.replace(",", ".");
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return Number.NaN;
  return Number(t);
}

/* Entier borné (nombre d'enfants, de salariés…) : vide → 0 ; hors bornes ou non entier → NaN. */
export function lireEntier(s: string, max: number): number {
  const n = lireNombre(s);
  if (n === null) return 0;
  return Number.isInteger(n) && n >= 0 && n <= max ? n : Number.NaN;
}
