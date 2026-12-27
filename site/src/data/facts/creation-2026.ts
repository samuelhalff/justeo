/* Faits officiels pour l'estimateur du coût de création d'une Sàrl ou d'une SA (état 2026).
   Chaque valeur porte sa base légale, l'URL officielle consultée et la date de vérification ; « registry » renvoie au
   registre de faits du contenu (content-staging/facts.json), comparé par test quand il est présent.
   Les honoraires de notaire et les frais bancaires ne sont PAS des faits : ce sont des hypothèses saisies par
   l'utilisateur (aucun montant par défaut). Montants en CHF, pourcentages en pour-cent. */
import type { Fact as BaseFact } from "./social-2026.ts";

export type Fact = Omit<BaseFact, "unit"> & { unit: "%" | "CHF" };

const CHECKED = "2026-12-21";
const f = (value: number, unit: Fact["unit"], ref: string, source: string, registry?: string): Fact => ({ value, unit, ref, source, checked: CHECKED, registry });

const OEMOL = "https://www.fedlex.admin.ch/eli/cc/2020/180/fr#annex_1";
const CO_621 = "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/fr#art_621";
const CO_632 = "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/fr#art_632";
const CO_773 = "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/fr#art_773";
const CO_777C = "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/fr#art_777c";
const LT_6 = "https://www.fedlex.admin.ch/eli/cc/1974/11_11_11/fr#art_6";
const LT_8 = "https://www.fedlex.admin.ch/eli/cc/1974/11_11_11/fr#art_8";
const ESTV_EMISSION = "https://www.estv.admin.ch/estv/fr/accueil/contributions-federale/droits-de-timbre/informations-specialisees/droit-emission-sur-capital-propre.html";
const CO_633 = "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/fr#art_633";
const GE_REMNOT = "https://silgeneve.ch/legis/data/rsg_e6_05p03.htm";

export const CREATION_2026 = {
  sarl: {
    capitalMin: f(20000, "CHF", "art. 773 al. 1 CO", CO_773, "co.sarl_capital_min"),
    /* Chaque part est libérée entièrement à la fondation (art. 777c al. 1 CO). */
    liberationPct: { ...f(100, "%", "art. 777c al. 1 CO", CO_777C, "co.sarl_liberation"), lecture: "libération intégrale de chaque part = 100 % du prix d'émission" },
  },
  sa: {
    capitalMin: f(100000, "CHF", "art. 621 al. 1 CO", CO_621, "co.sa_capital_min"),
    liberationPct: f(20, "%", "art. 632 al. 1 CO", CO_632, "co.sa_liberation_pct"),
    liberationMin: f(50000, "CHF", "art. 632 al. 2 CO", CO_632, "co.sa_liberation_montant"),
  },
  /* Émolument fédéral de nouvelle inscription d'une société de capitaux (même rubrique SA et Sàrl) ; débours en sus
     (art. 4 OEmol-RC), majoration possible de 50 % au plus pour une affaire exceptionnelle (art. 3 al. 3). */
  rcInscription: f(420, "CHF", "annexe ch. 1.3 OEmol-RC (RS 221.411.1)", OEMOL, "oemol.inscription_sa"),
  droitEmission: f(1, "%", "art. 8 al. 1 let. a LT (RS 641.10)", LT_8, "lt.droit_emission"),
  /* Franchise : seule la part des apports qui excède CHF 1 million est soumise (AFC : « franchise d'un million »). */
  droitEmissionFranchise: f(1000000, "CHF", "art. 6 al. 1 let. h LT", LT_6, "lt.franchise"),
} as const;

/* Références sans montant (affichées dans les sources) : la loi ou le texte officiel qui fonde une note de l'outil. */
export type Reference = { ref: string; source: string; checked: string };
export const CREATION_REFERENCES: Reference[] = [
  { ref: "art. 6 al. 1 let. h LT : franchise d'un million (AFC)", source: ESTV_EMISSION, checked: CHECKED },
  { ref: "art. 633 CO : dépôt bancaire des apports en espèces", source: CO_633, checked: CHECKED },
  { ref: "Règlement sur les émoluments des notaires (REmNot, rsGE E 6 05.03)", source: GE_REMNOT, checked: CHECKED },
];

export function creationFacts(): Fact[] {
  const out: Fact[] = [];
  const walk = (o: unknown) => {
    if (o && typeof o === "object") {
      if ("value" in o && "source" in o) out.push(o as Fact);
      else for (const v of Object.values(o)) walk(v);
    }
  };
  walk(CREATION_2026);
  return out;
}
