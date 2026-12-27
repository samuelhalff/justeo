// Faits ({{fact:…}}) hors français : chaque page non française affiche la version localisée, jamais l'affichage français.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import tarifsEnJson from "../../src/data/tarifs-i18n/en.json" with { type: "json" };
import { loadAll } from "../../src/lib/content.ts";
import { ECRITURES_REFERENCE_AN, ENVOIS_MOIS, FONDATEURS_MAX } from "../../src/lib/tarifs.ts";
import { LOCALES } from "../../src/lib/site.ts";
import { faitFr, faitLocalise, resoudre } from "../../src/lib/jetons.ts";

const MOTS_FR = /\b(?:le|la|les|des|du|de|au|aux|et|ou|qui|que|dès|jusqu|selon|année|mois|jours?|heures?|par|pour|avec|sans|après|avant|al\.|let\.|ch\.)\b/i;
const sansBalises = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&#39;|&rsquo;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");

test("pages non françaises : aucun affichage français d'un fait qui a une version localisée", () => {
  for (const item of loadAll()) {
    if (item.locale === "fr") continue;
    const source = readFileSync(item.file, "utf8");
    const rendu = sansBalises([item.html, item.htmlAfter, ...item.faq.flatMap((f) => [f.q, f.a])].join(" "));
    for (const m of source.matchAll(/\{\{fact:([a-z0-9_.-]+)(?:\|([a-z]+))?\}\}/gi)) {
      const id = m[1]!, mode = (m[2] ?? "display") as "display" | "ref" | "source";
      if (mode === "source") continue;
      const fr = mode === "ref" ? faitFr(id)?.law_ref : faitFr(id)?.display;
      const loc = faitLocalise(id, item.locale)?.[mode];
      assert.ok(loc, `${item.file} : ${id}|${mode} sans version ${item.locale}`);
      if (fr && fr !== loc && MOTS_FR.test(fr)) assert.ok(!rendu.includes(fr), `${item.file} : affichage français de ${id}|${mode} : « ${fr} »`);
    }
  }
});

test("résolution : fait localisé, fait manquant refusé, lien vers une langue absente → anglais avec mention", () => {
  const e: string[] = [];
  assert.equal(resoudre("{{fact:inexistant.x}}", "es", e), "{{fact:inexistant.x}}");
  assert.ok(e.some((x) => x.includes("fait inconnu")));
  const e2: string[] = [];
  const out = resoudre("[guía](/fr/guides/premier-employe/)", "es", e2);
  assert.deepEqual(e2, []);
  assert.equal(out, "[guía](/en/guides/first-employee/) (en inglés)");
  assert.equal(resoudre("[x](/fr/contact/)", "pt", []), "[x](/pt/contacto/)");
});

test("tarifs : textes delai/depassement traduits hors français, jamais le texte français", () => {
  const tarifs = (JSON.parse(readFileSync(new URL("../../src/data/tarifs.json", import.meta.url), "utf8")) as { tarifs: Record<string, unknown>[] }).tarifs;
  for (const t of tarifs) for (const champ of ["delai", "depassement"]) for (const l of ["en", "de", "es", "pt"] as const) {
    const e: string[] = [];
    const r = resoudre(`{{tarif:${String(t.id)}.${champ}}}`, l, e);
    assert.deepEqual(e, [], `${String(t.id)}.${champ} ${l}`);
    const attendu = (JSON.parse(readFileSync(new URL(`../../src/data/tarifs-i18n/${l}.json`, import.meta.url), "utf8")) as Record<string, Record<string, { texte: string }>>)[String(t.id)]?.[champ]?.texte;
    assert.ok(attendu && attendu.trim(), `${String(t.id)}.${champ} ${l} : traduction vide`);
    assert.equal(r, attendu, `${String(t.id)}.${champ} ${l} : pas la traduction de cette langue`);
    assert.notEqual(r, t[champ], `${String(t.id)}.${champ} ${l} : texte français`);
  }
  /* Cas négatifs : traduction périmée (source française différente) et traduction vide → erreur de build. */
  const tr = (tarifsEnJson as unknown as Record<string, Record<string, { fr: string; texte: string }>>)["comptabilite.suivi_simple"]!.delai!;
  const sauve = { ...tr };
  try {
    tr.fr = "texte français d'avant";
    const e1: string[] = []; resoudre("{{tarif:comptabilite.suivi_simple.delai}}", "en", e1);
    assert.ok(e1.some((x) => x.includes("périmée")), "traduction périmée acceptée");
    tr.fr = sauve.fr; tr.texte = "  ";
    const e2: string[] = []; resoudre("{{tarif:comptabilite.suivi_simple.delai}}", "en", e2);
    assert.ok(e2.some((x) => x.includes("vide")), "traduction vide acceptée");
  } finally { Object.assign(tr, sauve); }
  const e: string[] = [];
  resoudre("{{tarif:comptabilite.suivi_simple.libelle}}", "en", e);
  assert.ok(e.some((x) => x.includes("sans traduction")), "champ texte non traduit accepté");
  for (const item of loadAll()) {
    if (item.locale === "fr") continue;
    const rendu = sansBalises([item.html, item.htmlAfter].join(" "));
    for (const t of tarifs) for (const champ of ["delai", "depassement"]) {
      const fr = String(t[champ]).replace(/'/g, "'");
      assert.ok(!rendu.includes(fr.slice(0, 60)), `${item.file} : texte français de ${String(t.id)}.${champ}`);
    }
  }
});

test("seuil comptable inclusif et apport en espèces dans les introductions", () => {
  const pages = loadAll();
  for (const [l, seuil, egalite, apport] of [
    ["fr", "atteint", "À exactement", "En cas d’apport en espèces"],
    ["en", "was at least", "at exactly", "If you contribute cash only"],
    ["de", "mindestens", "Bei genau", "Bei einer reinen Bareinlage"],
  ] as const) {
    const guide = pages.find((p) => p.locale === l && p.id === "guide-obligations-comptables-pme")!;
    assert.ok(guide.description.includes(seuil), guide.description);
    assert.ok(guide.html.includes(egalite), guide.file);
    assert.doesNotMatch(readFileSync(guide.file, "utf8"), /(?:supérieur à|dépasse|exceed(?:ed|s)|mehr als) \{\{fact:co\.compta_seuil\}\}/i);
    const creation = pages.find((p) => p.locale === l && p.id === "guide-creer-sarl-geneve")!;
    assert.ok(creation.html.split("<h2")[0]!.includes(apport), creation.file);
  }
});

test("guide Sàrl : capital, frais officiels et frais variables dans un tableau avant le premier titre (constat 11)", () => {
  const pages = loadAll();
  for (const [l, postes] of [
    ["fr", ["Capital à verser", "Frais officiels", "Frais variables"]],
    ["en", ["Capital to pay in", "Official costs", "Variable costs"]],
    ["de", ["Einzuzahlendes Stammkapital", "Amtliche Kosten", "Variable Kosten"]],
  ] as const) {
    const guide = pages.find((p) => p.locale === l && p.id === "guide-creer-sarl-geneve")!;
    const intro = guide.html.split("<h2")[0]!;
    const lignes = [...(intro.match(/<tbody>([\s\S]*?)<\/tbody>/)?.[1] ?? "").matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => m[1]!);
    assert.equal(lignes.length, 3, guide.file);
    postes.forEach((poste, i) => assert.ok(lignes[i]!.includes(poste), `${guide.file} : ${poste}`));
    assert.doesNotMatch(intro, /\{\{|\}\}/, guide.file);
    /* Le tableau détaillé reste plus bas. */
    assert.ok((guide.html.match(/<table/g) ?? []).length >= 3, guide.file);
  }
});

test("prestations : délai TVA dès l'assujettissement, fiscalité au tarif senior, forfaits HT", () => {
  const debut = { fr: "dès le début de l’assujettissement", en: "of the start of VAT liability", de: "ab Beginn der Steuerpflicht", es: "desde el inicio de la obligación tributaria", pt: "a contar do início da sujeição ao IVA" };
  for (const page of loadAll()) {
    if (page.id === "service-tva") {
      const texte = page.faq.find((f) => f.a.includes(resoudre("{{fact:tva.annonce_delai}}", page.locale, [])))?.a;
      assert.ok(texte && texte.includes(debut[page.locale]), page.file);
      assert.ok(texte.includes(resoudre("{{fact:tva.fin_liberation_existante}}", page.locale, [])), page.file);
      assert.ok(texte.includes(resoudre("{{fact:tva.seuil_debut_mois}}", page.locale, [])), page.file);
    }
    if (page.id === "service-impots-particuliers") {
      assert.match(page.html, /#g-taux-horaires">[^<]*s[eé]nior/i);
      assert.doesNotMatch(readFileSync(page.file, "utf8"), /\{\{tarif:taux\.comptable\./);
    }
    if (page.id === "service-startups") {
      const blocs = page.html.split("<h2").filter((b) => b.includes("CHF"));
      assert.equal(blocs.length, 3, page.file);
      for (const b of blocs) assert.equal(b.match(/\bHT\b|hors TVA|excl\. VAT|exclude VAT|exkl\. MWST|sin IVA|IVA no incluido|sem IVA/gi)?.length, 1, page.file);
    }
  }
});

test("limites des forfaits identiques dans les textes du registre et leurs traductions", () => {
  for (const [id, limite] of [
    ["comptabilite.suivi_simple.volume", ECRITURES_REFERENCE_AN],
    ["comptabilite.suivi_simple.depassement", ECRITURES_REFERENCE_AN],
    ["domiciliation.siege.depassement", ENVOIS_MOIS],
    ["creation.sarl.fondateurs", FONDATEURS_MAX],
    ["creation.sarl.depassement", FONDATEURS_MAX],
    ["creation.sa.depassement", FONDATEURS_MAX],
  ] as const) for (const l of LOCALES) {
    const erreurs: string[] = [];
    const texte = resoudre(`{{tarif:${id}}}`, l, erreurs);
    assert.deepEqual(erreurs, []);
    assert.equal(texte.match(/\d+/)?.[0], String(limite), `${l} ${id}`);
  }
});

test("premier emploi : couverture, prime professionnelle et retenues au centime", () => {
  const employeur = {
    fr: "La prime des accidents professionnels est à la charge de l’employeur",
    en: "The premium for occupational accidents is borne by the employer",
    de: "Die Prämie für Berufsunfälle trägt der Arbeitgeber",
  };
  const debut = faitFr("laa.debut_couverture");
  assert.equal(debut?.status, "VERIFIED");
  assert.match(debut?.law_ref ?? "", /^art\. 3 al\. 1 LAA/);
  const salaire = Number(faitFr("exemple.salaire_ge")?.value);
  const pages = loadAll();
  for (const l of ["fr", "en", "de"] as const) {
    const page = pages.find(p => p.locale === l && p.id === "guide-premier-employe")!;
    const source = readFileSync(page.file, "utf8");
    assert.ok(source.includes(employeur[l]), page.file);
    assert.ok(source.includes("{{fact:laa.debut_couverture|ref}}"), page.file);
    for (const [id, taux] of [["avs", "avs.taux_part_salarie"], ["ac", "ac.taux_part"], ["amat", "ge.amat_taux_part"]] as const) {
      const cle = "exemple.retenue_" + id;
      const ligne = source.split("\n").find(x => x.includes("{{fact:" + cle + "}}"));
      const annee = ligne?.match(/@(\d{4})\}\}/)?.[1];
      assert.ok(annee && ligne?.includes("{{fact:" + taux + "@" + annee + "}}"), page.file);
      const part = Number(String(faitFr(taux, annee + "-01-01")?.value).replace(",", "."));
      assert.ok(salaire > 0 && part > 0);
      const montant = (salaire * part / 100).toFixed(2);
      assert.equal(faitFr(cle)?.value, montant);
      assert.equal(resoudre("{{fact:" + cle + "}}", l, []), "CHF " + montant, page.file);
    }
  }
});

test("forfaits de création : capital souscrit et versement minimal figurent ensemble", () => {
  for (const page of loadAll()) {
    if (!["service-startups", "service-creation-entreprise", "outil-cout-creation-societe"].includes(page.id)) continue;
    const corps = readFileSync(page.file, "utf8").split("\n---\n").at(-1)!;
    assert.ok(corps.split("\n").some(ligne => ligne.includes("{{fact:co.sa_capital_min}}") &&
      ligne.includes("{{fact:co.sa_liberation_montant}}") && !ligne.includes("|ref}}")), page.file);
  }
});

test("domiciliation : restriction d'activité de la grille dite sur la page, dans les 5 langues (constat 7)", async () => {
  const { TARIFS } = await import("../../src/lib/tarifs.ts");
  const domi = TARIFS.find((x: { id: string }) => x.id === "domiciliation.siege")!;
  assert.ok(domi.prealables.some((x: string) => /crypto/i.test(x)), "condition absente de la grille");
  for (const page of loadAll().filter((x) => x.id === "service-domiciliation")) {
    assert.match(page.html, /[ck]rypto|cripto/i, page.file);
    assert.equal(page.dateModified ?? "2026-12-23", "2026-12-23", page.file);
  }
});
