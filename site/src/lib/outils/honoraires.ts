/* Estimation d'honoraires fiduciaires à partir des SEULS prix publiés (src/lib/tarifs.ts), tous HORS TVA.
   Une prestation sans prix publié pour la combinaison demandée est « sur devis » : rien n'est extrapolé.
   Pour un particulier (consommateur au sens de l'art. 2 al. 2 OIP), le résultat porte aussi les montants TTC.
   Fonctions pures, testées par tests/unit/outils-honoraires.test.mts. */
import { remplir, type OutilsMessages } from "./messages.ts";
import { ECRITURES_REFERENCE_AN, FONDATEURS_MAX, montant, ttc } from "../tarifs.ts";
import { PRIX_COMPTE_N, PRIX_TRANCHE_N, TRANCHE_ECRITURES_N } from "../tarifs-limites.ts";

export type Entite = "ri" | "sarl" | "sa" | "particulier";
/* « aPreciser » : le visiteur ne sait pas s'il est assujetti (défaut, jamais présenté comme sa réponse). */
export type MethodeTva = "aPreciser" | "non" | "inconnue" | "effective" | "tdfn";
/* Fréquence des décomptes TVA (passe 10, défaut A) : le forfait couvre les décomptes ordinaires, trimestriels (méthode
   effective), semestriels (taux de la dette fiscale nette) ou le décompte annuel choisi ; les décomptes mensuels en sont
   exclus (tarifs.json, tva.decomptes). « inconnue » : pas encore répondu ou « Je ne sais pas », jamais chiffré. */
export type FrequenceTva = "inconnue" | "trimestrielle" | "semestrielle" | "annuelle" | "mensuelle";
export const FREQUENCES_TVA: readonly FrequenceTva[] = ["trimestrielle", "semestrielle", "annuelle", "mensuelle", "inconnue"];
/* Fréquence couverte par le forfait pour la méthode donnée : trimestrielle sauf au taux de la dette fiscale nette,
   semestrielle sauf en méthode effective, annuelle pour les deux ; méthode « à préciser » : toute fréquence ordinaire. */
export const frequenceForfait = (m: MethodeTva, f: FrequenceTva | undefined): boolean =>
  f === "annuelle" || (f === "trimestrielle" && m !== "tdfn") || (f === "semestrielle" && m !== "effective");
export type Service = "comptabilite" | "salaires" | "tva" | "fiscalite" | "creation" | "domiciliation" | "gestion" | "impotsParticuliers";
/* « ouverture » : forfait d'ouverture de dossier et KYC, ajouté d'office (jamais coché par l'utilisateur).
   « supplementEcritures », « supplementComptes » : suppléments publiés de la comptabilité, indicatifs (voir chiffrer). */
export type Poste = Service | "ouverture" | "impotSource" | "supplementEcritures" | "supplementComptes";

export const SERVICES_PAR_ENTITE: Record<Entite, readonly Service[]> = {
  ri: ["comptabilite", "salaires", "tva", "fiscalite", "creation", "domiciliation"],
  sarl: ["comptabilite", "salaires", "tva", "fiscalite", "creation", "domiciliation", "gestion"],
  sa: ["comptabilite", "salaires", "tva", "fiscalite", "creation", "domiciliation", "gestion"],
  particulier: ["impotsParticuliers"],
};

export { ECRITURES_REFERENCE_AN };

export type HonorairesInput = {
  entite: Entite;
  /* Écritures comptables par an : le forfait est défini sur le total annuel (revue du 23.12, constat 4). */
  pieces: number;
  salaries: number;
  /* Collaborateurs imposés à la source (≤ salariés). Absent = 0. */
  salariesSource?: number;
  tva: MethodeTva;
  /* Absente : traitée comme « inconnue » (sur devis). */
  frequenceTva?: FrequenceTva;
  services: readonly Service[];
  /* Comptes bancaires ou cartes tenus (forfait : un seul). Absent = 1. */
  comptes?: number;
  /* Cartes de crédit d'entreprise : hors forfait (tarifs.json, exclus), donc sur devis dès la première. */
  cartes?: number;
  /* Création hors du cadre du forfait (autre canton, plus de fondateurs, personne morale, apport en nature). */
  creationHorsCadre?: boolean;
  /* Société imposée dans plusieurs cantons : le forfait fiscal vaut pour un seul canton, donc sur devis (tarifs.json). */
  plusieursCantons?: boolean;
  /* Impôt à la source dans plusieurs cantons : un canton par employeur compris, les autres sur devis (tarifs.json). */
  sourceCantons?: boolean;
  /* Au moins un compte bancaire en monnaie étrangère : hors forfait comptable et sans supplément publié, sur devis. */
  devise?: boolean;
  /* Champs dont la valeur actuelle est leur valeur par défaut (champsParDefaut), marqués comme tels dans le résumé. */
  parDefaut?: readonly Defaut[];
  /* Prestations cochées d'office par la page d'origine (TVA → comptabilité) : dites « suggérées » dans le résumé. */
  suggerees?: readonly Service[];
  /* Comptabilité demandée depuis la page Odoo : plateforme gardée dans le résumé transmis (constat 6). */
  odoo?: boolean;
};

/* Champs à leur valeur par défaut : forme juridique, quantités, canton unique, cadre de création, méthode et fréquence TVA
   reprises de l'exemple de budget. */
export type Defaut = "pieces" | "salaries" | "source" | "comptes" | "cartes" | "entite" | "cantons" | "cadre" | "tva" | "frequence";

/* Valeurs par défaut de l'estimateur, selon la page d'origine (forme juridique, méthode et fréquence TVA). */
export type ValeursDefaut = { entite: Entite; pieces: number; salaries: number; salariesSource: number; comptes: number; cartes: number; tva: MethodeTva; frequenceTva: FrequenceTva };

/* Règle 10 ter (24.12) : aucun état « confirmé » par champ. Un champ utilisé par le calcul est « par défaut » si et
   seulement si sa valeur actuelle est sa valeur par défaut. Source unique de la mention « Exemple de calcul », du total
   compact mobile, des mentions à côté des champs et du résumé transmis. Les réponses « à préciser » ne sont pas des
   hypothèses et ne sont jamais marquées. */
export function champsParDefaut(s: HonorairesInput, d: ValeursDefaut): Defaut[] {
  const sv = s.services.filter((x) => SERVICES_PAR_ENTITE[s.entite].includes(x));
  const soc = societe(s.entite);
  const out: Defaut[] = [];
  if (s.entite === d.entite) out.push("entite");
  if (sv.includes("comptabilite") && s.entite !== "particulier") {
    if (s.pieces === d.pieces) out.push("pieces");
    if ((s.comptes ?? 1) === d.comptes) out.push("comptes");
    if ((s.cartes ?? 0) === d.cartes) out.push("cartes");
  }
  if (sv.includes("salaires")) {
    if (s.salaries === d.salaries) out.push("salaries");
    if (s.salaries > 0 && (s.salariesSource ?? 0) === d.salariesSource) out.push("source");
  }
  if (sv.includes("tva") && s.tva === d.tva && s.tva !== "aPreciser" && s.tva !== "non") {
    out.push("tva");
  }
  if (sv.includes("tva") && s.tva !== "non" && s.tva !== "aPreciser" && s.frequenceTva === d.frequenceTva && d.frequenceTva !== "inconnue") out.push("frequence");
  if (soc && sv.includes("creation") && !s.creationHorsCadre) out.push("cadre");
  if (soc && sv.includes("fiscalite") && !s.plusieursCantons) out.push("cantons");
  return out;
}

/* Présélection au formulaire de contact : la page d'arrivée seule, jamais déduite des saisies ; retirée dès que
   l'estimation ne contient plus sa prestation. Changer de forme juridique ne présélectionne jamais autre chose : la
   déclaration fiscale d'une entreprise tombe pour un indépendant ou un particulier, l'estimation portant alors sur la
   déclaration personnelle (revue du 24.12). */
const PAGE_SERVICE: Record<string, Service | undefined> = { comptabilite: "comptabilite", odoo: "comptabilite", salaires: "salaires", tva: "tva", domiciliation: "domiciliation",
  "fiscalite-entreprises": "fiscalite", "gestion-societe": "gestion", "impots-particuliers": "impotsParticuliers", "creation-entreprise": "creation", startups: "creation" };
export function origineEstimation(page: string | null, entite: Entite, services: readonly Service[]): string | null {
  if (!page) return null;
  if (page === "independants") return entite === "ri" ? page : null;
  const sv = PAGE_SERVICE[page];
  if (sv === undefined) return page;
  if (!SERVICES_PAR_ENTITE[entite].includes(sv) || !services.includes(sv)) return null;
  if (sv === "fiscalite" && !societe(entite)) return null;
  return page;
}

export type Periode = "mensuelle" | "annuelle" | "unique";
/* Ligne chiffrée HT : min et max en CHF ; max null = prix plancher (« dès »). */
export type LigneChiffree = { service: Poste; tarifId: string; periodicite: Periode; min: number; max: number | null };
export type Somme = { min: number; max: number | null };
export type HonorairesResult = {
  lignes: LigneChiffree[];
  surDevis: Service[];
  /* Travail au tarif horaire après préavis, sans forfait (immatriculation à la TVA : exclue du forfait TVA, tarifs.json). */
  horaire: Service[];
  /* Prestations non proposées dans cette combinaison (domiciliation sans comptabilité ni salaires chiffrés). */
  nonProposees: Service[];
  mensuel: Somme | null;
  annuel: Somme | null;
  unique: Somme | null;
  /* true : afficher aussi les montants TTC (particulier). */
  ttc: boolean;
  /* Volume saisi au-delà du volume de référence du prix d'entrée de la comptabilité. */
  auDelaVolume: boolean;
  /* Suppléments publiés appliqués (écritures, comptes ou cartes en plus) : montant indicatif, l'offre écrite fixant le
     prix mensuel selon le volume (Fable v2, 25.12). */
  indicatif: boolean;
  /* Compte en monnaie étrangère : comptabilité sur devis (aucun supplément publié). */
  compteDevise: boolean;
  /* Impôt à la source dans plusieurs cantons : estimation partielle (cantons supplémentaires sur devis). */
  sourceCantons: boolean;
};

const ligne = (service: Poste, tarifId: string, periodicite: Periode, n = 1, plancher = false): LigneChiffree => {
  const m = montant(tarifId) * n;
  return { service, tarifId, periodicite, min: m, max: plancher ? null : m };
};
const societe = (e: Entite) => e === "sarl" || e === "sa";
/* Seuil du forfait comptable comparé au seul total annuel : 200 compris, 201 avec supplément. */
export const auDelaEcritures = (piecesAn: number) => Number.isFinite(piecesAn) && piecesAn > ECRITURES_REFERENCE_AN;
const RECURRENTS: readonly Service[] = ["comptabilite", "salaires", "tva", "fiscalite"];

function chiffrer(service: Service, input: HonorairesInput, demandes: readonly Service[]): LigneChiffree[] | null {
  switch (service) {
    case "comptabilite": {
      if (input.entite === "particulier") return null;
      /* Compte en monnaie étrangère : exclu du forfait, sans supplément publié, donc sur devis. */
      if (input.devise) return null;
      /* Au-delà de 200 écritures, d'un compte ou avec une carte : forfait de base et suppléments publiés
         (tarifs.json, depassement : CHF 500 par tranche de 1'000 écritures en plus, même entamée, CHF 300 par an par
         compte ou carte en plus), à titre indicatif ; l'offre écrite fixe le prix mensuel selon le volume. */
      const l = [ligne(service, "comptabilite.suivi_simple", "mensuelle", 1, true)];
      const tranches = auDelaEcritures(input.pieces) ? Math.ceil((input.pieces - ECRITURES_REFERENCE_AN) / TRANCHE_ECRITURES_N) : 0;
      const comptes = Math.max(0, (input.comptes ?? 1) - 1) + Math.max(0, input.cartes ?? 0);
      if (tranches > 0) l.push({ service: "supplementEcritures", tarifId: "comptabilite.suivi_simple", periodicite: "annuelle", min: tranches * PRIX_TRANCHE_N, max: tranches * PRIX_TRANCHE_N });
      if (comptes > 0) l.push({ service: "supplementComptes", tarifId: "comptabilite.suivi_simple", periodicite: "annuelle", min: comptes * PRIX_COMPTE_N, max: comptes * PRIX_COMPTE_N });
      return l;
    }
    case "salaires": {
      const n = Math.floor(input.salaries);
      if (!(n >= 1)) return null;
      const s = Math.min(n, Math.max(0, Math.floor(input.salariesSource ?? 0)));
      const l = [ligne(service, "salaires.par_collaborateur", "mensuelle", n)];
      if (s >= 1) l.push(ligne("impotSource", "salaires.impot_source", "mensuelle", s));
      return l;
    }
    case "tva":
      /* Forfait annuel valable si l'entreprise est assujettie et que la comptabilité est confiée au même mandat. */
      if (input.tva === "non" || input.tva === "aPreciser" || !demandes.includes("comptabilite")) return null;
      /* Décomptes mensuels, fréquence inconnue ou incompatible avec la méthode : sur devis (passe 10, défaut A). */
      if (!frequenceForfait(input.tva, input.frequenceTva)) return null;
      return [ligne(service, "tva.decomptes", "annuelle")];
    case "fiscalite":
      /* Forfait publié pour la déclaration d'une Sàrl ou d'une SA ; l'indépendant relève de l'impôt des particuliers. */
      if (societe(input.entite) && input.plusieursCantons) return null;
      return societe(input.entite) ? [ligne(service, "fiscalite.declaration_societe", "annuelle")] : null;
    case "creation":
      if (input.creationHorsCadre) return null;
      if (input.entite === "sarl") return [ligne(service, "creation.sarl", "unique")];
      if (input.entite === "sa") return [ligne(service, "creation.sa", "unique")];
      return null;
    case "domiciliation":
      /* Jamais seule : traitée après les autres prestations (voir estimerHonoraires). */
      return null;
    default:
      return null;
  }
}

const somme = (ls: LigneChiffree[]): Somme | null =>
  ls.length === 0
    ? null
    : { min: ls.reduce((s, l) => s + l.min, 0), max: ls.some((l) => l.max === null) ? null : ls.reduce((s, l) => s + (l.max ?? 0), 0) };

/* Montants TTC d'une somme HT (arrondis à 5 centimes). */
export const sommeTtc = (s: Somme): Somme => ({ min: ttc(s.min), max: s.max === null ? null : ttc(s.max) });

/* Le supplément publié par compte ou carte entre-t-il dans le total ? Oui dès que la comptabilité est chiffrée ;
   non quand elle est sur devis, par exemple avec un compte en monnaie étrangère (rev30). */
export function supplementsDansTotal(r: Pick<HonorairesResult, "lignes">): boolean {
  return r.lignes.some((l) => l.service === "comptabilite");
}

export function estimerHonoraires(input: HonorairesInput): HonorairesResult {
  const permis = SERVICES_PAR_ENTITE[input.entite];
  const demandes = input.services.filter((s, i, a) => permis.includes(s) && a.indexOf(s) === i);
  const lignes: LigneChiffree[] = [];
  const surDevis: Service[] = [];
  const horaire: Service[] = [];
  const nonProposees: Service[] = [];
  for (const s of demandes) {
    if (s === "domiciliation") continue;
    /* « Non » assujetti : le besoin est l'immatriculation, travail au tarif horaire (exclue du forfait TVA), jamais un
       mandat récurrent ; elle ne déclenche donc pas l'ouverture de dossier (revue du 24.12). */
    if (s === "tva" && input.tva === "non") { horaire.push(s); continue; }
    const l = chiffrer(s, input, demandes);
    if (l) lignes.push(...l);
    else surDevis.push(s);
  }
  /* Domiciliation : accordée seulement avec la comptabilité ou les salaires effectivement chiffrés (salariés ≥ 1) ;
     jamais seule, quelle que soit la forme juridique (tarifs.json, préalables ; revue Codex du 23.12). Mandat présent :
     chiffrée pour une Sàrl ou une SA, sur devis pour une raison individuelle. Le mandat comptable compte même chiffré
     sur devis au-delà du volume (revue du 23.12). */
  if (demandes.includes("domiciliation")) {
    const mandat = demandes.includes("comptabilite") || lignes.some((l) => l.service === "salaires");
    if (!mandat) nonProposees.push("domiciliation");
    else if (!societe(input.entite)) surDevis.push("domiciliation");
    else lignes.push(ligne("domiciliation", "domiciliation.siege", "annuelle"));
  }
  /* Ouverture de dossier : une fois par entreprise (nouveau client), au premier mandat récurrent (comptabilité, salaires,
     TVA, déclaration fiscale ou domiciliation), « y compris un mandat chiffré sur devis » (tarifs.json, ouverture.dossier) ;
     pas pour une création seule (revue Codex du diff it. 2, n° 2). Les prestations sur devis restent signalées. */
  const recurrente = (s: Poste) => RECURRENTS.includes(s as Service) || s === "domiciliation";
  if (input.entite !== "particulier" && (lignes.some((l) => recurrente(l.service)) || surDevis.some(recurrente)))
    lignes.push(ligne("ouverture", "ouverture.dossier", "unique"));
  const parPeriode = (p: Periode) => somme(lignes.filter((l) => l.periodicite === p));
  return {
    lignes,
    surDevis,
    horaire,
    nonProposees,
    mensuel: parPeriode("mensuelle"),
    annuel: parPeriode("annuelle"),
    unique: parPeriode("unique"),
    ttc: input.entite === "particulier",
    indicatif: lignes.some((l) => l.service === "supplementEcritures" || l.service === "supplementComptes"),
    compteDevise: demandes.includes("comptabilite") && input.entite !== "particulier" && !!input.devise,
    sourceCantons: !!input.sourceCantons && lignes.some((l) => l.service === "impotSource"),
    auDelaVolume: demandes.includes("comptabilite") && input.entite !== "particulier" && auDelaEcritures(input.pieces),
  };
}

/* Contact : prestations choisies nommées avec leurs quantités utiles, prix des lignes chiffrées (jamais l'ouverture de
   dossier, DECISIONS 23.12), prestations sur devis et non proposées seules, chacune sous son propre libellé ; aucun champ
   vide. Borné par construction à max caractères : les quantités tombent d'abord, puis la liste des prestations, jamais
   les prix ni les réserves (revue du 23.12). */
export function resumeHonoraires(
  saisie: HonorairesInput, r: HonorairesResult, h: OutilsMessages["honoraires"],
  montant: (min: number, max: number | null) => string, max = Infinity,
): string {
  const creation = r.lignes.find((l) => l.service === "creation");
  const nom = (s: Service) => (s === "comptabilite" && saisie.odoo && saisie.entite !== "particulier" ? h.comptabiliteOdoo : s === "fiscalite" && saisie.entite === "ri" ? h.fiscaliteRi : s === "tva" && saisie.tva === "non" ? h.tvaImmatriculation : h.servicesListe[s]);
  const defaut = (c: Defaut) => (saisie.parDefaut?.includes(c) ? h.resumeDefaut : "");
  /* Singulier et pluriel exacts, « aucun » pour zéro quand la langue l'exige (Sam, 23.12 : plus de « compte(s) »). */
  const forme = (n: number, plus: string, un: string, zero?: string) => (n === 0 && zero ? zero : n === 1 ? un : plus);
  const comptes = saisie.comptes ?? 1, cartes = saisie.cartes ?? 0;
  const quantite = (s: Service) =>
    s === "comptabilite" && saisie.entite !== "particulier"
      ? remplir(forme(saisie.pieces, h.resumeEcritures, h.resumeEcritures1), { n: String(saisie.pieces) }) + defaut("pieces") + ", " + remplir(forme(comptes, h.resumeComptes, h.resumeComptes1), { n: String(comptes) }) + defaut("comptes") + (saisie.devise ? h.resumeDevise : "")
        + ", " + remplir(forme(cartes, h.resumeCartes, h.resumeCartes1, h.resumeCartes0), { n: String(cartes) }) + defaut("cartes")
    : s === "salaires" ? remplir(forme(saisie.salaries, h.resumeSalaries, h.resumeSalaries1, h.resumeSalaries0), { n: String(saisie.salaries) + defaut("salaries"), s: String(saisie.salariesSource ?? 0) + defaut("source") }) + (saisie.salaries === 0 ? defaut("salaries") : "") + (saisie.sourceCantons && (saisie.salariesSource ?? 0) > 0 ? h.resumeSourceCantons : "")
    : s === "tva" ? (saisie.tva === "non" ? "" : remplir(h.resumeTva, { methode: h.resumeTvas[saisie.tva] }) + defaut("tva")
      + (saisie.tva === "aPreciser" ? "" : ", " + h.resumeFrequences[saisie.frequenceTva ?? "inconnue"] + defaut("frequence")))
    : s === "fiscalite" && saisie.entite !== "ri" ? (saisie.plusieursCantons ? h.resumePlusieursCantons : h.resumeUnCanton + defaut("cantons"))
    : s === "creation" && !saisie.creationHorsCadre && saisie.entite !== "ri" ? remplir(h.resumeCreationCadre, { f: String(FONDATEURS_MAX), capital: saisie.entite === "sa" ? h.capitalSa : h.capitalSarl }) + defaut("cadre")
    : "";
  const prix = [
    r.mensuel && `${h.mensuel} ${montant(r.mensuel.min, r.mensuel.max)}`,
    r.annuel && `${h.annuel} ${montant(r.annuel.min, r.annuel.max)}`,
    creation && `${h.servicesListe.creation} ${montant(creation.min, creation.max)}`,
  ].filter(Boolean);
  const devis = r.surDevis;
  const reserves =
    (r.indicatif ? h.resumeIndicatif : "")
    + (devis.length ? remplir(h.resumeDevis, { liste: devis.map(nom).join(", ") }) : "")
    + (r.horaire.length ? remplir(h.resumeHoraire, { liste: r.horaire.map(nom).join(", ") }) : "")
    + (r.nonProposees.length ? remplir(h.resumeNonProposees, { liste: r.nonProposees.map(nom).join(", ") }) : "")
    + (r.sourceCantons ? remplir(h.resumeDevis, { liste: h.sourceCantonsDevis }) : "")
    + (r.surDevis.includes("tva") && saisie.frequenceTva === "mensuelle" && saisie.tva !== "non" && saisie.tva !== "aPreciser" ? " · " + h.tvaMensuelle : "");
  const texte = (prestations: string) => remplir(h.resume, {
    entite: h.entites[saisie.entite] + defaut("entite"),
    prestations,
    prix: prix.length ? ` · ${h.montantsHt} · ${prix.join(" · ")}` : "",
    devis: reserves,
  });
  const nomListe = (s: Service) => nom(s) + (saisie.suggerees?.includes(s) ? h.resumeSuggeree : "");
  const complet = texte(saisie.services.map((s) => (quantite(s) ? `${nomListe(s)} (${quantite(s)})` : nomListe(s))).join(", "));
  if (complet.length <= max) return complet;
  const noms = texte(saisie.services.map(nomListe).join(", "));
  if (noms.length <= max) return noms;
  return texte(remplir(h.resumePlusieurs, { n: String(saisie.services.length) })).slice(0, max);
}
