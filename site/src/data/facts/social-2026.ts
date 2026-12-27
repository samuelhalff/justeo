/* Taux et montants des assurances sociales applicables aux salaires versés en 2026 (calculateur de charges sociales).
   Chaque valeur porte sa base légale, l'URL officielle où elle a été lue et la date de vérification. Les identifiants
   « registry » renvoient au registre de faits vérifiés du contenu (content-staging/facts.json) : un test compare les
   valeurs quand ce registre est présent. Aucune valeur ne doit être ajoutée ici sans source officielle vérifiée.
   Pourcentages exprimés en pour-cent (5.3 = 5,3 %), montants en CHF. */

export type Fact = {
  value: number;
  unit: "%" | "CHF/an" | "CHF/mois" | "heures/semaine" | "ans";
  ref: string;
  source: string;
  checked: string;
  registry?: string;
  /* Registre au texte non chiffré (ex. « libération intégrale ») : lecture qui en tire la valeur, contrôlée par le test. */
  lecture?: string;
};

const CHECKED = "2026-12-21";
const f = (value: number, unit: Fact["unit"], ref: string, source: string, registry?: string): Fact => ({ value, unit, ref, source, checked: CHECKED, registry });

const AHV_201 = "https://www.ahv-iv.ch/p/2.01.f";
const AHV_208 = "https://www.ahv-iv.ch/p/2.08.f";
const LACI_3 = "https://www.fedlex.admin.ch/eli/cc/1982/2184_2184_2184/fr#art_3";
const OLAA_22 = "https://www.fedlex.admin.ch/eli/cc/1983/38_38_38/fr#art_22";
const OLAA_13 = "https://www.fedlex.admin.ch/eli/cc/1983/38_38_38/fr#art_13";
const LPP_8 = "https://www.fedlex.admin.ch/eli/cc/1983/797_797_797/fr#art_8";
const LPP_16 = "https://www.fedlex.admin.ch/eli/cc/1983/797_797_797/fr#art_16";
const OPP2_5 = "https://www.fedlex.admin.ch/eli/cc/1984/543_543_543/fr#art_5";
const RAVS_34D = "https://www.fedlex.admin.ch/eli/cc/63/1185_1183_1185/fr#art_34d";
const GE_CE_2025 = "https://www.ge.ch/document/communique-hebdomadaire-du-conseil-etat-du-15-octobre-2025";
const OCAS_2026 = "https://www.ocas.ch/actualites/nouveautes-et-chiffres-cles-des-assurances-sociales-2026";
const GE_LAPR = "https://silgeneve.ch/legis/data/rsg_j6_28.htm";
const GE_LFP = "https://silgeneve.ch/legis/data/rsg_c2_05.htm";
const CCVD_2026 =
  "https://www.caisseavsvaud.ch/Htdocs/Files/v/661c9d16899610f959c82cad63b6bd7d08478217dda7b668c8bc9ef690d9cf85.pdf/Portrait/Communiques/Notice-Cotisations-paritaires--allocations-familiales-2026.pdf";
const VD_PCFAM = "https://www.vd.ch/actualites/decisions-du-conseil-detat/seance-du-conseil-detat/decision/id/a5125c7a-977d-41f4-b8ef-5998507b5b06";
const LAFAM_3 = "https://www.fedlex.admin.ch/eli/cc/2008/51/fr#art_3";
const VD_FONPRO = "https://www.vd.ch/actualites/decisions-du-conseil-detat/seance-du-conseil-detat/seance/1029311";

export const SOCIAL_2026 = {
  year: 2026,
  /* AVS 4,35 % + AI 0,7 % + APG 0,25 % = 5,3 % par partie, 10,6 % au total, sans plafond. */
  avsAiApgPart: f(5.3, "%", "art. 5 al. 1 et 13 LAVS ; art. 3 al. 1 LAI ; art. 36 al. 1 OAPG", AHV_201, "avs.taux_part_salarie"),
  /* Cotisations perçues seulement à la demande de l'assuré si le salaire annuel n'excède pas ce montant (sauf exceptions). */
  avsSalaireMinime: f(2500, "CHF/an", "art. 34d RAVS", RAVS_34D, "avs.franchise_salaire_minime"),
  acPart: f(1.1, "%", "art. 3 al. 2 et 3 LACI", LACI_3, "ac.taux_part"),
  acPlafond: f(148200, "CHF/an", "art. 3 al. 2 LACI ; art. 22 al. 1 OLAA", AHV_208, "ac.plafond"),
  laaGainMax: f(148200, "CHF/an", "art. 22 al. 1 OLAA", OLAA_22, "laa.gain_max"),
  laaAnpHeures: f(8, "heures/semaine", "art. 13 OLAA", OLAA_13, "laa.anp_seuil"),
  lpp: {
    seuilEntree: f(22680, "CHF/an", "art. 7 al. 1 LPP ; art. 5 OPP 2", OPP2_5, "lpp.seuil_entree"),
    deductionCoordination: f(26460, "CHF/an", "art. 8 al. 1 LPP ; art. 5 OPP 2", LPP_8, "lpp.deduction_coordination"),
    salaireMax: f(90720, "CHF/an", "art. 8 al. 1 LPP ; art. 5 OPP 2", LPP_8, "lpp.salaire_max"),
    coordonneMin: f(3780, "CHF/an", "art. 8 al. 2 LPP ; art. 5 OPP 2", LPP_8, "lpp.salaire_coordonne_min"),
    bonifications: {
      "25-34": f(7, "%", "art. 16 LPP", LPP_16, "lpp.bonif_25_34"),
      "35-44": f(10, "%", "art. 16 LPP", LPP_16, "lpp.bonif_35_44"),
      "45-54": f(15, "%", "art. 16 LPP", LPP_16, "lpp.bonif_45_54"),
      "55-65": f(18, "%", "art. 16 LPP", LPP_16, "lpp.bonif_55_65"),
    },
    /* Âge (année civile moins année de naissance) à partir duquel s'applique chaque taux de bonification (art. 16 LPP) ;
       la tranche se termine l'année qui précède le début de la suivante, la dernière à l'âge de référence. */
    agesBonification: {
      "25-34": f(25, "ans", "art. 16 LPP", LPP_16, "lpp.tranche_25_34"),
      "35-44": f(35, "ans", "art. 16 LPP", LPP_16, "lpp.tranche_35_44"),
      "45-54": f(45, "ans", "art. 16 LPP", LPP_16, "lpp.tranche_45_54"),
      "55-65": f(55, "ans", "art. 16 LPP", LPP_16, "lpp.tranche_55_65"),
    },
  },
  /* Âges des allocations familiales (droit fédéral) : allocation pour enfant jusqu'à 16 ans, allocation de formation dès
     15 ans au plus tôt, dès le début d'une formation postobligatoire, et jusqu'à 25 ans au plus tard. */
  af: {
    ageEnfantMax: f(16, "ans", "art. 3 al. 1 let. a LAFam", LAFAM_3, "lafam.age_enfant_max"),
    ageFormationMin: f(15, "ans", "art. 3 al. 1 let. b LAFam", LAFAM_3, "lafam.age_formation_min"),
    ageFormationMax: f(25, "ans", "art. 3 al. 1 let. b LAFam", LAFAM_3, "lafam.age_formation_max"),
  },
  ge: {
    /* Taux unique pour toutes les caisses AF genevoises, à la charge de l'employeur (frais de gestion des caisses en sus). */
    afTaux: f(2.22, "%", "art. 27 al. 3 LAF (rsGE J 5 10)", GE_CE_2025, "ge.af_taux"),
    amatPart: f(0.029, "%", "art. 3 al. 2 et 3 LAMat (rsGE J 5 07)", GE_CE_2025, "ge.amat_taux_part"),
    /* À la charge de l'employeur, sur toute la masse salariale AVS (art. 10 LAPr). */
    petiteEnfance: f(0.07, "%", "art. 10 LAPr (rsGE J 6 28)", GE_LAPR, "ge.lapr_taux"),
    /* Formation professionnelle : un taux unique sur toute la masse salariale AVS, selon la catégorie de masse salariale
       de l'employeur (art. 63 LFP ; taux 2026 publiés par l'OCAS). Ce ne sont pas des tranches marginales. */
    formationPro: {
      jusqua2_5m: f(0.082, "%", "art. 63 LFP (rsGE C 2 05) ; masse salariale jusqu'à CHF 2,5 millions", OCAS_2026, "ge.fp_taux_cat1"),
      jusqua10m: f(0.065, "%", "art. 63 LFP (rsGE C 2 05) ; masse salariale de CHF 2,5 à 10 millions", OCAS_2026, "ge.fp_taux_cat2"),
      jusqua50m: f(0.0497, "%", "art. 63 LFP (rsGE C 2 05) ; masse salariale de CHF 10 à 50 millions", OCAS_2026, "ge.fp_taux_cat3"),
      plus50m: f(0.0396, "%", "art. 63 LFP (rsGE C 2 05) ; masse salariale dès CHF 50 millions", OCAS_2026, "ge.fp_taux_cat4"),
    },
    /* Bornes des catégories de masse salariale annuelle ci-dessus (mêmes source et base légale). */
    formationProSeuils: {
      s2_5m: f(2_500_000, "CHF/an", "art. 63 LFP (rsGE C 2 05)", OCAS_2026, "ge.fp_seuil_1"),
      s10m: f(10_000_000, "CHF/an", "art. 63 LFP (rsGE C 2 05)", OCAS_2026, "ge.fp_seuil_2"),
      s50m: f(50_000_000, "CHF/an", "art. 63 LFP (rsGE C 2 05)", OCAS_2026, "ge.fp_seuil_3"),
    },
    formationProLoi: f(0.15, "%", "art. 63 LFP (rsGE C 2 05) ; taux légal maximal", GE_LFP, "ge.fp_taux_max"),
    afEnfant: f(311, "CHF/mois", "art. 8 LAF (rsGE J 5 10), montant indexé", OCAS_2026, "ge.af_enfant"),
    afFormation: f(415, "CHF/mois", "art. 8 LAF (rsGE J 5 10), montant indexé", OCAS_2026, "ge.af_formation"),
    afSupplement3: f(100, "CHF/mois", "art. 8 LAF (rsGE J 5 10)", OCAS_2026, "ge.laf_supplement_3e_enfant"),
  },
  vd: {
    /* Taux de la Caisse cantonale vaudoise de compensation (CCVD) : les autres caisses AF fixent leurs propres taux. */
    afTaux: f(2.29, "%", "LVLAFam (RSV 836.01) ; taux CCVD", CCVD_2026, "vd.af_taux_ccvd"),
    fonpro: f(0.09, "%", "art. 139 LVLFPr ; arrêté du Conseil d'État", VD_FONPRO, "vd.fonpro"),
    accueilJour: f(0.16, "%", "contribution accueil de jour des enfants ; taux CCVD", CCVD_2026, "vd.accueil_jour_ccvd"),
    fraisAf: f(0.08, "%", "taux CCVD", CCVD_2026, "vd.frais_af_ccvd"),
    pcfamPart: f(0.09, "%", "régime PC Familles et rente-pont ; arrêté du Conseil d'État", VD_PCFAM, "vd.pcfam_part"),
    afEnfant12: f(322, "CHF/mois", "LVLAFam (RSV 836.01)", CCVD_2026, "vd.af_enfant_1_2"),
    afEnfant3: f(365, "CHF/mois", "LVLAFam (RSV 836.01)", CCVD_2026, "vd.af_enfant_3"),
    afFormation12: f(425, "CHF/mois", "LVLAFam (RSV 836.01)", CCVD_2026, "vd.af_formation_1_2"),
    afFormation3: f(468, "CHF/mois", "LVLAFam (RSV 836.01)", CCVD_2026, "vd.af_formation_3"),
  },
} as const;

/* Liste à plat (sources affichées sous le calculateur, tests de cohérence avec le registre). */
export function socialFacts(): Fact[] {
  const out: Fact[] = [];
  const walk = (o: unknown) => {
    if (o && typeof o === "object") {
      if ("value" in o && "source" in o) out.push(o as Fact);
      else for (const v of Object.values(o)) walk(v);
    }
  };
  walk(SOCIAL_2026);
  return out;
}
