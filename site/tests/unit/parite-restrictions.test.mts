// Passe 11 (24.12.2026) : restrictions des forfaits identiques sur la page, l'Offer JSON-LD, /llms.txt et ai-profile ;
// inLanguage porté par la WebPage, jamais par le Service.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadAll } from "../../src/lib/content.ts";
import { depassementTarif, descriptionOffre, HEURES_REVISEUR, JOURS_PAIE, MOIS_DERNIERES_PIECES, PRIX_COMPTE, PRIX_TRANCHE, SEMAINES_COMPTES, restrictionsTarif, serviceLd, TARIF_RESTREINT, VARIABLES_FICHE } from "../../src/lib/jsonld-pages.ts";
import { LOCALES } from "../../src/lib/site.ts";
import { loadNamespace } from "../../src/lib/i18n.ts";
import { ENVOIS_MOIS, tarif } from "../../src/lib/tarifs.ts";

test("limites extraites de tarifs.json : éléments variables, délai des dernières pièces, assureur, décomptes mensuels", () => {
  assert.ok(tarif("salaires.par_collaborateur").inclus.some((x) => x.includes(`Jusqu'à ${VARIABLES_FICHE} éléments variables par fiche`)));
  assert.ok(tarif("salaires.par_collaborateur").inclus.some((x) => x.includes("1 assureur par branche")));
  assert.ok(tarif("comptabilite.suivi_simple").prealables.some((x) => x.includes("forme numérique") ));
  assert.ok(tarif("comptabilite.suivi_simple").prealables.some((x) => x.includes(`au plus tard ${MOIS_DERNIERES_PIECES} mois après la clôture`)));
  assert.ok(tarif("comptabilite.suivi_simple").exclus.includes("Saisie de pièces remises sur papier"));
  assert.ok(tarif("tva.decomptes").exclus.includes("Décomptes mensuels"));
  assert.match(tarif("tva.decomptes").depassement, /tarif horaire après préavis/);
  assert.match(tarif("domiciliation.siege").depassement, new RegExp(`Au-delà de ${ENVOIS_MOIS} envois par mois`));
});

test("restrictions : chaque langue porte les limites chiffrées de tarifs.json", () => {
  for (const l of LOCALES) {
    assert.ok(restrictionsTarif(l, "comptabilite.suivi_simple")!.includes(MOIS_DERNIERES_PIECES), l);
    assert.ok(restrictionsTarif(l, "salaires.par_collaborateur")!.includes(VARIABLES_FICHE), l);
    assert.ok(restrictionsTarif(l, "domiciliation.siege")!.includes(String(ENVOIS_MOIS)), l);
    assert.ok(restrictionsTarif(l, "tva.decomptes")!.length > 10, l);
    for (const id of Object.values(TARIF_RESTREINT)) assert.doesNotMatch(restrictionsTarif(l, id)!, /\{\w+\}/, `${l} ${id} : gabarit non rempli`);
  }
  const fr = (id: string) => restrictionsTarif("fr", id)!;
  assert.match(fr("comptabilite.suivi_simple"), /forme numérique/);
  assert.match(fr("comptabilite.suivi_simple"), /papier/);
  assert.match(fr("salaires.par_collaborateur"), /un assureur par branche/);
  assert.match(fr("tva.decomptes"), /^Décomptes mensuels au tarif horaire, après préavis/);
  assert.match(fr("domiciliation.siege"), /intermédiation financière, crypto-actifs ni structure opaque/);
});

test("JSON-LD Service : inLanguage sur la WebPage, offre avec condition puis restrictions", () => {
  const items = loadAll().filter((i) => i.indexable && i.id in TARIF_RESTREINT);
  assert.ok(items.length >= 6);
  for (const item of items) {
    const ld = serviceLd(item, "x", { min: 1, dès: true, unite: "u", condition: "Condition." }) as Record<string, unknown>;
    assert.equal("inLanguage" in ld, false, `${item.path} : inLanguage sur Service`);
    const page = ld.mainEntityOfPage as { "@type": string; inLanguage: string; url: string };
    assert.equal(page["@type"], "WebPage");
    assert.ok(page.inLanguage.startsWith(item.locale), item.path);
    const description = (ld.offers as { description: string }).description;
    const attendu = restrictionsTarif(item.locale, TARIF_RESTREINT[item.id]!)!;
    assert.equal(description, `Condition. ${attendu}`, item.path);
    assert.equal(descriptionOffre(item.locale, item.id, "Condition."), description);
  }
});

test("ai-profile fr/en/de : HT sur chaque ligne de prix, limites des forfaits présentes", () => {
  for (const l of ["fr", "en", "de"] as const) {
    const md = readFileSync(join(import.meta.dirname, `../../content/${l}/ai-profile.md`), "utf8");
    assert.doesNotMatch(md, /\{\{tarif:[a-z._]+\.prix\}\}/, `${l} : jeton .prix sans HT`);
    const lignes = md.split("\n").filter((x) => /^- .*\{\{tarif:[a-z._]+\.affichage\}\}/.test(x));
    assert.ok(lignes.length >= 7, l);
    assert.ok(md.includes(`${MOIS_DERNIERES_PIECES} `) && md.includes(`${VARIABLES_FICHE} `), l);
    assert.ok(md.includes("{{tarif:domiciliation.siege.envois_mois}}"), `${l} : envois de la domiciliation`);
  }
  const fr = readFileSync(join(import.meta.dirname, "../../content/fr/ai-profile.md"), "utf8");
  for (const s of ["forme numérique", "papier", "éléments variables par fiche", "un assureur par branche", "décomptes mensuels au tarif horaire", "intermédiation financière"])
    assert.ok(fr.includes(s), `ai-profile fr : « ${s} » absent`);
});

test("revue codex du 24.12 : délais et suppléments publiés sur toutes les surfaces, tranche rattachée à l'exercice", () => {
  assert.equal(SEMAINES_COMPTES, "6"); assert.equal(PRIX_TRANCHE, "500"); assert.equal(PRIX_COMPTE, "300"); assert.equal(JOURS_PAIE, "3");
  for (const l of LOCALES) {
    const c = restrictionsTarif(l, "comptabilite.suivi_simple")!;
    for (const v of [SEMAINES_COMPTES, `CHF\u00a0${PRIX_TRANCHE}`, `CHF\u00a0${PRIX_COMPTE}`]) assert.ok(c.includes(v), `${l} : ${v}`);
    assert.ok(restrictionsTarif(l, "salaires.par_collaborateur")!.includes(JOURS_PAIE), l);
  }
  /* Passe 13 : les suppléments ont une seule formulation, le texte de dépassement de tarifs.json, et le profil IA la
     reprend par jeton (plus de phrase propre au profil). */
  for (const l of ["fr", "en", "de"]) {
    const ai = readFileSync(join("content", l, "ai-profile.md"), "utf8");
    assert.ok(ai.includes("{{tarif:comptabilite.suivi_simple.depassement}}"), `ai-profile ${l} : conditions de dépassement absentes`);
    assert.doesNotMatch(ai, /CHF \d+ (pour cet exercice|for that year|für dieses Geschäftsjahr)/, `ai-profile ${l} : ancienne formulation des suppléments`);
    assert.ok(ai.includes(`${SEMAINES_COMPTES} `), `ai-profile ${l} : ${SEMAINES_COMPTES}`);
  }
});

/* Passe 13 (notations du 25.12) : une seule formulation des suppléments, et les conditions publiées sur une seule
   surface (2 h du réviseur, un canton par employeur, indemnités journalières maladie) reprises par les restrictions,
   donc par la grille, l'Offer JSON-LD, /llms.txt et le calculateur. */
test("suppléments : texte de dépassement de tarifs.json, à la fin des restrictions, dans chaque langue", () => {
  assert.equal(HEURES_REVISEUR, "2");
  for (const l of LOCALES) {
    const dep = depassementTarif(l, "comptabilite.suivi_simple"), complet = restrictionsTarif(l, "comptabilite.suivi_simple")!, cellule = restrictionsTarif(l, "comptabilite.suivi_simple", false)!;
    assert.ok(complet.endsWith(` ${dep}`), `${l} : restrictions sans le texte de dépassement`);
    assert.equal(complet, `${cellule} ${dep}`, l);
    assert.ok(!cellule.includes(`CHF\u00a0${PRIX_TRANCHE}`) && !cellule.includes(`CHF\u00a0${PRIX_COMPTE}`), `${l} : supplément en double dans la cellule`);
    assert.equal(complet.split(`CHF\u00a0${PRIX_TRANCHE}`).length, 2, `${l} : supplément par tranche cité deux fois`);
    assert.doesNotMatch(complet, /indicati/i, `${l} : « indicatif » réservé au total du calculateur`);
  }
  assert.match(depassementTarif("fr", "comptabilite.suivi_simple"), /^Au-delà de 300 écritures par an ou d’un compte bancaire, l’offre écrite fixe le prix mensuel selon le volume\. Si l’exercice dépasse ensuite le volume convenu, chaque tranche de 1’000 écritures en plus coûte CHF\u00a0500, même entamée, et chaque compte bancaire ou carte en plus CHF\u00a0300 par an\./);
});

test("conditions d'une seule surface : reprises dans les restrictions de chaque langue", () => {
  for (const l of LOCALES) {
    const ui = loadNamespace(l, "ui") as { offer: Record<string, string> };
    assert.ok(restrictionsTarif(l, "comptabilite.suivi_simple")!.includes(` ${HEURES_REVISEUR} `), `${l} : heures du réviseur`);
    assert.equal(restrictionsTarif(l, "salaires.impot_source"), ui.offer.sourceCanton, `${l} : un canton par employeur`);
    assert.match(restrictionsTarif(l, "salaires.par_collaborateur")!, /LPP|BVG/, `${l} : branches des décomptes sociaux`);
  }
  const fr = (id: string) => restrictionsTarif("fr", id)!;
  assert.match(fr("comptabilite.suivi_simple"), /questions du réviseur, jusqu’à 2 heures par an/);
  assert.match(fr("salaires.par_collaborateur"), /indemnités journalières maladie/);
  assert.equal(fr("salaires.impot_source"), "Un canton par employeur compris.");
  const service = readFileSync(join(import.meta.dirname, "../../content/fr/service-comptabilite.md"), "utf8");
  assert.ok(service.includes("Réponses aux questions du réviseur, jusqu'à 2 heures par an"), "page comptabilité : formulation du réviseur changée sans la grille");
  const salaires = readFileSync(join(import.meta.dirname, "../../content/fr/service-salaires.md"), "utf8");
  assert.ok(salaires.includes("indemnités journalières maladie"), "page salaires : indemnités journalières maladie absentes");
});

/* Passe 13 : la FAQ des salaires cite les chiffres 2027 ; chaque fait cité a sa source officielle dans la liste des
   sources de la page, à l'URL du registre des faits (aucune URL écrite à la main). */
test("salaires : sources de la FAQ = sources des faits cités, dans chaque langue", async () => {
  const faits = (JSON.parse(readFileSync(join(import.meta.dirname, "../../src/data/facts.json"), "utf8")) as { faits: { id: string; source_url?: string }[] }).faits;
  const source = new Map(faits.map((f) => [f.id, f.source_url]));
  for (const l of LOCALES) {
    const md = readFileSync(join(import.meta.dirname, `../../content/${l}/service-salaires.md`), "utf8");
    const tete = md.split(/^---$/m)[1]!, faq = tete.split(/^faq:$/m)[1]!.split(/^\w/m)[0]!;
    const urls = [...tete.matchAll(/url: "([^"]+)"/g)].map((m) => m[1]);
    const cites = new Set([...faq.matchAll(/\{\{fact:([a-z0-9_.]+)/g)].map((m) => m[1]!));
    assert.ok(cites.has("lpp.seuil_entree_2027") && cites.has("ge.salaire_minimum_2027"), `${l} : chiffres 2027`);
    for (const id of cites) assert.ok(urls.includes(source.get(id)), `${l} : source de ${id} absente`);
    for (const u of urls) assert.ok([...cites].some((id) => source.get(id) === u), `${l} : source ${u} hors registre des faits cités`);
  }
});
