/* Chargeur des tarifs publiés (src/data/tarifs.json) : seule source des prix affichés sur le site.
   Validation stricte au chargement : un tarif mal formé fait échouer le build et les tests plutôt que d'afficher un
   prix douteux. Toute prestation sans tarif ici est « sur devis » : aucun prix n'est inventé ailleurs.
   Tous les montants sont HORS TVA (HT). Une ligne destinée aussi aux particuliers (clientele « particuliers » ou
   « tous ») porte en plus son prix TVA comprise (TTC), exigé par l'OIP pour la publicité adressée aux consommateurs
   (art. 2 al. 1 let. d et art. 13 al. 1 OIP, RS 942.211 ; fait oip.publicite_prix_effectif). */
import data from "../data/tarifs.json" with { type: "json" };

export type Periodicite = "mensuelle" | "annuelle" | "unique" | "horaire";
export type Clientele = "entreprises" | "particuliers" | "tous";
type Commun = {
  id: string;
  service: string;
  libelle: string;
  unite: string;
  periodicite: Periodicite;
  clientele: Clientele;
  affichage: string;
  /* Présent si clientele ≠ « entreprises » : montant TTC (arrondi à 5 centimes) et son affichage. */
  montant_ttc?: number;
  affichage_ttc?: string;
  inclus: string[];
  exclus: string[];
  conditions: string[];
  prealables: string[];
  delai: string;
  depassement: string;
  /* Prix d'appel de la page du service (bloc prix) ; plusieurs prix d'appel d'un même service = « dès » le plus bas. */
  appel: boolean;
  ecritures_an?: number;
  envois_mois?: number;
  fondateurs_max?: number;
};
export type Tarif =
  | (Commun & { type: "prix_plancher"; montant: number })
  | (Commun & { type: "forfait"; montant: number })
  | (Commun & { type: "fourchette_indicative"; montant_min: number; montant_max: number });

const PERIODICITES: readonly string[] = ["mensuelle", "annuelle", "unique", "horaire"];
const CLIENTELES: readonly string[] = ["entreprises", "particuliers", "tous"];
const num = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v > 0;
const texte = (v: unknown) => typeof v === "string" && v.trim().length > 0;
const liste = (v: unknown, vide = false) => Array.isArray(v) && (vide || v.length > 0) && v.every(texte);

export const TVA: { regime: "HT"; arrondi_centimes: number; taux_normal: number; fait: string } = (() => {
  const t = (data as { tva?: { regime?: unknown; arrondi_centimes?: unknown; taux_normal?: unknown; fait?: unknown } }).tva;
  if (!t || t.regime !== "HT" || !num(t.arrondi_centimes) || !Number.isInteger(t.arrondi_centimes) || !num(t.taux_normal) || !texte(t.fait)) throw new Error("tarifs.json : bloc « tva » invalide (régime HT, taux, fait)");
  return { regime: "HT", arrondi_centimes: t.arrondi_centimes as number, taux_normal: t.taux_normal as number, fait: t.fait as string };
})();

/* Prix TTC d'un montant HT, arrondi à 5 centimes (arrondi commercial suisse). */
export const ttc = (ht: number): number => Math.round(Math.round(ht * (100 + TVA.taux_normal)) / TVA.arrondi_centimes) * TVA.arrondi_centimes / 100;

function valider(raw: unknown): Tarif[] {
  const d = raw as { devise?: unknown; tarifs?: unknown; conditions_generales?: unknown };
  if (d.devise !== "CHF") throw new Error("tarifs.json : devise CHF attendue");
  if (!Array.isArray(d.tarifs)) throw new Error("tarifs.json : liste « tarifs » absente");
  if (!liste(d.conditions_generales)) throw new Error("tarifs.json : conditions générales absentes");
  const ids = new Set<string>();
  return d.tarifs.map((t: Record<string, unknown>) => {
    const id = t.id as string;
    if (typeof id !== "string" || !/^[a-z0-9_-]+\.[a-z0-9_-]+$/.test(id) || ids.has(id)) throw new Error(`tarifs.json : id absent, mal formé ou en double (${String(id)})`);
    ids.add(id);
    if (t.publiable !== true) throw new Error(`tarifs.json : ${id} non publiable`);
    if (!PERIODICITES.includes(t.periodicite as string)) throw new Error(`tarifs.json : ${id} périodicité inconnue`);
    if (!CLIENTELES.includes(t.clientele as string)) throw new Error(`tarifs.json : ${id} clientèle inconnue`);
    for (const k of Object.keys(t)) if (/source|remarque|interne/i.test(k)) throw new Error(`tarifs.json : ${id} contient un champ interne (${k})`);
    for (const k of ["libelle", "unite", "affichage", "delai", "depassement"]) if (!texte(t[k])) throw new Error(`tarifs.json : ${id} champ « ${k} » vide`);
    if (!liste(t.inclus) || !liste(t.exclus) || !liste(t.prealables) || !liste(t.conditions, true))
      throw new Error(`tarifs.json : ${id} inclus, exclus, préalables ou conditions manquants`);
    if (typeof t.appel !== "boolean") throw new Error(`tarifs.json : ${id} champ « appel » absent`);
    if (!/\bHT\b/.test(t.affichage as string)) throw new Error(`tarifs.json : ${id} affichage sans mention HT`);
    if (t.type === "fourchette_indicative") {
      if (!num(t.montant_min) || !num(t.montant_max) || (t.montant_min as number) > (t.montant_max as number))
        throw new Error(`tarifs.json : ${id} fourchette invalide`);
    } else if (t.type === "prix_plancher" || t.type === "forfait") {
      if (!num(t.montant)) throw new Error(`tarifs.json : ${id} montant invalide`);
      if (t.clientele !== "entreprises") {
        if (t.montant_ttc !== ttc(t.montant as number) || !texte(t.affichage_ttc) || !/\bTTC\b/.test(t.affichage as string))
          throw new Error(`tarifs.json : ${id} destiné aux particuliers sans prix TTC exact (${ttc(t.montant as number)})`);
      }
    } else throw new Error(`tarifs.json : ${id} type inconnu (${String(t.type)})`);
    if (t.clientele !== "entreprises" && t.type === "fourchette_indicative") throw new Error(`tarifs.json : ${id} fourchette pour particuliers non gérée`);
    return t as unknown as Tarif;
  });
}

export const TARIFS: readonly Tarif[] = valider(data);
export const TARIFS_VERSION: string = (data as { version: string }).version;
export const CONDITIONS_GENERALES: readonly string[] = (data as { conditions_generales: string[] }).conditions_generales;

export function tarif(id: string): Tarif {
  const t = TARIFS.find((x) => x.id === id);
  if (!t) throw new Error(`tarif absent : ${id}`);
  return t;
}

function limite(id: string, champ: "ecritures_an" | "envois_mois" | "fondateurs_max"): number {
  const n = tarif(id)[champ];
  if (n === undefined || !Number.isSafeInteger(n) || n <= 0) throw new Error(`tarifs.json : ${id} limite ${champ} invalide`);
  return n;
}

export const ECRITURES_REFERENCE_AN = limite("comptabilite.suivi_simple", "ecritures_an");
export const ENVOIS_MOIS = limite("domiciliation.siege", "envois_mois");
/* La même limite vaut pour les deux formes de société. */
export const FONDATEURS_MAX = limite("creation.sarl", "fondateurs_max");

/* Montant d'un tarif à prix unique (forfait ou prix plancher) ; lève une erreur pour une fourchette. */
export function montant(id: string): number {
  const t = tarif(id);
  if (t.type === "fourchette_indicative") throw new Error(`tarif ${id} : fourchette, pas de montant unique`);
  return t.montant;
}
