/* Calcul des charges sociales (année au choix, src/data/facts/social.ts) d'un salaire brut (part salarié et part employeur), Genève ou Vaud.
   Fonctions pures, sans dépendance au navigateur : testées par tests/unit/outils-charges.test.mts.
   Tous les taux viennent de src/data/facts/social-<année>.ts ; les éléments propres à chaque employeur (LAA, frais
   d'administration de la caisse, plan LPP) sont des HYPOTHÈSES saisies par l'utilisateur, jamais des valeurs par défaut
   présentées comme des faits. Montants annuels, arrondis au centime. */
import { social } from "../../data/facts/social.ts";

/* Année des taux appliqués quand l'appelant n'en donne pas (tests historiques) ; le composant passe toujours l'année choisie. */
export const ANNEE_PAR_DEFAUT = 2026;

export type Canton = "GE" | "VD";
export type Periode = "mois12" | "mois13" | "an";
export type MasseGe = "jusqua2_5m" | "jusqua10m" | "jusqua50m" | "plus50m";
export type TrancheAge = "moins25" | "25-34" | "35-44" | "45-54" | "55-65";

export type ChargesInput = {
  salaire: number;
  periode: Periode;
  canton: Canton;
  age: TrancheAge;
  /* Part de la bonification de vieillesse LPP payée par l'employeur, en % (50 à 100 ; art. 66 LPP : au moins la moitié). */
  lppPartEmployeur: number;
  /* Taux LAA de l'assureur, en % du salaire assuré (null = non renseigné, non calculé). */
  laaAp: number | null;
  laaAnp: number | null;
  /* Frais d'administration de la caisse AVS, en % des cotisations AVS/AI/APG (null = non renseigné). */
  fraisAdmin: number | null;
  enfants: number;
  enfantsFormation: number;
  /* Genève : catégorie de masse salariale totale de l'employeur (taux de formation professionnelle). */
  masseGe: MasseGe;
  /* Année des taux (src/data/facts/social.ts) ; ANNEE_PAR_DEFAUT si absente. */
  annee?: number;
};

export type LigneId =
  | "avsAiApg" | "ac" | "lpp" | "laaAp" | "laaAnp" | "fraisAdmin"
  | "geAf" | "geAmat" | "gePetiteEnfance" | "geFormationPro"
  | "vdAf" | "vdFonpro" | "vdAccueil" | "vdFraisAf" | "vdPcfam";

export type Ligne = { id: LigneId; base: number; tauxSalarie: number; tauxEmployeur: number; salarie: number; employeur: number };

export type ChargesResult = {
  salaireAnnuel: number;
  lignes: Ligne[];
  totalSalarie: number;
  totalEmployeur: number;
  netAvantImpot: number;
  coutEmployeur: number;
  /* Indicateurs affichés sous le résultat. */
  lppSoumis: boolean;
  salaireCoordonne: number;
  salaireMinime: boolean;
  acPlafonne: boolean;
  allocationsMensuelles: number;
};

export const round2 = (x: number) => Math.round(Math.round(x * 1e6) / 1e4) / 100;
/* base × taux % au centime, en entiers (centimes × taux en dix-millièmes de %) : pas d'erreur binaire sur les demi-centimes. */
export const pct = (base: number, taux: number) => Math.round((Math.round(base * 100) * Math.round(taux * 10000)) / 1e6) / 100;
export const ENFANTS_MAX = 20;
export const FRAIS_ADMIN_MAX = 5;
/* Part minimale de l'employeur aux cotisations LPP, en % (art. 66 al. 1 LPP : au moins la moitié). */
export const LPP_PART_MIN = 50;
/* Âge minimal pris en charge par le calculateur (année moins année de naissance) : en dessous, règles particulières non
   calculées (AVS : salariés cotisants dès le 1er janvier qui suit leurs 17 ans, art. 3 al. 2 let. a LAVS ; LPP : risques
   seulement jusqu'à 24 ans, art. 7 LPP). Choix de périmètre de l'outil, affiché dans ses limites. */
export const AGE_MIN_CALCUL = 18;

export const annualise = (salaire: number, periode: Periode) =>
  periode === "an" ? salaire : periode === "mois13" ? salaire * 13 : salaire * 12;

/* Salaire coordonné LPP minimal (art. 8 LPP) : 0 si le salaire n'excède pas le seuil d'entrée. */
export function salaireCoordonne(annuel: number, annee = ANNEE_PAR_DEFAUT): number {
  const L = social(annee).lpp;
  if (!(annuel > L.seuilEntree.value)) return 0;
  const coord = Math.min(annuel, L.salaireMax.value) - L.deductionCoordination.value;
  return Math.max(coord, L.coordonneMin.value);
}

/* Allocations familiales mensuelles (prestations versées avec le salaire, financées par les caisses AF).
   Rang des enfants : les enfants en formation (16–25 ans) sont comptés comme les aînés, puis les moins de 16 ans. */
export function allocations(canton: Canton, enfants: number, formation: number, annee = ANNEE_PAR_DEFAUT): number {
  const S = social(annee);
  const borne = (x: number) => (Number.isFinite(x) ? Math.min(ENFANTS_MAX, Math.max(0, Math.floor(x))) : 0);
  const m = borne(formation), n = borne(enfants);
  /* Rangs 1–2 sans supplément, rangs ≥ 3 avec : calcul direct, sans boucle. */
  const m12 = Math.min(m, 2), m3 = m - m12;
  const n12 = Math.min(n, 2 - m12), n3 = n - n12;
  if (canton === "GE")
    return m * S.ge.afFormation.value + n * S.ge.afEnfant.value + (m3 + n3) * S.ge.afSupplement3.value;
  return m12 * S.vd.afFormation12.value + m3 * S.vd.afFormation3.value + n12 * S.vd.afEnfant12.value + n3 * S.vd.afEnfant3.value;
}

const valide = (x: number | null, max: number) => x !== null && Number.isFinite(x) && x >= 0 && x <= max;

export function calculerCharges(input: ChargesInput): ChargesResult | null {
  const annee = input.annee ?? ANNEE_PAR_DEFAUT;
  const S = social(annee);
  const annuel = annualise(input.salaire, input.periode);
  if (!Number.isFinite(annuel) || annuel <= 0 || annuel > 1e9) return null;
  const lignes: Ligne[] = [];
  const add = (id: LigneId, base: number, tauxSalarie: number, tauxEmployeur: number) =>
    lignes.push({ id, base, tauxSalarie, tauxEmployeur, salarie: pct(base, tauxSalarie), employeur: pct(base, tauxEmployeur) });

  const avs = S.avsAiApgPart.value;
  add("avsAiApg", annuel, avs, avs);
  const baseAc = Math.min(annuel, S.acPlafond.value);
  add("ac", baseAc, S.acPart.value, S.acPart.value);

  const coord = salaireCoordonne(annuel, annee);
  const bonif = input.age === "moins25" ? 0 : S.lpp.bonifications[input.age].value;
  if (coord > 0 && bonif > 0) {
    const partEr = Math.min(100, Math.max(LPP_PART_MIN, Number.isFinite(input.lppPartEmployeur) ? input.lppPartEmployeur : LPP_PART_MIN));
    add("lpp", coord, round4((bonif * (100 - partEr)) / 100), round4((bonif * partEr) / 100));
  }

  const baseLaa = Math.min(annuel, S.laaGainMax.value);
  if (valide(input.laaAp, 20)) add("laaAp", baseLaa, 0, input.laaAp!);
  if (valide(input.laaAnp, 20)) add("laaAnp", baseLaa, input.laaAnp!, 0);
  if (valide(input.fraisAdmin, FRAIS_ADMIN_MAX)) {
    const cotisAvs = pct(annuel, avs * 2);
    lignes.push({ id: "fraisAdmin", base: cotisAvs, tauxSalarie: 0, tauxEmployeur: input.fraisAdmin!, salarie: 0, employeur: pct(cotisAvs, input.fraisAdmin!) });
  }

  if (input.canton === "GE") {
    add("geAf", annuel, 0, S.ge.afTaux.value);
    add("geAmat", annuel, S.ge.amatPart.value, S.ge.amatPart.value);
    add("gePetiteEnfance", annuel, 0, S.ge.petiteEnfance.value);
    add("geFormationPro", annuel, 0, (S.ge.formationPro[input.masseGe] ?? S.ge.formationPro.jusqua2_5m).value);
  } else {
    add("vdAf", annuel, 0, S.vd.afTaux.value);
    add("vdFonpro", annuel, 0, S.vd.fonpro.value);
    add("vdAccueil", annuel, 0, S.vd.accueilJour.value);
    add("vdFraisAf", annuel, 0, S.vd.fraisAf.value);
    add("vdPcfam", annuel, S.vd.pcfamPart.value, S.vd.pcfamPart.value);
  }

  const totalSalarie = round2(lignes.reduce((s, l) => s + l.salarie, 0));
  const totalEmployeur = round2(lignes.reduce((s, l) => s + l.employeur, 0));
  return {
    salaireAnnuel: annuel,
    lignes,
    totalSalarie,
    totalEmployeur,
    netAvantImpot: round2(annuel - totalSalarie),
    coutEmployeur: round2(annuel + totalEmployeur),
    lppSoumis: coord > 0,
    salaireCoordonne: coord,
    salaireMinime: annuel <= S.avsSalaireMinime.value,
    acPlafonne: annuel > S.acPlafond.value,
    allocationsMensuelles: allocations(input.canton, input.enfants, input.enfantsFormation, annee),
  };
}

function round4(x: number) {
  return Math.round((x + Number.EPSILON) * 10000) / 10000;
}

/* Bornes d'âge de chaque tranche, tirées des faits (art. 16 LPP) et du périmètre de l'outil : les libellés traduits
   n'en contiennent aucune (gabarits {min}/{max}). max = null : jusqu'à l'âge de référence AVS. */
export function bornesAge(a: TrancheAge, annee = ANNEE_PAR_DEFAUT): { min: number; max: number | null } {
  const debuts = social(annee).lpp.agesBonification;
  switch (a) {
    case "moins25": return { min: AGE_MIN_CALCUL, max: debuts["25-34"].value - 1 };
    case "25-34": return { min: debuts["25-34"].value, max: debuts["35-44"].value - 1 };
    case "35-44": return { min: debuts["35-44"].value, max: debuts["45-54"].value - 1 };
    case "45-54": return { min: debuts["45-54"].value, max: debuts["55-65"].value - 1 };
    case "55-65": return { min: debuts["55-65"].value, max: null };
  }
}

/* Seuils des catégories de masse salariale genevoises (formation professionnelle), en CHF par an. */
export const seuilsMasseGe = (annee = ANNEE_PAR_DEFAUT) => {
  const G = social(annee).ge.formationProSeuils;
  return { s1: G.s2_5m.value, s2: G.s10m.value, s3: G.s50m.value };
};
