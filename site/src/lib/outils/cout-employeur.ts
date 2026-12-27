/* « Combien coûte mon premier employé en 2027 » : coût total d'un salaire pour l'employeur, Genève ou Vaud, taux 2027.
   Aucun taux propre à cet outil : le calcul est celui du calculateur de charges sociales (calculerCharges), avec les faits
   2027 de src/data/facts/social-2027.ts. Ce module ajoute seulement :
   - la lecture et l'écriture des paramètres d'URL (lien partageable), validés comme les champs du formulaire ;
   - le tableau d'exemples affiché sans JavaScript (calculé au build, jamais saisi à la main) ;
   - le fragment HTML à intégrer sur un autre site (le site interdit l'affichage en iframe).
   Fonctions pures, testées par tests/unit/outils-cout-employeur.test.mts. */
import { calculerCharges, FRAIS_ADMIN_MAX, LPP_PART_MIN, type Canton, type ChargesResult, type Periode, type TrancheAge } from "./charges-sociales.ts";

export const ANNEE_COUT = 2027;
export const SALAIRE_MAX = 1e8;
export const TAUX_LAA_MAX = 20;
export const EXEMPLES_SALAIRES = [60000, 80000, 100000] as const;
export const EXEMPLES_CANTONS: readonly Canton[] = ["GE", "VD"];
export const EXEMPLE_AGE: TrancheAge = "35-44";

const PERIODES: readonly Periode[] = ["mois12", "mois13", "an"];
const CANTONS: readonly Canton[] = ["GE", "VD"];
const AGES: readonly TrancheAge[] = ["moins25", "25-34", "35-44", "45-54", "55-65"];

export type CoutParams = {
  salaire: number;
  periode: Periode;
  canton: Canton;
  age: TrancheAge;
  lpp: number;
  laa: number | null;
  anp: number | null;
  frais: number | null;
};

export const PARAMS_DEFAUT: CoutParams = { salaire: 80000, periode: "an", canton: "GE", age: EXEMPLE_AGE, lpp: LPP_PART_MIN, laa: null, anp: null, frais: null };

/* Nombre d'URL : chiffres et un point décimal seulement (jamais de séparateur de milliers ambigu). */
const nombreUrl = (s: string | null, min: number, max: number): number | null => {
  if (s === null || !/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

/* Paramètres d'URL → saisies. Une valeur absente ou invalide garde la valeur par défaut (jamais d'erreur affichée pour
   un lien abîmé). */
export function lireParams(q: URLSearchParams): CoutParams {
  const p: CoutParams = { ...PARAMS_DEFAUT };
  const sal = nombreUrl(q.get("salaire"), 0, SALAIRE_MAX);
  if (sal !== null && sal > 0) p.salaire = sal;
  const per = q.get("periode");
  if (per && (PERIODES as readonly string[]).includes(per)) p.periode = per as Periode;
  const c = q.get("canton")?.toUpperCase();
  if (c && (CANTONS as readonly string[]).includes(c)) p.canton = c as Canton;
  const a = q.get("age");
  if (a && (AGES as readonly string[]).includes(a)) p.age = a as TrancheAge;
  const lpp = nombreUrl(q.get("lpp"), LPP_PART_MIN, 100);
  if (lpp !== null) p.lpp = lpp;
  p.laa = nombreUrl(q.get("laa"), 0, TAUX_LAA_MAX);
  p.anp = nombreUrl(q.get("anp"), 0, TAUX_LAA_MAX);
  p.frais = nombreUrl(q.get("frais"), 0, FRAIS_ADMIN_MAX);
  return p;
}

/* Saisies → chaîne de requête (sans « ? »), dans un ordre fixe ; les champs facultatifs vides sont omis. */
export function ecrireParams(p: CoutParams): string {
  const q = new URLSearchParams();
  q.set("salaire", String(p.salaire));
  q.set("periode", p.periode);
  q.set("canton", p.canton);
  q.set("age", p.age);
  q.set("lpp", String(p.lpp));
  if (p.laa !== null) q.set("laa", String(p.laa));
  if (p.anp !== null) q.set("anp", String(p.anp));
  if (p.frais !== null) q.set("frais", String(p.frais));
  return q.toString();
}

export function calculerCout(p: CoutParams): ChargesResult | null {
  return calculerCharges({
    salaire: p.salaire, periode: p.periode, canton: p.canton, age: p.age, lppPartEmployeur: p.lpp,
    laaAp: p.laa, laaAnp: p.anp, fraisAdmin: p.frais, enfants: 0, enfantsFormation: 0, masseGe: "jusqua2_5m", annee: ANNEE_COUT,
  });
}

export type Exemple = { canton: Canton; salaire: number; charges: number; cout: number; parMois: number; partPct: number };

/* Tableau d'exemples (salaires annuels, tranche 35–44 ans, part LPP employeur minimale, sans LAA ni frais AVS). */
export function exemples(): Exemple[] {
  return EXEMPLES_CANTONS.flatMap((canton) =>
    EXEMPLES_SALAIRES.map((salaire) => {
      const r = calculerCout({ ...PARAMS_DEFAUT, salaire, periode: "an", canton });
      if (!r) throw new Error(`exemple ${canton} ${salaire} : calcul impossible`);
      return { canton, salaire, charges: r.totalEmployeur, cout: r.coutEmployeur, parMois: Math.round((r.coutEmployeur / 12) * 100) / 100, partPct: Math.round((r.totalEmployeur / salaire) * 1000) / 10 };
    }),
  );
}

const echapper = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* Fragment HTML autonome à coller sur un autre site : styles en ligne, aucun script, lien vers le calcul d'origine. */
export function fragmentIntegration(o: { titre: string; lignes: [string, string][]; credit: string; lien: string; lienTexte: string }): string {
  const td = 'style="padding:4px 8px;border-bottom:1px solid #ddd;text-align:right"';
  const th = 'style="padding:4px 8px;border-bottom:1px solid #ddd;text-align:left;font-weight:normal"';
  const rows = o.lignes.map(([k, v]) => `<tr><th scope="row" ${th}>${echapper(k)}</th><td ${td}>${echapper(v)}</td></tr>`).join("");
  return `<figure style="margin:0;font:14px/1.4 sans-serif;max-width:420px"><table style="border-collapse:collapse;width:100%"><caption style="text-align:left;font-weight:bold;padding:4px 0">${echapper(o.titre)}</caption><tbody>${rows}</tbody></table><figcaption style="font-size:12px;padding-top:4px">${echapper(o.credit)} <a href="${echapper(o.lien)}">${echapper(o.lienTexte)}</a></figcaption></figure>`;
}
