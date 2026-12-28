// Estimateur d'honoraires (src/lib/outils/honoraires.ts) : seuls les prix publiés de src/data/tarifs.json (HT) sont
// chiffrés, tout le reste est « sur devis ». Grille vérifiée ici montant par montant (tarifs confirmés 2026-12-21).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { champsParDefaut, ECRITURES_REFERENCE_AN, estimerHonoraires, supplementsDansTotal, origineEstimation, resumeHonoraires, SERVICES_PAR_ENTITE, type Entite, type ValeursDefaut, sommeTtc, type HonorairesInput, type Service } from "../../src/lib/outils/honoraires.ts";
import { RESUME_MAX } from "../../src/lib/outils/contact.ts";
import { formatChf } from "../../src/lib/outils/format.ts";
import { loadNamespace } from "../../src/lib/i18n.ts";
import { remplir, type OutilsMessages } from "../../src/lib/outils/messages.ts";
import { LOCALES } from "../../src/lib/site.ts";
import { CONDITIONS_GENERALES, TARIFS, TVA, montant, ttc } from "../../src/lib/tarifs.ts";
import data from "../../src/data/tarifs.json" with { type: "json" };
import { EXEMPLE_ACCUEIL, prixService } from "../../src/lib/prix.ts";
import { PRIX_COMPTE_N, PRIX_TRANCHE_N, TRANCHE_ECRITURES_N } from "../../src/lib/tarifs-limites.ts";

const base: HonorairesInput = { entite: "sarl", pieces: 192, salaries: 3, tva: "effective", frequenceTva: "trimestrielle", services: ["comptabilite", "salaires", "creation", "tva", "fiscalite"] };
const cle = (r: ReturnType<typeof estimerHonoraires>) => r.lignes.map((l) => [l.service, l.min, l.max]);

test("grille HT confirmée : montants exacts", () => {
  assert.equal(ECRITURES_REFERENCE_AN, 200, "forfait à CHF 149 : limite annuelle de 200 écritures");
  const attendu: Record<string, number> = {
    "comptabilite.suivi_simple": 149, "tva.decomptes": 1000, "fiscalite.declaration_societe": 1000,
    "salaires.par_collaborateur": 40, "salaires.impot_source": 20, "salaires.entree": 350, "salaires.sortie": 150,
    "creation.sarl": 2750, "creation.sa": 3500, "domiciliation.siege": 2500, "ouverture.dossier": 500,
    "taux.associe": 350, "taux.comptable_senior": 250, "taux.comptable": 200, "taux.support_admin": 175,
  };
  assert.deepEqual(TARIFS.map((t) => t.id).sort(), Object.keys(attendu).sort());
  for (const [id, m] of Object.entries(attendu)) assert.equal(montant(id), m, id);
  /* Mandat d'administrateur : volontairement non publié (sur demande). */
  assert.ok(!TARIFS.some((t) => /administrateur/i.test(t.libelle)));
});

test("Sàrl : comptabilité dès 149/mois, salaires 3 × 40, TVA et déclaration 1000/an, création 2750, ouverture 500", () => {
  const r = estimerHonoraires(base);
  assert.deepEqual(cle(r), [["comptabilite", 149, null], ["salaires", 120, 120], ["creation", 2750, 2750], ["tva", 1000, 1000], ["fiscalite", 1000, 1000], ["ouverture", 500, 500]]);
  assert.deepEqual(r.surDevis, []);
  assert.deepEqual(r.mensuel, { min: 269, max: null });
  assert.deepEqual(r.annuel, { min: 2000, max: 2000 });
  assert.deepEqual(r.unique, { min: 3250, max: 3250 });
  assert.equal(r.ttc, false);
  assert.equal(r.auDelaVolume, false);
});

test("SA : forfait de création 3500 ; impôt à la source +20 par collaborateur concerné, borné à l'effectif", () => {
  const r = estimerHonoraires({ ...base, entite: "sa", salaries: 4, salariesSource: 9, services: ["salaires", "creation"] });
  assert.deepEqual(cle(r), [["salaires", 160, 160], ["impotSource", 80, 80], ["creation", 3500, 3500], ["ouverture", 500, 500]]);
  assert.deepEqual(r.mensuel, { min: 240, max: 240 });
});

test("salaires : 0 salarié → sur devis ; impôt à la source absent = 0", () => {
  const f = (salaries: number) => estimerHonoraires({ ...base, salaries, services: ["salaires"] });
  assert.deepEqual(f(11).mensuel, { min: 440, max: 440 });
  assert.deepEqual(f(0).surDevis, ["salaires"]);
  assert.equal(f(0).mensuel, null);
  assert.deepEqual(f(0).unique, { min: 500, max: 500 }, "paie sur devis : ouverture de dossier due (mandat récurrent sur devis)");
});

test("ouverture de dossier : due dès qu'un mandat récurrent est demandé, même sur devis ; pas pour une création seule", () => {
  /* Sàrl : création + TVA sans comptabilité → TVA sur devis, ouverture due (tarifs.json, ouverture.dossier). */
  const r = estimerHonoraires({ ...base, services: ["creation", "tva"] });
  assert.deepEqual(r.surDevis, ["tva"]);
  assert.deepEqual(cle(r), [["creation", 2750, 2750], ["ouverture", 500, 500]]);
  assert.deepEqual(r.unique, { min: 3250, max: 3250 });
  /* Raison individuelle : déclaration fiscale sur devis → ouverture due. */
  assert.deepEqual(estimerHonoraires({ ...base, entite: "ri", services: ["fiscalite"] }).unique, { min: 500, max: 500 });
  /* Création seule, secrétariat de société seul (non récurrent au sens du tarif) : pas d'ouverture. */
  assert.equal(estimerHonoraires({ ...base, services: ["creation"] }).lignes.some((l) => l.service === "ouverture"), false);
  assert.equal(estimerHonoraires({ ...base, services: ["gestion"] }).unique, null);
  /* Domiciliation non proposée seule : pas un mandat, pas d'ouverture. */
  assert.equal(estimerHonoraires({ ...base, services: ["domiciliation"] }).unique, null);
});

test("TVA : non assujetti → immatriculation au tarif horaire ; sans comptabilité confiée → sur devis", () => {
  /* Revue du 24.12 : « Non » = immatriculation, travail exclu du forfait TVA (tarifs.json), au tarif horaire. */
  const non = estimerHonoraires({ ...base, tva: "non", services: ["comptabilite", "tva"] });
  assert.deepEqual([non.surDevis, non.horaire], [[], ["tva"]]);
  assert.deepEqual(estimerHonoraires({ ...base, services: ["tva"] }).surDevis, ["tva"]);
  assert.deepEqual(estimerHonoraires({ ...base, tva: "tdfn", frequenceTva: "semestrielle", services: ["comptabilite", "tva"] }).annuel, { min: 1000, max: 1000 });
});

test("domiciliation : 2500/an avec la comptabilité ou des salaires chiffrés, jamais seule ; création seule sans frais d'ouverture", () => {
  const seule = estimerHonoraires({ ...base, services: ["domiciliation"] });
  assert.deepEqual([seule.surDevis, seule.nonProposees, seule.lignes], [[], ["domiciliation"], []]);
  const sansSalarie = estimerHonoraires({ ...base, salaries: 0, services: ["salaires", "domiciliation"] });
  assert.deepEqual(sansSalarie.nonProposees, ["domiciliation"], "0 salarié : la paie n'est pas un mandat chiffré");
  assert.equal(sansSalarie.annuel, null);
  assert.deepEqual(estimerHonoraires({ ...base, entite: "ri", services: ["comptabilite", "domiciliation"] }).surDevis, ["domiciliation"]);
  /* Raison individuelle sans mandat : non proposée, jamais « sur devis » (revue Codex du 23.12). */
  for (const services of [["domiciliation"], ["domiciliation", "fiscalite"], ["domiciliation", "creation"]] as const) {
    const ri = estimerHonoraires({ ...base, entite: "ri", services: [...services] });
    assert.deepEqual(ri.nonProposees, ["domiciliation"], services.join("+"));
    assert.ok(!ri.surDevis.includes("domiciliation"), services.join("+"));
  }
  const r = estimerHonoraires({ ...base, services: ["domiciliation", "comptabilite"] });
  assert.deepEqual(r.annuel, { min: 2500, max: 2500 });
  assert.deepEqual(r.unique, { min: 500, max: 500 });
  const c = estimerHonoraires({ ...base, services: ["creation"] });
  assert.deepEqual(c.unique, { min: 2750, max: 2750 });
});

test("raison individuelle : comptabilité dès 149 ; déclaration, création et domiciliation sur devis", () => {
  const r = estimerHonoraires({ ...base, entite: "ri", services: ["comptabilite", "fiscalite", "creation", "domiciliation", "salaires"], salaries: 1 });
  assert.deepEqual(r.surDevis, ["fiscalite", "creation", "domiciliation"]);
  assert.deepEqual(r.mensuel, { min: 189, max: null });
});

test("volume au-delà de 200 écritures par an signalé, comparé au seul total annuel (constat 4)", () => {
  /* Saisie annuelle : 200 compris, 201 avec le supplément publié indicatif, retour à 200 ; aucune conversion mensuelle.
     Fable v2 (25.12) : la comptabilité reste chiffrée au-delà, le supplément s'ajoute. */
  for (const [n, au] of [[ECRITURES_REFERENCE_AN, false], [ECRITURES_REFERENCE_AN + 1, true], [ECRITURES_REFERENCE_AN, false], [25, false], [26, false]] as const) {
    const r = estimerHonoraires({ ...base, pieces: n });
    assert.equal(r.auDelaVolume, au, String(n));
    assert.ok(r.lignes.some((l) => l.service === "comptabilite"), String(n));
    assert.equal(r.lignes.some((l) => l.service === "supplementEcritures"), au, String(n));
    assert.equal(r.indicatif, au, String(n));
  }
});

test("contact : jamais d'ouverture dans le résumé, même avec une création", () => {
  for (const l of LOCALES) {
    const m = loadNamespace(l, "outils") as OutilsMessages;
    for (const services of [["comptabilite"], ["comptabilite", "tva", "creation"], ["creation"], ["salaires"]] as const) {
      const saisie = { ...base, services, salaries: 0 };
      const r = estimerHonoraires(saisie);
      const resume = resumeHonoraires(saisie, r, m.honoraires, (n) => formatChf(l, n));
      const attendus = r.lignes.filter((x) => x.service !== "ouverture").map((x) => formatChf(l, x.min));
      assert.deepEqual(resume.match(/CHF\s[\d’]+/g) ?? [], attendus, resume);
      assert.equal(resume.split(m.commun.ht).length - 1, attendus.length ? 1 : 0, resume);
    }
  }
});

test("particulier : impôts sur devis, services d'entreprise ignorés, TTC demandé", () => {
  const r = estimerHonoraires({ ...base, entite: "particulier", services: ["impotsParticuliers", "comptabilite", "impotsParticuliers"] });
  assert.deepEqual(r.lignes, []);
  assert.deepEqual(r.surDevis, ["impotsParticuliers"]);
  assert.equal(r.ttc, true);
});

test("TVA : taux normal 8,1 %, TTC arrondi à 5 centimes, lignes pour particuliers avec TTC", () => {
  assert.equal(TVA.taux_normal, 8.1);
  assert.equal(TVA.fait, "tva.taux_normal");
  assert.equal(ttc(350), 378.35);
  assert.equal(ttc(175), 189.2);
  assert.deepEqual(sommeTtc({ min: 200, max: null }), { min: 216.2, max: null });
  for (const t of TARIFS) {
    assert.match(t.affichage, /\bHT\b/, t.id);
    if (t.clientele !== "entreprises") assert.match(t.affichage, /TTC/, t.id);
  }
});

test("chaque ligne précise inclus, exclus, préalables, délai et dépassement ; aucun champ interne", () => {
  assert.ok(CONDITIONS_GENERALES.length >= 8);
  for (const t of TARIFS) {
    assert.ok(t.inclus.length && t.exclus.length && t.prealables.length && t.delai && t.depassement, t.id);
    for (const k of Object.keys(t)) assert.doesNotMatch(k, /source|remarque|interne/i);
  }
  assert.doesNotMatch(JSON.stringify(data), /source_interne/i);
});

const REGISTRE = join(import.meta.dirname, "..", "..", "..", "content-staging");
test("concordance avec le registre de faits et la copie de travail des tarifs (si présents)", { skip: !existsSync(join(REGISTRE, "facts.json")) && "registre absent" }, () => {
  const reg = JSON.parse(readFileSync(join(REGISTRE, "facts.json"), "utf8")) as { faits: { id: string; value: string; status: string }[] };
  const f = reg.faits.find((x) => x.id === TVA.fait);
  assert.ok(f && f.status === "VERIFIED");
  assert.equal(Number(f.value.replace(",", ".")), TVA.taux_normal);
  assert.ok(reg.faits.some((x) => x.id === "oip.publicite_prix_effectif" && x.status === "VERIFIED"));
  const copie = join(REGISTRE, "tarifs.json");
  if (existsSync(copie)) assert.deepEqual(JSON.parse(readFileSync(copie, "utf8")), data);
});

test("prix d'appel des pages service : création « dès » le plus bas des deux forfaits, salaires sans le supplément", () => {
  assert.deepEqual(prixService("service-creation-entreprise"), { kind: "from", min: 2750, unite: "société" });
  assert.deepEqual(prixService("service-salaires"), { kind: "fixed", min: 40, unite: "collaborateur et mois" });
  assert.deepEqual(prixService("service-domiciliation"), { kind: "fixed", min: 2500, unite: "an" });
  assert.deepEqual(prixService("service-impots-particuliers"), { kind: "quote" });
  assert.deepEqual(prixService("service-odoo"), { kind: "from", min: 149, unite: "mois" }, "Odoo : forfait de comptabilité");
  assert.deepEqual(prixService("service-startups"), { kind: "from", min: 2750, unite: "société" }, "startups : création");
});

test("contact : le résumé nomme chaque prestation choisie, sans champ vide ni libellé de société pour une RI (revue du 23.12)", () => {
  for (const l of LOCALES) {
    const m = loadNamespace(l, "outils") as OutilsMessages;
    for (const [entite, services] of [["sarl", ["comptabilite", "salaires", "tva"]], ["ri", ["fiscalite"]], ["sa", ["domiciliation", "gestion"]]] as const) {
      const saisie = { ...base, entite, services: [...services], salaries: 2, tva: "inconnue" as const };
      const resume = resumeHonoraires(saisie, estimerHonoraires(saisie), m.honoraires, (n) => formatChf(l, n));
      for (const s of services) assert.ok(resume.includes(entite === "ri" && s === "fiscalite" ? m.honoraires.fiscaliteRi : m.honoraires.servicesListe[s]), `${l} ${s} : ${resume}`);
      assert.doesNotMatch(resume, /\{|\}|· ·|: ·|\(\)/, resume);
      if ((services as readonly string[]).includes("tva")) assert.ok(resume.includes(m.honoraires.resumeTvas.inconnue), resume);
    }
  }
});

test("contact : résumé borné sans perdre prix ni réserves ; non proposé distinct du devis (revue du 23.12)", () => {
  for (const l of LOCALES) {
    const m = loadNamespace(l, "outils") as OutilsMessages;
    const fmt = (n: number) => formatChf(l, n);
    const tout = { ...base, entite: "sarl" as const, services: ["comptabilite", "salaires", "tva", "fiscalite", "creation", "domiciliation", "gestion"] as Service[], pieces: 600, salaries: 3, tva: "tdfn" as const };
    const r = estimerHonoraires(tout);
    const borne = resumeHonoraires(tout, r, m.honoraires, fmt, RESUME_MAX);
    assert.ok(borne.length <= RESUME_MAX, `${l} ${borne.length}`);
    assert.equal(borne, resumeHonoraires(tout, r, m.honoraires, fmt), `${l} : résumé complet tronqué ou réduit sous ${RESUME_MAX}`);
    assert.ok(borne.includes(remplir(m.honoraires.resumeSalaries, { n: "3", s: "0" })), borne);
    for (const x of r.lignes.filter((x) => x.service === "creation")) assert.ok(borne.includes(fmt(x.min)), borne);
    if (r.mensuel) assert.ok(borne.includes(fmt(r.mensuel.min)), borne);
    const domi = { ...base, entite: "sarl" as const, services: ["domiciliation"] as Service[] };
    const rd = estimerHonoraires(domi);
    assert.deepEqual(rd.nonProposees, ["domiciliation"]);
    const resumeDomi = resumeHonoraires(domi, rd, m.honoraires, fmt);
    assert.ok(resumeDomi.includes(remplir(m.honoraires.resumeNonProposees, { liste: m.honoraires.servicesListe.domiciliation })), resumeDomi);
    assert.ok(!resumeDomi.includes(m.honoraires.resumeDevis.split("{")[0]!), resumeDomi);
    const volume = { ...base, entite: "sarl" as const, services: ["comptabilite"] as Service[], pieces: 100000 };
    const rv = estimerHonoraires(volume);
    assert.ok(rv.auDelaVolume && rv.indicatif);
    /* Fable v2 : au-delà du volume, estimation indicative dite, plus « sur devis ». */
    const tv = resumeHonoraires(volume, rv, m.honoraires, fmt);
    assert.ok(tv.includes(m.honoraires.resumeIndicatif), tv);
    assert.ok(!tv.includes(remplir(m.honoraires.resumeDevis, { liste: m.honoraires.servicesListe.comptabilite })), tv);
    const part = { ...base, entite: "particulier" as const, services: ["impotsParticuliers"] as Service[] };
    assert.doesNotMatch(resumeHonoraires(part, estimerHonoraires(part), m.honoraires, fmt), /\{|\}|\(\)|· ·/);
  }
});

test("volume au-delà du forfait : prix de base et supplément publié par tranche entamée, indicatifs (Fable v2, 25.12)", () => {
  const r = estimerHonoraires({ ...base, services: ["comptabilite"], pieces: 2400 });
  assert.ok(r.auDelaVolume && r.indicatif);
  assert.deepEqual(r.surDevis, []);
  assert.deepEqual(r.mensuel, { min: 149, max: null });
  /* 2'400 - 200 = 2'200 écritures en plus : 3 tranches de 1'000 entamées × CHF 500. */
  assert.deepEqual(r.lignes.filter((l) => l.service === "supplementEcritures").map((l) => [l.periodicite, l.min, l.max]), [["annuelle", 1500, 1500]]);
});

test("conditions publiées : comptes en plus au supplément indicatif, monnaie étrangère et création hors cadre sur devis ; valeurs par défaut signalées", () => {
  /* Fable v2 (25.12) : 2 comptes en plus × CHF 300 par an ; compte en monnaie étrangère sans supplément publié, sur devis. */
  const rc = estimerHonoraires({ ...base, services: ["comptabilite"], pieces: 192, comptes: 3 });
  assert.deepEqual([rc.indicatif, rc.compteDevise, rc.surDevis], [true, false, []]);
  assert.deepEqual(rc.lignes.filter((l) => l.service === "supplementComptes").map((l) => l.min), [600]);
  const rdv = estimerHonoraires({ ...base, services: ["comptabilite"], pieces: 192, devise: true });
  assert.deepEqual([rdv.compteDevise, rdv.surDevis], [true, ["comptabilite"]]);
  const rh = estimerHonoraires({ ...base, services: ["creation"], creationHorsCadre: true });
  assert.deepEqual(rh.surDevis, ["creation"]);
  for (const l of LOCALES) {
    const m = loadNamespace(l, "outils") as OutilsMessages;
    const s = { ...base, services: ["comptabilite", "salaires"] as Service[], parDefaut: ["salaries", "comptes"] as const };
    const resume = resumeHonoraires(s, estimerHonoraires(s), m.honoraires, (n) => formatChf(l, n));
    assert.equal(resume.split(m.honoraires.resumeDefaut).length - 1, 2, resume);
  }
});

test("valeurs d'exemple : salariés et impôt à la source marqués séparément (revue du 23.12)", () => {
  const m = loadNamespace("fr", "outils") as OutilsMessages;
  const vus = new Set<string>();
  for (const d of [[], ["salaries"], ["source"], ["salaries", "source"]] as const) {
    const s = { ...base, services: ["salaires"] as Service[], parDefaut: d };
    const resume = resumeHonoraires(s, estimerHonoraires(s), m.honoraires, (n) => formatChf("fr", n));
    assert.equal(resume.split(m.honoraires.resumeDefaut).length - 1, d.length, resume);
    vus.add(resume);
  }
  assert.equal(vus.size, 4);
});

test("contact : pire cas de toutes les combinaisons sous RESUME_MAX, dans les 5 langues (revue du 23.12)", () => {
  const tous = ["comptabilite", "salaires", "tva", "fiscalite", "creation", "domiciliation", "gestion"] as Service[];
  for (const l of LOCALES) {
    const m = loadNamespace(l, "outils") as OutilsMessages;
    const fmt = (n: number) => formatChf(l, n);
    let pire = 0;
    for (const entite of ["sarl", "sa", "ri"] as const)
      for (const tva of ["non", "inconnue", "effective", "tdfn"] as const)
        for (const creationHorsCadre of [false, true])
          for (const parDefaut of [[], ["pieces", "salaries", "source", "comptes", "cartes", "tva"]] as const) {
            const s = { ...base, entite, services: tous, tva, creationHorsCadre, parDefaut, pieces: 99_999, salaries: 9_999, salariesSource: 9_999, comptes: 999, cartes: 999, plusieursCantons: true, odoo: true };
            const t = resumeHonoraires(s, estimerHonoraires(s), m.honoraires, fmt);
            pire = Math.max(pire, t.replace(/\s+/g, " ").trim().length);
          }
    assert.ok(pire <= RESUME_MAX, `${l} : ${pire} > ${RESUME_MAX}`);
  }
});

test("impôt de la société : forfait pour un seul canton, plusieurs cantons sur devis et dit dans le résumé (revue du 23.12)", () => {
  const un = estimerHonoraires({ ...base, entite: "sarl", services: ["fiscalite"] });
  assert.ok(un.lignes.some((l) => l.service === "fiscalite"));
  const plusieurs = estimerHonoraires({ ...base, entite: "sarl", services: ["fiscalite"], plusieursCantons: true });
  assert.deepEqual(plusieurs.surDevis, ["fiscalite"]);
  for (const l of LOCALES) {
    const m = loadNamespace(l, "outils") as OutilsMessages;
    const s = { ...base, entite: "sa" as const, services: ["fiscalite"] as Service[], plusieursCantons: true };
    assert.ok(resumeHonoraires(s, estimerHonoraires(s), m.honoraires, (n) => formatChf(l, n)).includes(m.honoraires.resumePlusieursCantons));
  }
});

test("méthode TVA reprise de l'exemple : « valeur par défaut » dans le résumé tant qu'elle vaut sa valeur par défaut (constat 2, règle 10 ter)", () => {
  for (const l of LOCALES) {
    const m = loadNamespace(l, "outils") as OutilsMessages;
    const fmt = (n: number) => formatChf(l, n);
    const ligneTva = remplir(m.honoraires.resumeTva, { methode: m.honoraires.resumeTvas.tdfn });
    /* Mention liée au seul champ TVA : une autre valeur par défaut (le volume) ne la retire ni ne l'ajoute. */
    for (const [parDefaut, hyp] of [[["tva"], true], [["tva", "salaries"], true], [[], false], [["pieces"], false]] as const) {
      const s = { ...base, services: ["comptabilite", "tva"] as Service[], tva: "tdfn" as const, frequenceTva: "semestrielle" as const, parDefaut };
      const resume = resumeHonoraires(s, estimerHonoraires(s), m.honoraires, fmt);
      assert.equal(resume.includes(ligneTva + m.honoraires.resumeDefaut), hyp, `${l} ${parDefaut.join(",")} : ${resume}`);
      assert.ok(resume.includes(ligneTva), resume);
    }
  }
});

test("Odoo : plateforme gardée dans le résumé d'une demande combinée (constat 6)", () => {
  for (const l of LOCALES) {
    const m = loadNamespace(l, "outils") as OutilsMessages;
    const s = { ...base, services: ["comptabilite", "salaires"] as Service[], odoo: true };
    const resume = resumeHonoraires(s, estimerHonoraires(s), m.honoraires, (n) => formatChf(l, n));
    assert.ok(resume.includes(m.honoraires.comptabiliteOdoo), resume);
    const sans = resumeHonoraires({ ...s, odoo: false }, estimerHonoraires(s), m.honoraires, (n) => formatChf(l, n));
    assert.ok(!sans.includes(m.honoraires.comptabiliteOdoo), sans);
  }
});

/* Présence d'une forme entière : non suivie d'une lettre (« 2 bank account » ne doit pas trouver « 2 bank accounts »). */
const mot = (t: string, x: string) => new RegExp(x.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&") + "(?!\\p{L})", "u").test(t);

test("résumé français : formes attendues pour 1 et 2 (revue Codex du 23.12)", () => {
  const h = (loadNamespace("fr", "outils") as OutilsMessages).honoraires;
  const fmt = (n: number) => formatChf("fr", n);
  const r = (n: number) => { const s = { ...base, services: ["comptabilite", "salaires"] as Service[], pieces: n, comptes: n, cartes: n, salaries: n, salariesSource: 0 }; return resumeHonoraires(s, estimerHonoraires(s), h, fmt); };
  for (const x of ["1 écriture/an", "1 compte bancaire", "1 carte de crédit", "1 salarié, dont"]) assert.ok(r(1).includes(x), r(1));
  for (const x of ["2 écritures/an", "2 comptes bancaires", "2 cartes de crédit", "2 salariés, dont"]) assert.ok(r(2).includes(x), r(2));
  for (const x of ["1 salariés", "1 comptes", "1 cartes", "1 écritures"]) assert.ok(!r(1).includes(x), r(1));
  assert.ok(mot("2 comptes", "2 comptes") && !mot("2 comptes", "2 compte"), "contrôle de forme inopérant");
});

test("résumé : singulier, pluriel et zéro exacts, sans « (s) », valeurs saisies ou héritées, 5 langues (Sam, 23.12)", () => {
  for (const l of LOCALES) {
    const m = loadNamespace(l, "outils") as OutilsMessages;
    const h = m.honoraires;
    const fmt = (n: number) => formatChf(l, n);
    /* Singulier et pluriel distincts pour chaque nom compté. */
    for (const [un, plus] of [[h.resumeEcritures1, h.resumeEcritures], [h.resumeComptes1, h.resumeComptes], [h.resumeCartes1, h.resumeCartes], [h.resumeSalaries1, h.resumeSalaries]])
      assert.notEqual(un, plus, `${l} : ${un}`);
    for (const n of [0, 1, 2])
      for (const parDefaut of [[], ["pieces", "salaries", "comptes", "cartes"]] as const) {
        const s = { ...base, services: ["comptabilite", "salaires"] as Service[], parDefaut, pieces: Math.max(n, 1), comptes: Math.max(n, 1), cartes: n, salaries: n, salariesSource: 0 };
        const t = resumeHonoraires(s, estimerHonoraires(s), h, fmt);
        assert.doesNotMatch(t, /\((?:s|es|n|en|ões)\)|\/-|\(\)/, `${l} ${n} : ${t}`);
        const k = Math.max(n, 1);
        assert.ok(t.includes(remplir(k === 1 ? h.resumeEcritures1 : h.resumeEcritures, { n: String(k) })), `${l} écritures ${n} : ${t}`);
        assert.ok(t.includes(remplir(k === 1 ? h.resumeComptes1 : h.resumeComptes, { n: String(k) })), `${l} comptes ${n} : ${t}`);
        assert.ok(t.includes(n === 0 ? h.resumeCartes0 : remplir(n === 1 ? h.resumeCartes1 : h.resumeCartes, { n: String(n) })), `${l} cartes ${n} : ${t}`);
        const marque = (parDefaut as readonly string[]).includes("salaries") ? h.resumeDefaut : "";
        if (n === 0) assert.ok(t.includes(h.resumeSalaries0), `${l} salariés 0 : ${t}`);
        else assert.ok(t.includes(remplir(n === 1 ? h.resumeSalaries1 : h.resumeSalaries, { n: String(n) + marque, s: "0" })), `${l} salariés ${n} : ${t}`);
        /* Forme fautive absente : le singulier n'apparaît pas pour 2, ni le pluriel pour 1. */
        if (n === 1) for (const [pl, n1] of [[h.resumeEcritures, "1"], [h.resumeComptes, "1"], [h.resumeCartes, "1"], [h.resumeSalaries, "1" + marque]] as const)
          assert.ok(!mot(t, remplir(pl, { n: n1, s: "0" })), `${l} pluriel pour 1 : ${t}`);
        if (n === 2) for (const sg of [h.resumeEcritures1, h.resumeComptes1, h.resumeCartes1, h.resumeSalaries1])
          assert.ok(!mot(t, remplir(sg, { n: "2" + (sg === h.resumeSalaries1 ? marque : ""), s: "0" })), `${l} singulier pour 2 : ${t}`);
        /* Chaque valeur héritée garde son propre marqueur, sans marqueur global. */
        assert.equal(t.split(h.resumeDefaut).length - 1, parDefaut.length, `${l} ${n} : ${t}`);
      }
  }
});

/* Passe 10, défaut A : la fréquence des décomptes décide du forfait TVA ; mensuelle, inconnue ou incompatible avec la
   méthode → sur devis, sans montant TVA, sous-total des autres prestations conservé. */
test("TVA : forfait selon la fréquence et la méthode, sinon sur devis", () => {
  const attendu: Record<string, Record<string, boolean>> = {
    effective: { trimestrielle: true, semestrielle: false, annuelle: true, mensuelle: false, inconnue: false },
    tdfn: { trimestrielle: false, semestrielle: true, annuelle: true, mensuelle: false, inconnue: false },
    inconnue: { trimestrielle: true, semestrielle: true, annuelle: true, mensuelle: false, inconnue: false },
  };
  for (const [tva, parFreq] of Object.entries(attendu)) for (const [f, forfait] of Object.entries(parFreq)) {
    const r = estimerHonoraires({ ...base, tva: tva as "effective", frequenceTva: f as "annuelle", services: ["comptabilite", "tva", "fiscalite"] });
    assert.equal(r.lignes.some((l) => l.service === "tva"), forfait, `${tva} × ${f}`);
    assert.equal(r.surDevis.includes("tva"), !forfait, `${tva} × ${f} : sur devis`);
    assert.ok(r.lignes.some((l) => l.service === "comptabilite") && r.lignes.some((l) => l.service === "fiscalite"), `${tva} × ${f} : autres prestations chiffrées`);
  }
  const sans = estimerHonoraires({ ...base, frequenceTva: undefined, services: ["comptabilite", "tva"] });
  assert.deepEqual(sans.surDevis, ["tva"], "fréquence absente : jamais chiffrée");
  assert.deepEqual(estimerHonoraires(EXEMPLE_ACCUEIL).lignes.filter((l) => l.service === "tva").map((l) => l.min), [1000], "exemple publié : semestriel au TDFN");
  assert.equal(EXEMPLE_ACCUEIL.frequenceTva, "semestrielle");
});

test("TVA : fréquence et suggestions dites dans le résumé, cinq langues", () => {
  for (const l of ["fr", "en", "de", "es", "pt"]) {
    const h = JSON.parse(readFileSync(join(import.meta.dirname, "..", "..", "src", "i18n", l, "outils.json"), "utf8")).honoraires;
    for (const f of ["trimestrielle", "semestrielle", "annuelle", "mensuelle", "inconnue"] as const) {
      const s = { ...base, tva: "effective" as const, frequenceTva: f, services: ["comptabilite", "tva"] as Service[], suggerees: ["comptabilite"] as Service[], parDefaut: ["frequence" as const] };
      const t = resumeHonoraires(s, estimerHonoraires(s), h, (a: number) => String(a));
      assert.ok(t.includes(h.resumeFrequences[f] + h.resumeDefaut), `${l} ${f} : fréquence absente du résumé`);
      assert.ok(t.includes(h.servicesListe.comptabilite + h.resumeSuggeree), `${l} : suggestion non dite`);
      assert.equal(estimerHonoraires(s).surDevis.includes("tva"), f !== "trimestrielle" && f !== "annuelle");
    }
  }
});

test("TVA : fréquence masquée (assujettissement inconnu ou « Non ») jamais dite dans le résumé (revue Codex de la passe 10, n° 2)", () => {
  for (const l of ["fr", "en", "de", "es", "pt"]) {
    const h = JSON.parse(readFileSync(join(import.meta.dirname, "..", "..", "src", "i18n", l, "outils.json"), "utf8")).honoraires;
    for (const tva of ["aPreciser", "non"] as const) {
      const s = { ...base, tva, frequenceTva: "mensuelle" as const, services: ["comptabilite", "tva"] as Service[], parDefaut: ["frequence" as const] };
      const t = resumeHonoraires(s, estimerHonoraires(s), h, (a: number) => String(a));
      assert.ok(!t.includes(h.resumeFrequences.mensuelle), `${l} ${tva} : fréquence masquée transmise (${t})`);
    }
  }
});

/* Revue du 24.12, C4 : immatriculation à la TVA = travail au tarif horaire, jamais un mandat récurrent. */
test("création + immatriculation TVA : CHF 2'750, immatriculation au tarif horaire, sans ouverture de dossier", () => {
  const tva = data.tarifs.find((t: { id: string }) => t.id === "tva.decomptes")!;
  assert.match(JSON.stringify(tva.exclus), /immatriculation/i, "la grille exclut l'immatriculation du forfait TVA");
  const s: HonorairesInput = { ...base, tva: "non", services: ["creation", "tva"] };
  const r = estimerHonoraires(s);
  assert.deepEqual(r.lignes.map((l) => [l.service, l.min]), [["creation", montant("creation.sarl")]]);
  assert.equal(montant("creation.sarl"), 2750);
  assert.deepEqual(r.unique, { min: 2750, max: 2750 });
  assert.deepEqual([r.surDevis, r.horaire, r.mensuel, r.annuel], [[], ["tva"], null, null]);
  for (const l of LOCALES) {
    const h = (loadNamespace(l, "outils") as OutilsMessages).honoraires;
    const t = resumeHonoraires(s, r, h, (n) => formatChf(l, n));
    assert.ok(t.includes(remplir(h.resumeHoraire, { liste: h.tvaImmatriculation })), `${l} : ${t}`);
    assert.ok(!t.includes(remplir(h.resumeDevis, { liste: h.tvaImmatriculation })), `${l} : immatriculation dite sur devis (${t})`);
  }
  /* Mandat récurrent ajouté : ouverture de dossier une seule fois. */
  const avec = estimerHonoraires({ ...s, services: ["creation", "tva", "comptabilite"] });
  assert.equal(avec.lignes.filter((l) => l.service === "ouverture").length, 1);
  assert.equal(avec.unique!.min, 2750 + montant("ouverture.dossier"));
  assert.equal(estimerHonoraires({ ...s, services: ["creation", "tva", "comptabilite", "salaires", "fiscalite", "domiciliation"] }).lignes.filter((l) => l.service === "ouverture").length, 1);
});

/* Revue du 24.12, C1 : présélection au contact = page d'arrivée seule, retirée quand l'estimation ne la contient plus. */
test("présélection : déclaration fiscale d'entreprise retirée pour un indépendant ; jamais une autre page", () => {
  assert.equal(origineEstimation("fiscalite-entreprises", "sarl", ["fiscalite"]), "fiscalite-entreprises");
  assert.equal(origineEstimation("fiscalite-entreprises", "sa", ["fiscalite"]), "fiscalite-entreprises");
  assert.equal(origineEstimation("fiscalite-entreprises", "ri", ["fiscalite"]), null);
  assert.equal(origineEstimation("fiscalite-entreprises", "particulier", ["impotsParticuliers"]), null);
  assert.equal(origineEstimation("independants", "sarl", ["comptabilite"]), null);
  assert.equal(origineEstimation("tva", "sarl", ["comptabilite"]), null, "TVA décochée");
  const pages = ["comptabilite", "odoo", "salaires", "tva", "domiciliation", "fiscalite-entreprises", "gestion-societe", "impots-particuliers", "creation-entreprise", "startups", "independants", "exemple", null];
  for (const page of pages) for (const entite of ["ri", "sarl", "sa", "particulier"] as Entite[]) {
    const tous = SERVICES_PAR_ENTITE[entite];
    for (let m = 0; m < 1 << tous.length; m++) {
      const sv = tous.filter((_, i) => m & (1 << i));
      const o = origineEstimation(page, entite, sv);
      assert.ok(o === null || o === page, `${page} ${entite} : ${o}`);
      if (o === "fiscalite-entreprises") assert.ok(entite === "sarl" || entite === "sa");
    }
  }
});

/* Règle 10 ter (24.12), C3, C5 : « valeur par défaut » = fonction pure de la valeur actuelle. */
const DEF: ValeursDefaut = { entite: "sarl", pieces: 192, salaries: 1, salariesSource: 0, comptes: 1, cartes: 0, tva: "aPreciser", frequenceTva: "inconnue" };
test("valeur par défaut : fonction de la seule valeur actuelle, réapparaît au retour à la valeur par défaut", () => {
  const creation: HonorairesInput = { ...base, entite: "sarl", services: ["creation"] };
  /* Création seule : forme juridique et cadre encore par défaut, donc « Exemple de calcul » (C5). */
  assert.deepEqual(champsParDefaut(creation, DEF), ["entite", "cadre"]);
  assert.deepEqual(champsParDefaut({ ...creation, entite: "sa" }, DEF), ["cadre"]);
  assert.deepEqual(champsParDefaut({ ...creation, entite: "sa", creationHorsCadre: true }, DEF), []);
  assert.deepEqual(champsParDefaut({ ...creation, entite: "sarl" }, DEF), ["entite", "cadre"], "retour à la valeur par défaut");
  const compta: HonorairesInput = { ...base, services: ["comptabilite", "salaires"], pieces: 192, salaries: 1, salariesSource: 0 };
  assert.deepEqual(champsParDefaut(compta, DEF), ["entite", "pieces", "comptes", "cartes", "salaries", "source"]);
  assert.deepEqual(champsParDefaut({ ...compta, pieces: 120, salaries: 2, comptes: 1 }, DEF), ["entite", "comptes", "cartes", "source"]);
  assert.deepEqual(champsParDefaut({ ...compta, pieces: 192 }, DEF).includes("pieces"), true);
  /* « Je ne sais pas » n'est pas une hypothèse : jamais marqué ; méthode reprise de l'exemple : marquée. */
  const tva: HonorairesInput = { ...base, services: ["comptabilite", "tva"], tva: "aPreciser", frequenceTva: undefined };
  assert.ok(!champsParDefaut(tva, DEF).includes("tva"));
  const ex = { ...DEF, tva: "tdfn" as const, frequenceTva: "semestrielle" as const };
  assert.deepEqual(champsParDefaut({ ...tva, tva: "tdfn", frequenceTva: "semestrielle" }, ex).filter((x) => x === "tva" || x === "frequence"), ["tva", "frequence"]);
  assert.deepEqual(champsParDefaut({ ...tva, tva: "effective", frequenceTva: "semestrielle" }, ex).filter((x) => x === "tva" || x === "frequence"), ["frequence"]);
});

test("indépendant : aucune mention liée à un champ absent pour une raison individuelle (C3)", () => {
  const ri: HonorairesInput = { ...base, entite: "ri", services: [...SERVICES_PAR_ENTITE.ri] };
  const d = champsParDefaut(ri, { ...DEF, entite: "ri" });
  assert.ok(!d.includes("cadre") && !d.includes("cantons"), d.join(","));
  const m = loadNamespace("fr", "outils") as OutilsMessages;
  const t = resumeHonoraires({ ...ri, parDefaut: d }, estimerHonoraires(ri), m.honoraires, (n) => formatChf("fr", n));
  assert.ok(!t.includes(m.honoraires.resumeUnCanton) && !t.includes(m.honoraires.creationHors), t);
});

test("aucune formulation de réponse du visiteur dans les textes des outils, cinq langues", () => {
  for (const l of LOCALES) {
    const txt = readFileSync(join(import.meta.dirname, "..", "..", "src", "i18n", l, "outils.json"), "utf8");
    assert.doesNotMatch(txt, /vous avez indiqué|votre réponse|déclaré|you (have )?(indicated|stated|declared)|your answer|Je confirme|valeur d.exemple|example value/i, l);
  }
});

/* Fable v2 (25.12) : au-delà de 200 écritures, d'un compte ou avec une carte, les suppléments publiés de la grille
   (comptabilite.suivi_simple.depassement) sont comptés dans le total, montants lus dans tarifs.json. Fable score7 : dits
   comme sur la grille, fermes ; seul le total est « estimation indicative ». */
test("suppléments publiés : lus dans la grille, par tranche entamée et par compte ou carte, ouverture une fois", () => {
  const dep = data.tarifs.find((t: { id: string }) => t.id === "comptabilite.suivi_simple")!.depassement as string;
  assert.ok(dep.includes(`chaque tranche de 1’000 écritures en plus coûte CHF ${PRIX_TRANCHE_N}, même entamée`), dep);
  assert.ok(dep.includes(`chaque compte bancaire ou carte en plus CHF ${PRIX_COMPTE_N} par an`), dep);
  assert.deepEqual([TRANCHE_ECRITURES_N, PRIX_TRANCHE_N, PRIX_COMPTE_N], [1000, 500, 300]);
  const sup = (x: Partial<HonorairesInput>, s: "supplementEcritures" | "supplementComptes") =>
    estimerHonoraires({ ...base, services: ["comptabilite"], pieces: 192, ...x }).lignes.filter((l) => l.service === s).reduce((a, l) => a + l.min, 0);
  for (const [n, t] of [[199, 0], [200, 0], [201, 1], [1200, 1], [1201, 2], [2200, 2], [10_200, 10]] as const) assert.equal(sup({ pieces: n }, "supplementEcritures"), t * 500, String(n));
  for (const [comptes, cartes, k] of [[1, 0, 0], [1, 1, 1], [2, 0, 1], [3, 2, 4]] as const) assert.equal(sup({ comptes, cartes }, "supplementComptes"), k * 300, `${comptes}/${cartes}`);
  const r = estimerHonoraires({ ...base, services: ["comptabilite"], pieces: 1201, comptes: 2, cartes: 1 });
  assert.equal(r.lignes.filter((l) => l.service === "ouverture").length, 1);
  assert.deepEqual(r.annuel, { min: 1000 + 600, max: 1600 });
  assert.deepEqual(r.mensuel, { min: 149, max: null });
  for (const l of LOCALES) {
    const h = (loadNamespace(l, "outils") as OutilsMessages).honoraires;
    const t = resumeHonoraires({ ...base, services: ["comptabilite"], pieces: 1201, comptes: 2, cartes: 1 }, r, h, (n) => formatChf(l, n));
    assert.ok(t.includes(h.resumeIndicatif), `${l} : ${t}`);
    for (const k of ["prixTranche", "tranche", "prixCompte", "ecritures"]) assert.ok(h.noteVolume.includes(`{${k}}`), `${l} : noteVolume sans {${k}}`);
    assert.doesNotMatch(h.noteVolume + h.comptesAide + h.cartesAide, /\d{3}/, `${l} : montant écrit en dur dans le texte`);
    const supplements = [h.noteVolume, h.comptesAide, h.cartesAide, h.limitesListe.volume, h.postes.supplementEcritures, h.postes.supplementComptes].join(" ");
    assert.doesNotMatch(supplements, /indicati|Richtwert|orientativ|indication/i, `${l} : supplément publié dit indicatif`);
  }
});

/* Fable score7 : à l'écran, le visiteur lit « votre estimation » ; « estimation du visiteur » reste réservé au résumé
   transmis ou copié, et l'aperçu porte un titre neutre. */
test("libellés : votre estimation à l'écran, estimation du visiteur pour le résumé transmis", () => {
  for (const l of LOCALES) {
    const m = loadNamespace(l, "outils") as OutilsMessages;
    const c = m.commun;
    assert.ok(c.votreEstimation && c.estimationVisiteur && c.apercuResume, l);
    assert.notEqual(c.votreEstimation, c.estimationVisiteur, l);
    assert.ok(m.honoraires.synthese.startsWith(c.votreEstimation), `${l} : synthèse affichée sans « votre estimation »`);
  }
});

/* Rev30 : compte en monnaie étrangère, carte et salaires : la comptabilité est sur devis, le supplément par compte ou
   carte n'entre pas dans le total et l'aide du champ le dit ; sans devise, il y entre et l'aide le dit aussi. */
test("supplément par compte ou carte : dit compté dans le total seulement s'il y entre", () => {
  const avec = (devise: boolean) => estimerHonoraires({ ...base, services: ["comptabilite", "salaires"], salaries: 2, comptes: 1, cartes: 1, devise });
  const d = avec(true), c = avec(false);
  assert.ok(d.compteDevise && d.surDevis.includes("comptabilite"));
  assert.equal(d.lignes.some((l) => l.service === "supplementComptes"), false);
  assert.equal(supplementsDansTotal(d), false);
  assert.ok(c.lignes.some((l) => l.service === "supplementComptes" && l.min === PRIX_COMPTE_N));
  assert.equal(supplementsDansTotal(c), true);
  /* Toute combinaison : le supplément par compte n'existe que si le total compte la comptabilité. */
  for (const devise of [false, true]) for (const comptes of [1, 2, 3]) for (const cartes of [0, 1, 2]) for (const pieces of [192, 201, 2000]) {
    const r = estimerHonoraires({ ...base, services: ["comptabilite", "salaires", "tva"], salaries: 1, comptes, cartes, pieces, devise });
    if (r.lignes.some((l) => l.service === "supplementComptes" || l.service === "supplementEcritures")) assert.ok(supplementsDansTotal(r), `${devise}/${comptes}/${cartes}/${pieces}`);
    assert.equal(supplementsDansTotal(r), !devise, `${devise}/${comptes}/${cartes}/${pieces}`);
  }
  for (const l of LOCALES) {
    const h = (loadNamespace(l, "outils") as OutilsMessages).honoraires;
    assert.ok(h.supplementDansTotal && h.supplementHorsTotal && h.supplementDansTotal !== h.supplementHorsTotal, l);
    /* L'aide de base ne dit pas d'elle-même que le montant est compté : la phrase dépend du cas. */
    assert.ok(!h.comptesAide.includes(h.supplementDansTotal) && !h.cartesAide.includes(h.supplementDansTotal), l);
  }
});
