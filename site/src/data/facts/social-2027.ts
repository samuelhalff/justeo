/* Taux et montants des assurances sociales applicables aux salaires versés en 2027 (calculateur de charges sociales).
   Même structure que src/data/facts/social-2026.ts. Valeurs publiées avant le 1er janvier 2027 et vérifiées le 22.12.2026 :
   seuls les montants LPP changent (RO 2026 547) ; tous les taux et les autres montants utilisés ici sont inchangés,
   chacun avec la source 2027 qui l'atteste (OCAS 2027, notice CCVD 2027, textes Fedlex en vigueur au 1.1.2027).
   « registry » renvoie au fait 2027 du registre (successeur « suivant » du fait 2026) : un test le vérifie.
   Aucune valeur ne doit être ajoutée ici sans source officielle vérifiée. */
import { SOCIAL_2026, type Fact } from "./social-2026.ts";

export type Social = Omit<typeof SOCIAL_2026, "year"> & { year: number };

const CHECKED = "2026-12-22";
const OCAS_2027 = "https://www.ocas.ch/actualites/nouveautes-et-chiffres-cles-des-assurances-sociales-2027";
const CCVD_2027 =
  "https://www.caisseavsvaud.ch/Htdocs/Files/v/ba1ec405627ad2c8442cac1a83b77cff4ae1252bcbd47b9026c5258b83ad0f3a.pdf/Portrait/Communiques/Notice-Informations-cotisations-paritaires-allocations-familiales-2027.pdf";
const RO_2026_547 = "https://www.fedlex.admin.ch/eli/oc/2026/547/fr";

/* Source 2026 → source qui atteste la même valeur pour 2027. Les articles de loi Fedlex non listés sont en vigueur sans
   modification au 1.1.2027 (vérifié le 22.12.2026) et gardent leur URL. */
const SOURCE_2027: Record<string, string> = {
  "https://www.ahv-iv.ch/p/2.01.f": OCAS_2027,
  "https://www.ahv-iv.ch/p/2.08.f": OCAS_2027,
  "https://www.ocas.ch/actualites/nouveautes-et-chiffres-cles-des-assurances-sociales-2026": OCAS_2027,
  "https://www.ge.ch/document/communique-hebdomadaire-du-conseil-etat-du-15-octobre-2025": OCAS_2027,
  "https://www.caisseavsvaud.ch/Htdocs/Files/v/661c9d16899610f959c82cad63b6bd7d08478217dda7b668c8bc9ef690d9cf85.pdf/Portrait/Communiques/Notice-Cotisations-paritaires--allocations-familiales-2026.pdf":
    CCVD_2027,
  "https://www.vd.ch/actualites/decisions-du-conseil-detat/seance-du-conseil-detat/decision/id/a5125c7a-977d-41f4-b8ef-5998507b5b06": CCVD_2027,
  "https://www.vd.ch/actualites/decisions-du-conseil-detat/seance-du-conseil-detat/seance/1029311": CCVD_2027,
};

/* Faits du registre qui ont un successeur 2027 (« <id>_2027 ») ; les autres (bonifications LPP, seuil LAA ANP) ne sont pas
   annuels. */
const REGISTRE_2027 = new Set([
  "avs.taux_part_salarie", "avs.franchise_salaire_minime", "ac.taux_part", "ac.plafond", "laa.gain_max",
  "lpp.seuil_entree", "lpp.deduction_coordination", "lpp.salaire_max", "lpp.salaire_coordonne_min",
  "ge.af_taux", "ge.amat_taux_part", "ge.af_enfant", "ge.af_formation",
  "vd.af_taux_ccvd", "vd.fonpro", "vd.pcfam_part", "vd.af_enfant_1_2", "vd.af_enfant_3", "vd.af_formation_1_2", "vd.af_formation_3",
  "vd.accueil_jour_ccvd", "vd.frais_af_ccvd", "ge.fp_taux_cat1", "ge.fp_taux_cat2", "ge.fp_taux_cat3", "ge.fp_taux_cat4",
]);

const en2027 = (x: Fact): Fact => ({
  ...x,
  source: SOURCE_2027[x.source] ?? x.source,
  checked: CHECKED,
  registry: x.registry && (REGISTRE_2027.has(x.registry) ? `${x.registry}_2027` : x.registry),
});
const lpp = (value: number, ref: string, registry: string): Fact => ({ value, unit: "CHF/an", ref: `${ref} ; art. 5 OPP 2 (RO 2026 547)`, source: RO_2026_547, checked: CHECKED, registry });

function copier<T>(o: T): T {
  if (o && typeof o === "object") {
    if ("value" in o && "source" in o) return en2027(o as unknown as Fact) as T;
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, copier(v)])) as T;
  }
  return o;
}

const base = copier(SOCIAL_2026);
export const SOCIAL_2027: Social = {
  ...base,
  year: 2027,
  lpp: {
    ...base.lpp,
    seuilEntree: lpp(23040, "art. 7 al. 1 LPP", "lpp.seuil_entree_2027"),
    deductionCoordination: lpp(26880, "art. 8 al. 1 LPP", "lpp.deduction_coordination_2027"),
    salaireMax: lpp(92160, "art. 8 al. 1 LPP", "lpp.salaire_max_2027"),
    coordonneMin: lpp(3840, "art. 8 al. 2 LPP", "lpp.salaire_coordonne_min_2027"),
  },
};
