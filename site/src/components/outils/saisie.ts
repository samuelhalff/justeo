/* Affichage des saisies et des pourcentages des outils.
   - formaterSaisie : à la sortie d'un champ, groupe les milliers avec « ’ » (même séparateur que les montants du site,
     src/lib/prix.ts) ; lireNombre les relit tels quels. Une saisie vide, invalide ou ambiguë (« 6.000 ») reste telle
     que tapée, pour que l'erreur reste visible.
   - pct : pourcentage par langue (Intl) ; en français, espace insécable avant « % » (5,3 %), comme typo(). */
import { formatPct, lireNombre } from "@/lib/outils/format";
import type { Locale } from "@/lib/site";

const milliers = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, "’");

export function formaterSaisie(s: string): string {
  const n = lireNombre(s);
  if (n === null || !Number.isFinite(n) || Math.abs(n) < 1000) return s;
  const [ent, dec] = String(Math.abs(n)).split(".") as [string, string | undefined];
  if (ent.includes("e")) return s;
  return `${n < 0 ? "-" : ""}${milliers(ent)}${dec ? `.${dec}` : ""}`;
}

export function pct(l: Locale, n: number): string {
  const s = formatPct(l, n);
  return l === "fr" ? s.replace(/\s?%$/, " %") : s;
}
