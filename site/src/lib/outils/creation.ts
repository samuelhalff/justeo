/* Estimation du coût de création d'une Sàrl ou d'une SA : faits officiels (src/data/facts/creation-2026.ts), forfait
   publié (src/lib/tarifs.ts, HT) et hypothèses saisies par l'utilisateur (notaire, banque), jamais inventées.
   Le forfait publié comprend, pour un siège genevois : accompagnement, notaire (acte de fondation) et
   émolument d'inscription au registre du commerce. Restent en sus : droit d'émission, frais bancaires, et le supplément
   du notaire et du registre pour un capital supérieur au minimum légal (refacturé au coût, non chiffré ici).
   Le capital libéré n'est pas un coût : il reste à la société. Fonctions pures, testées par
   tests/unit/outils-creation.test.mts. */
import { CREATION_2026 as C } from "../../data/facts/creation-2026.ts";
import { montant } from "../tarifs.ts";
import { remplir, type OutilsMessages } from "./messages.ts";

export type Forme = "sarl" | "sa";
export type Canton = "GE" | "VD";

export type CreationInput = {
  forme: Forme;
  canton: Canton;
  capital: number;
  /* SA : montant libéré à la fondation (null = minimum légal). Sàrl : ignoré (libération intégrale). */
  libere: number | null;
  /* Agio (prime d'émission) éventuel, en CHF : entre dans la base du droit d'émission. */
  agio: number;
  notaire: number | null;
  banque: number | null;
  accompagnement: boolean;
  /* Projet hors du cadre du forfait (fondateurs au-delà de la limite publiée, société fondatrice, apport en nature) :
     forfait sur devis, comme un siège hors Genève (revue du 23.12). */
  horsCadre?: boolean;
};

export type CreationErreur = "saisie" | "capitalMin" | "libereMin" | "libereMax";

export type CreationResult = {
  capitalMin: number;
  liberationMin: number;
  libere: number;
  /* Apports en espèces à verser à la fondation : montant libéré + agio (le capital n'est pas un coût). */
  apports: number;
  erreurs: CreationErreur[];
  rc: number;
  droitEmission: number;
  /* Forfait HT, notaire et registre compris (siège genevois) ; null sans forfait ou hors Genève. */
  forfait: number | null;
  /* Forfait demandé pour un siège hors de Genève : prix confirmé dans l'offre écrite, frais de tiers estimés à part. */
  horsCadre: boolean;
  forfaitSurDevis: boolean;
  /* Forfait appliqué avec un capital supérieur au minimum légal : supplément notaire et registre au coût, en sus. */
  supplementCapital: boolean;
  notaire: number | null;
  banque: number | null;
  /* Frais de tiers EN SUS : avec le forfait, droit d'émission et banque (notaire et émolument RC compris) ; sans
     forfait, émolument RC, droit d'émission et hypothèses saisies (notaire, banque). */
  fraisTiers: number;
  /* Total estimé : forfait (s'il s'applique) + frais de tiers en sus. */
  total: number;
  notaireManquant: boolean;
};

const round2 = (x: number) => Math.round(Math.round(x * 1e6) / 1e4) / 100;
const cents = (x: number) => Math.ceil(Math.round(x * 1e6) / 1e4) / 100;
const positif = (x: number | null): x is number => x !== null && Number.isFinite(x) && x >= 0;

export function liberationMinimale(forme: Forme, capital: number): number {
  if (forme === "sarl") return capital;
  /* Arrondi au centime supérieur : le minimum légal ne doit jamais être sous-estimé. */
  return Math.max(cents((capital * C.sa.liberationPct.value) / 100), C.sa.liberationMin.value);
}

/* Droit d'émission : 1 % des apports (au moins la valeur nominale), au-delà de la franchise de CHF 1 million.
   Montant MAXIMAL : le décompte de l'AFC (formulaire 3) admet des déductions (frais d'émission, droit lui-même) non
   modélisées ici ; l'interface le présente comme « au plus ». */
export function droitEmission(capital: number, libere: number, agio: number): number {
  const base = Math.max(capital, libere + Math.max(0, agio));
  return round2((Math.max(0, base - C.droitEmissionFranchise.value) * C.droitEmission.value) / 100);
}

export function estimerCreation(input: CreationInput): CreationResult {
  const capitalMin = C[input.forme].capitalMin.value;
  const erreurs: CreationErreur[] = [];
  const invalide = (x: number | null) => x !== null && !(Number.isFinite(x) && x >= 0);
  /* Seuls les champs affichés sont contrôlés (revue Codex n° 19) : libération pour une SA seulement, notaire seulement
     sans forfait (le forfait genevois le comprend). */
  const avecForfait = input.accompagnement && input.canton === "GE" && !input.horsCadre;
  const controles = [input.agio, input.banque, ...(input.forme === "sa" ? [input.libere] : []), ...(avecForfait ? [] : [input.notaire])];
  if (!(Number.isFinite(input.capital) && input.capital >= 0) || controles.some(invalide)) erreurs.push("saisie");
  const capital = Number.isFinite(input.capital) ? input.capital : 0;
  const agio = Number.isFinite(input.agio) && input.agio > 0 ? input.agio : 0;
  const liberationMin = liberationMinimale(input.forme, Math.max(capital, capitalMin));
  const libere = input.forme === "sarl" ? capital : positif(input.libere) ? input.libere : liberationMin;
  if (capital < capitalMin) erreurs.push("capitalMin");
  /* Bornes du montant libéré contrôlées seulement sur un capital valide (sinon l'erreur reste sur le capital). */
  const capitalValide = Number.isFinite(input.capital) && input.capital >= capitalMin;
  if (capitalValide && input.forme === "sa" && libere < liberationMin) erreurs.push("libereMin");
  if (capitalValide && input.forme === "sa" && libere > capital) erreurs.push("libereMax");

  const rc = C.rcInscription.value;
  const de = droitEmission(capital, libere, agio);
  const forfait = avecForfait ? montant(input.forme === "sarl" ? "creation.sarl" : "creation.sa") : null;
  /* Avec le forfait, le notaire et l'émolument RC sont compris : la saisie du notaire est ignorée. */
  const notaire = forfait === null && positif(input.notaire) ? input.notaire : null;
  const banque = positif(input.banque) ? input.banque : null;
  const fraisTiers = round2((forfait === null ? rc + (notaire ?? 0) : 0) + de + (banque ?? 0));
  return {
    capitalMin,
    liberationMin,
    libere,
    apports: round2(libere + agio),
    erreurs,
    rc,
    droitEmission: de,
    forfait,
    forfaitSurDevis: input.accompagnement && (input.canton !== "GE" || !!input.horsCadre),
    horsCadre: input.accompagnement && !!input.horsCadre,
    supplementCapital: forfait !== null && capital > capitalMin,
    notaire,
    banque,
    fraisTiers,
    total: round2((forfait ?? 0) + fraisTiers),
    notaireManquant: forfait === null && notaire === null,
  };
}

/* Champs à leur valeur par défaut (règle 10 ter, 24.12) : fonction de la seule saisie actuelle, sans état « confirmé ».
   Capital égal au minimum légal de la forme ; montant libéré d'une SA laissé vide (minimum légal retenu). */
export type ChampCreation = "forme" | "canton" | "capital" | "libere" | "forfait";
export function creationParDefaut(input: CreationInput): ChampCreation[] {
  return ([
    input.forme === "sarl" && "forme",
    input.canton === "GE" && "canton",
    input.capital === C[input.forme].capitalMin.value && "capital",
    input.forme === "sa" && input.libere === null && "libere",
    input.accompagnement && "forfait",
  ] as const).filter((x): x is ChampCreation => !!x);
}

/* Résumé transmis au formulaire. Structure du capital dite en entier (revue du 24.12 : deux structures différentes ne
   donnent jamais le même résumé) : SA, montant libéré et agio séparés ; Sàrl, agio s'il y en a. */
export function resumeCreation(input: CreationInput, r: CreationResult, c: OutilsMessages["creation"], valeurDefaut: string, chf: (n: number) => string): string {
  const def = creationParDefaut(input);
  const ex = (x: ChampCreation) => (def.includes(x) ? ` (${valeurDefaut})` : "");
  const capital = Number.isFinite(input.capital) ? input.capital : 0;
  return remplir(c.resume, {
    forme: c.formes[input.forme] + ex("forme"),
    canton: c.cantons[input.canton] + ex("canton"),
    capital: chf(capital) + ex("capital"),
    liberation: (input.forme === "sa" ? remplir(c.resumeLibere, { montant: chf(r.libere) + ex("libere") }) : "")
      + (input.forme === "sa" || r.apports !== r.libere ? remplir(c.resumeAgio, { montant: chf(round2(r.apports - r.libere)) }) : ""),
    apports: chf(r.apports),
    /* Frais bancaires inconnus et aucun autre frais de tiers : jamais « CHF 0 » (revue codex du 24.12). */
    total: r.banque === null && r.fraisTiers === 0 ? c.resumeTiersNonChiffres : chf(r.fraisTiers),
    notaire: r.notaireManquant ? c.resumeNotaire : "",
    forfait: (r.forfait !== null ? remplir(c.resumeForfait, { montant: chf(r.forfait) }) : r.horsCadre ? c.resumeForfaitHorsCadre : r.forfaitSurDevis ? c.resumeForfaitDevis : "") + ex("forfait"),
  }) + (r.supplementCapital ? ` · ${c.supplementCapital}` : "") /* Supplément lié au capital : avertissement transmis (constat 4). */
    + (r.banque === null && r.fraisTiers !== 0 ? c.resumeBanque : ""); /* Frais bancaires laissés vides : non renseignés (passe 11). */
}
