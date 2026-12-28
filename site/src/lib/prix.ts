/* Prix affichés par le site (sommaire, bloc prix, décompte d'accueil), dérivés des SEULS tarifs publiés
   (src/lib/tarifs.ts ← src/data/tarifs.json). Aucun montant n'est tapé ailleurs. Formatage sans Intl (pas d'écart
   serveur/navigateur) : séparateur des milliers « ’ » (convention suisse). */
import { ECRITURES_REFERENCE_AN, TARIFS, type Tarif } from "./tarifs.ts";
import { estimerHonoraires, type HonorairesInput } from "./outils/honoraires.ts";

export const chf = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "’");
/* Montant au centime (prix TTC) : 378.35, 1’216.20. */
export const chfExact = (n: number) => (Number.isInteger(n) ? chf(n) : `${chf(Math.trunc(n))}.${n.toFixed(2).split(".")[1]}`);

/* Tarifs d'une page service (id de route « service-<x> » ↔ champ « service » du tarif). */
export const tarifsDuService = (routeId: string): Tarif[] => TARIFS.filter((t) => `service-${t.service}` === routeId);

export type Unite = "mois" | "an" | "dossier" | "société" | "heure" | "collaborateur" | "collaborateur et mois" | string;
/* Montants HT ; « ttc » présent pour une ligne destinée aussi aux particuliers (OIP art. 13 al. 1). */
export type PrixAffiche = { kind: "from" | "fixed" | "range"; min: number; max?: number; unite: Unite; ttc?: number } | { kind: "quote" };

export function prixAffiche(t: Tarif): PrixAffiche {
  const ttc = t.montant_ttc !== undefined ? { ttc: t.montant_ttc } : {};
  if (t.type === "prix_plancher") return { kind: "from", min: t.montant, unite: t.unite, ...ttc };
  if (t.type === "forfait") return { kind: "fixed", min: t.montant, unite: t.unite, ...ttc };
  return { kind: "range", min: t.montant_min, max: t.montant_max, unite: t.unite };
}

/* Prix d'appel d'un service : ses tarifs marqués « appel » (tarifs.json). Un seul : son prix ; plusieurs à montants
   différents (création Sàrl / SA) : « dès » le plus bas ; aucun : « sur devis ». */
/* Prestations sans tarif propre dont la page applique le tarif d'une autre (contenu : « suit notre forfait de
   comptabilité », « Création d'une Sàrl : … ») : le sommaire et le bloc prix affichent ce prix d'appel en « dès »
   au lieu de « sur devis » (revues du 22.12.2026, contradiction sommaire / page). */
const PRIX_DE_REFERENCE: Record<string, string> = {
  "service-odoo": "service-comptabilite",
  "service-independants": "service-comptabilite",
  "service-startups": "service-creation-entreprise",
};
export const prixService = (routeId: string): PrixAffiche => {
  const ts = tarifsDuService(routeId).filter((t) => t.appel);
  if (ts.length === 0) {
    const ref = PRIX_DE_REFERENCE[routeId];
    const p = ref ? prixService(ref) : ({ kind: "quote" } as const);
    return p.kind === "quote" ? p : { kind: "from", min: p.min, unite: p.unite };
  }
  const p = ts.map(prixAffiche);
  if (p.length === 1) return p[0] as PrixAffiche;
  const prix = p.filter((x): x is Extract<PrixAffiche, { min: number }> => x.kind !== "quote");
  const min = prix.reduce((a, b) => (b.min < a.min ? b : a));
  return prix.every((x) => x.min === min.min) ? min : { kind: "from", min: min.min, unite: min.unite };
};

/* Panier du budget annuel sur Tarifs, repris par le lien vers l’estimateur. */
/* TVA : taux de la dette fiscale nette, décomptes semestriels (fréquence de cette méthode, comprise dans le forfait). */
export const EXEMPLE_ACCUEIL: HonorairesInput = { entite: "sarl", pieces: Math.floor(ECRITURES_REFERENCE_AN / 12) * 12, salaries: 1, tva: "tdfn", frequenceTva: "semestrielle", services: ["comptabilite", "salaires", "tva", "fiscalite"] };
export const exempleAccueil = () => estimerHonoraires(EXEMPLE_ACCUEIL);
