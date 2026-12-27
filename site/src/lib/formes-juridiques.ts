/* Indice des formes juridiques des nouvelles entreprises suisses : lecture du jeu de données trimestriel
   (src/data/formes-juridiques.json, généré par scripts/indice-formes-juridiques.mjs depuis la FOSC). Aucun chiffre saisi
   à la main : parts et comparaisons sont calculées ici, au build. Testé par tests/unit/formes-juridiques.test.mts.
   « Nouvelles entreprises » = nouvelles inscriptions HR01, hors succursales (suisses et étrangères), associations et
   fondations ; les tableaux de comptage gardent toutes les catégories. */
import jeu from "../data/formes-juridiques.json" with { type: "json" };
import type { Locale } from "./site.ts";

export const FORMES_ID = "guide-formes-juridiques" as const;
export const FORMES_CSV = "/donnees/formes-juridiques-nouvelles-entreprises.csv";
export const formesSvg = (l: Locale) => `/donnees/formes-juridiques-${l}.svg`;

export type Categorie = "ei" | "sarl" | "sa" | "snc" | "scm" | "coop" | "assoc" | "fond" | "succ_ch" | "succ_etr" | "autre";
export type Trimestre = {
  trimestre: string; annee: number; numero: number; debut: string; fin: string;
  publications: number; doublons: number; total: number;
  parForme: Record<Categorie, number>; parCanton: Record<string, Record<Categorie, number>>;
};
export const TRIMESTRES = jeu.trimestres as Trimestre[];
export const CATEGORIES = jeu.categories as Categorie[];
export const SOURCE = jeu.source;

/* Groupes des parts publiées (somme = 100 % des nouvelles entreprises). */
export const GROUPES = ["ei", "sarl", "sa", "personnes", "autres"] as const;
export type Groupe = (typeof GROUPES)[number];
const DANS: Record<Groupe, Categorie[]> = { ei: ["ei"], sarl: ["sarl"], sa: ["sa"], personnes: ["snc", "scm"], autres: ["coop", "autre"] };
export const HORS_ENTREPRISES: Categorie[] = ["succ_ch", "succ_etr", "assoc", "fond"];

const somme = (f: Record<Categorie, number>, cats: Categorie[]) => cats.reduce((s, c) => s + (f[c] ?? 0), 0);
export const entreprises = (f: Record<Categorie, number>) => somme(f, GROUPES.flatMap((g) => DANS[g]));
export const nombreGroupe = (f: Record<Categorie, number>, g: Groupe) => somme(f, DANS[g]);
/* Part en %, une décimale. */
export const part = (n: number, base: number) => (base > 0 ? Math.round((n / base) * 1000) / 10 : 0);
export const parts = (f: Record<Categorie, number>) => {
  const base = entreprises(f);
  return Object.fromEntries(GROUPES.map((g) => [g, part(nombreGroupe(f, g), base)])) as Record<Groupe, number>;
};

export function dernier(): Trimestre {
  const t = TRIMESTRES.at(-1);
  if (!t) throw new Error("formes juridiques : jeu de données vide");
  return t;
}
/* Même trimestre de l'année précédente, s'il est dans la série. */
export const anneePrecedente = (t: Trimestre) => TRIMESTRES.find((x) => x.annee === t.annee - 1 && x.numero === t.numero);

const ORDINAL_FR = ["1er", "2e", "3e", "4e"];
export function libelleTrimestre(l: Locale, t: Pick<Trimestre, "annee" | "numero">, court = false): string {
  if (l === "fr") return court ? `T${t.numero} ${t.annee}` : `${ORDINAL_FR[t.numero - 1]} trimestre ${t.annee}`;
  if (l === "de") return court ? `Q${t.numero} ${t.annee}` : `${t.numero}. Quartal ${t.annee}`;
  return court ? `Q${t.numero} ${t.annee}` : `Q${t.numero} ${t.annee}`;
}

/* Cantons du dernier trimestre classés par nombre de nouvelles entreprises. */
export function cantons(t: Trimestre) {
  return Object.entries(t.parCanton)
    .map(([canton, f]) => ({ canton, total: entreprises(f), parts: parts(f) }))
    .filter((x) => x.total > 0)
    .sort((a, b) => b.total - a.total || a.canton.localeCompare(b.canton));
}
