// Étude « secteur fiduciaire suisse en chiffres » : jeu de données régénéré à l'identique depuis les extraits bruts de
// l'OFS (leçon GEO-42), chaque fait chiffré etude.* égal au calcul refait sur ce jeu de données (aucun chiffre saisi
// à la main ne peut diverger de la source), graphiques et JSON-LD Dataset limités à la page de l'étude.
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import facts from "../../src/data/facts.json" with { type: "json" };
import yaml from "js-yaml";
import { dateLongue } from "../../src/lib/jetons.ts";
import { loadAll } from "../../src/lib/content.ts";
import { CSV_CHEMIN, datasetLd, ETUDE_ID } from "../../src/lib/jsonld-etude.ts";

type Generateur = { construire: (dossier?: string) => unknown; versCsv: (j: unknown) => string; versJson: (j: unknown) => string; SORTIE_CSV: string; SORTIE_JSON: string };
const { construire, SORTIE_CSV, SORTIE_JSON, versCsv, versJson } = (await import(join(import.meta.dirname, "../../../scripts/etude-fiduciaire.mjs"))) as Generateur;
const jeu = construire() as { series: Record<string, { points: [number, number][] }>; sources: Record<string, { url: string; etat: string }> };
// Références attendues indépendantes des fichiers générés et du registre des faits.
const tables = { statent: "px-x-0602010000_105", udemo: "px-x-0602030000_202", faillites: "T 06.02.03.12" };
const px = (id: string) => `https://www.pxweb.bfs.admin.ch/pxweb/fr/${id}/-/${id}.px/`;
const urls = { statent: px(tables.statent), udemo: px(tables.udemo), faillites: "https://www.bfs.admin.ch/asset/fr/36588847" };
const sourceDe = (id: string) => id.includes("faillites_") ? "faillites" : id.includes("div69_") ? "udemo" : "statent";
const v = (id: string, a: number) => {
  const p = jeu.series[id]?.points.find((x) => x[0] === a);
  assert.ok(p, `série ${id} ${a} absente`);
  return p[1];
};
const pct = (x: number) => (Math.round(x * 10) / 10).toFixed(1);
const evol = (id: string, a: number, b: number) => pct(100 * (v(id, b) / v(id, a) - 1));

test("jeu de données et CSV publiés identiques à la régénération depuis data/ofs", () => {
  assert.equal(readFileSync(SORTIE_JSON, "utf8"), versJson(jeu), "site/src/data/etude-fiduciaire.json périmé : node scripts/etude-fiduciaire.mjs");
  assert.equal(readFileSync(SORTIE_CSV, "utf8"), versCsv(jeu), "CSV périmé : node scripts/etude-fiduciaire.mjs");
});

test("chaque fait chiffré etude.* égale le calcul refait sur le jeu de données", () => {
  const F = "statent.fiduciaire", T = "statent.total";
  const attendus: Record<string, string> = {
    "etude.fid_unites_ch_2024": String(v(`${F}.unites.ch`, 2024)),
    "etude.fid_unites_ch_2014": String(v(`${F}.unites.ch`, 2014)),
    "etude.fid_emplois_ch_2024": String(v(`${F}.emplois.ch`, 2024)),
    "etude.fid_emplois_ch_2014": String(v(`${F}.emplois.ch`, 2014)),
    "etude.fid_ept_ch_2024": String(v(`${F}.ept.ch`, 2024)),
    "etude.fid_part_unites_ch_2024": pct((100 * v(`${F}.unites.ch`, 2024)) / v(`${T}.unites.ch`, 2024)),
    "etude.fid_evol_emplois_ch_2014_2024": evol(`${F}.emplois.ch`, 2014, 2024),
    "etude.total_evol_emplois_ch_2014_2024": evol(`${T}.emplois.ch`, 2014, 2024),
    "etude.fid_evol_unites_ch_2014_2024": evol(`${F}.unites.ch`, 2014, 2024),
    "etude.total_evol_unites_ch_2014_2024": evol(`${T}.unites.ch`, 2014, 2024),
    "etude.fid_part_femmes_ch_2024": pct((100 * v(`${F}.emplois_femmes.ch`, 2024)) / v(`${F}.emplois.ch`, 2024)),
    "etude.fid_emplois_par_unite_ch_2024": pct(v(`${F}.emplois.ch`, 2024) / v(`${F}.unites.ch`, 2024)),
    "etude.fid_emplois_par_unite_ch_2014": pct(v(`${F}.emplois.ch`, 2014) / v(`${F}.unites.ch`, 2014)),
    "etude.div69_entreprises_2024": String(v("udemo.division69.entreprises_actives.ch", 2024)),
    "etude.div69_part_un_emploi_2024": pct((100 * v("udemo.division69.entreprises_1_emploi.ch", 2024)) / v("udemo.division69.entreprises_actives.ch", 2024)),
    "etude.div69_creations_2024": String(v("udemo.division69.creations.ch", 2024)),
    "etude.faillites_entreprises_2025": String(v("faillites.entreprises.ch", 2025)),
    "etude.faillites_entreprises_2024": String(v("faillites.entreprises.ch", 2024)),
    "etude.faillites_entreprises_2020": String(v("faillites.entreprises.ch", 2020)),
    "etude.faillites_hausse_2025": evol("faillites.entreprises.ch", 2024, 2025),
  };
  for (const z of ["ge", "vd"]) {
    attendus[`etude.fid_unites_${z}_2024`] = String(v(`${F}.unites.${z}`, 2024));
    attendus[`etude.fid_emplois_${z}_2024`] = String(v(`${F}.emplois.${z}`, 2024));
    attendus[`etude.fid_ept_${z}_2024`] = String(v(`${F}.ept.${z}`, 2024));
    attendus[`etude.fid_evol_emplois_${z}_2014_2024`] = evol(`${F}.emplois.${z}`, 2014, 2024);
    attendus[`etude.fid_emplois_par_unite_${z}_2024`] = pct(v(`${F}.emplois.${z}`, 2024) / v(`${F}.unites.${z}`, 2024));
  }
  /* « Point bas de la série en 2020 » : 2020 doit être l'année du minimum. */
  const pts = jeu.series["faillites.entreprises.ch"]!.points;
  assert.deepEqual(pts.reduce((m, x) => (x[1] < m[1] ? x : m)), [2020, v("faillites.entreprises.ch", 2020)], "le minimum des faillites n'est plus en 2020");
  /* Le taux publié par l'OFS dans son communiqué (61,2 %) confirme le calcul. */
  assert.equal(attendus["etude.faillites_hausse_2025"], "61.2");
  const etude = (facts as { faits: { id: string; value: string; display: string; unit: string; source_url: string; status: string; law_ref: string }[] }).faits.filter((f) => f.id.startsWith("etude."));
  const chiffres = etude.filter((f) => f.unit !== "texte");
  assert.deepEqual(chiffres.map((f) => f.id).sort(), Object.keys(attendus).sort(), "fait etude.* chiffré sans contrôle (ou contrôle sans fait)");
  for (const l of ["fr", "en", "de"] as const) {
    const loc: Record<string, { display: string; ref: string }> = l === "fr"
      ? Object.fromEntries(etude.map((f) => [f.id, { display: f.display, ref: f.law_ref }]))
      : JSON.parse(readFileSync(join(import.meta.dirname, `../../src/data/facts-i18n/${l}.json`), "utf8"));
    for (const f of chiffres) {
      const d = loc[f.id];
      assert.ok(d, `${l} : ${f.id} sans traduction`);
      const valeur = attendus[f.id]!;
      const unite = /_(part|evol|hausse)_/.test(f.id) ? "%" : f.id.includes("_par_unite_") ? "emplois" : "nombre";
      assert.equal(f.unit, unite, f.id);
      assert.equal(f.value, valeur, f.id);
      const nombre = valeur.replace("-", "−").replace(/\B(?=(\d{3})+\b)/g, l === "fr" ? " " : "’").replace(".", l === "fr" ? "," : ".");
      assert.equal(d.display, nombre + (unite === "%" ? " %" : ""), `${l} : affichage de ${f.id}`);
      const source = sourceDe(f.id);
      const ids = d.ref.match(/\b(?:px-x-\d+_\d+|T \d+(?:\.\d+)+)\b/g);
      assert.ok(ids, `${l} : tableau absent de ${d.ref}`);
      assert.deepEqual(ids, [tables[source]], `${l} : tableau de ${f.id}`);
      assert.deepEqual(d.ref.match(/\b\d{4}\b/g), f.id.match(/\d{4}/g), `${l} : période de la référence de ${f.id}`);
      assert.equal(f.source_url, urls[source], f.id);
      assert.equal(f.status, "VERIFIED");
    }
    for (const f of etude.filter((x) => x.id.startsWith("etude.annee_") || x.id.startsWith("etude.date_"))) {
      const [, source, annee] = f.id.split("_") as [string, keyof typeof tables, string?];
      const d = loc[f.id]!;
      assert.equal(f.source_url, urls[source], f.id);
      assert.ok(d.ref.endsWith(tables[source]), `${l} : tableau de ${f.id}`);
      assert.equal(f.value, annee ?? jeu.sources[source]!.etat, f.id);
      if (annee) {
        assert.equal(d.display, annee, `${l} : année de ${f.id}`);
        assert.ok(Object.entries(jeu.series).some(([id, s]) => id.startsWith(source + ".") && s.points.some(([a]) => a === Number(annee))), f.id);
      } else {
        assert.ok(d.display.endsWith(dateLongue(f.value, l)), `${l} : date de ${f.id}`);
      }
    }
  }
  for (const f of etude) assert.match(f.source_url, /^https:\/\/(?:[a-z-]+\.)*bfs\.admin\.ch\//, `${f.id} : source hors OFS`);
});

test("page de l'étude : fr/en/de, lien vers le CSV publié, aucun nombre saisi hors jeton dans les phrases chiffrées", () => {
  const pages = loadAll().filter((i) => i.id === ETUDE_ID);
  assert.deepEqual(pages.map((p) => p.locale).sort(), ["de", "en", "fr"]);
  assert.ok(existsSync(join(import.meta.dirname, "../../public", CSV_CHEMIN)), "CSV absent de public/");
  for (const p of pages) {
    assert.ok(p.indexable, `${p.locale} : étude non indexable`);
    assert.ok(p.html.includes(`href="${CSV_CHEMIN}"`), `${p.locale} : lien CSV absent`);
    const brut = readFileSync(p.file, "utf8");
    /* Corps + champs lisibles du front matter (titre, description, h1, FAQ), lus par le parseur YAML : slug, dates et
       sources exclus, réponses sur plusieurs lignes comprises. */
    const fm = yaml.load(brut.match(/^---\n([\s\S]*?)\n---\n/)![1]!, { schema: yaml.JSON_SCHEMA }) as { title: string; description: string; h1: string; faq: { q: string; a: string }[] };
    const blocs = [fm.title, fm.description, fm.h1, ...fm.faq.flatMap((x) => [x.q, x.a]), ...brut.replace(/^---[\s\S]*?\n---\n/, "").split("\n")];
    const texte = blocs.join("\n");
    assert.doesNotMatch(texte, /%/, `${p.locale} : pourcentage hors jeton`);
    for (const bloc of blocs) {
      let precedentes: string[] = [];
      for (const phrase of bloc.split(/(?<=[.!?])\s+/)) {
        const annees = [...phrase.matchAll(/\{\{fact:etude\.annee_(\w+)\}\}/g)].map((m) => m[1]!);
        const faits = [...phrase.matchAll(/\{\{fact:etude\.((?!annee_)\w+_\d{4})(\|ref)?\}\}/g)];
        const contexte = `${p.locale} : ${phrase}`;
        // Seuls ces renvois reprennent la période de la phrase précédente dans le même bloc.
        const renvoi = /^(La même année|In the same year|Im selben Jahr|Das entspricht|In der gesamten Schweizer Wirtschaft)/.test(phrase)
          || /sur la même période|over the same period|im selben Zeitraum/.test(phrase);
        if (renvoi && !annees.length) annees.push(...precedentes);
        precedentes = annees;
        if (!faits.length) {
          assert.deepEqual(annees, phrase.startsWith("## ") && annees.length ? ["faillites_2010", "faillites_2025"] : [], contexte);
          continue;
        }
        // Les lignes de niveau du tableau cantonal partagent la légende STATENT 2024.
        if (bloc.startsWith("|") && !annees.length) annees.push("statent_2024");

        // Les valeurs suivent l'ordre des années citées, la référence ponctuelle vise la plus récente.
        let rang = 0;
        for (const m of faits) {
          const id = m[1]!;
          const periode = id.match(/\d{4}/g)!.map((a) => `${sourceDe(id)}_${a}`);
          if (id === "faillites_hausse_2025") {
            assert.deepEqual(annees, ["faillites_2025", "faillites_2024"], contexte);
          } else if (periode.length === 2) {
            assert.deepEqual(annees, id.includes("_evol_unites_") ? periode.reverse() : periode, contexte);
          } else if (annees.length === 2) {
            const annee = m[2] ? [...annees].sort()[1] : annees[rang++];
            assert.equal(periode[0], annee, contexte);
          } else {
            assert.deepEqual(annees, periode, contexte);
          }
        }
      }
    }
    const source = texte.replace(/\{\{[^}]*\}\}/g, "")
      /* Exceptions en contexte seulement : classe de taille de l'OFS, division 69, codes NOGA et identifiants de tableaux. */
      .replace(/«[\s\u00a0\u202f]*1 emploi[\s\u00a0\u202f]*»|"1 job"|«1 Beschäftigter»/g, "")
      .replace(/(?:division|Abteilung)[\s\u00a0]+69\b/g, "").replace(/\b(?:692000|691001)\b|NOGA[\s\u00a0]+2008|NOGA-2008|px-x-\d+_\d+|T[\s\u00a0]+06\.02\.03\.12/g, "")
      .replace(/\]\([^)]*\)/g, "]");
    assert.deepEqual(source.match(/\d+/g) ?? [], [], `${p.locale} : nombres saisis hors registre`);
  }
});

test("JSON-LD Dataset : distribution CSV, couverture temporelle, sources OFS, dateModified du contenu", () => {
  const pays: Record<string, string> = { fr: "Suisse", en: "Switzerland", de: "Schweiz" };
  const offices: Record<string, string> = { fr: "OFS", en: "FSO", de: "BFS" };
  for (const p of loadAll().filter((i) => i.id === ETUDE_ID)) {
    const d = datasetLd(p);
    assert.equal(d["@type"], "Dataset");
    assert.equal(d.dateModified, p.dateModified);
    assert.equal(d.temporalCoverage, "2010/2025");
    assert.ok(d.distribution[0]!.contentUrl.endsWith(CSV_CHEMIN));
    assert.equal(d.distribution[0]!.inLanguage, "fr-CH");
    assert.equal(d.spatialCoverage.name, pays[p.locale]);
    assert.ok(d.creditText.endsWith(`(${offices[p.locale]})`), d.creditText);
    assert.deepEqual([...d.isBasedOn].sort(), Object.values(urls).sort());
    assert.ok(!("license" in d), "aucune licence : les valeurs restent celles de l'OFS");
  }
});

function copieExtraits(t: TestContext) {
  const dossier = mkdtempSync(join(tmpdir(), "etude-"));
  t.after(() => rmSync(dossier, { recursive: true, force: true }));
  const src = join(import.meta.dirname, "../../../data/ofs");
  for (const n of readdirSync(src).filter((x) => x.endsWith(".csv"))) cpSync(join(src, n), join(dossier, n));
  return dossier;
}

test("générateur : une classe de taille UDEMO manquante ou un tableau tronqué arrête la génération", (t) => {
  const dossier = copieExtraits(t);
  const f = join(dossier, "udemo-division-69.csv");
  const lignes = readFileSync(f, "utf8").split(/\r?\n/);
  const i = lignes.findIndex((l) => l.startsWith('"Créations d\'entreprises"') && l.includes("10 emplois ou plus"));
  assert.ok(i > 0);
  writeFileSync(f, lignes.filter((_, k) => k !== i).join("\n"));
  assert.throws(() => construire(dossier), /classes de taille/);
  writeFileSync(f, lignes.map((l, k) => (k === 1 ? l.replace(/,\d+\s*$/, "") : l)).join("\n"));
  assert.throws(() => construire(dossier), /colonnes/);
  const entete = lignes[0]!.replace(',"2023",', ',"2022",');
  assert.notEqual(entete, lignes[0]);
  writeFileSync(f, [entete, ...lignes.slice(1)].join("\n"));
  assert.throws(() => construire(dossier), /non consécutives/);
  writeFileSync(f, lignes.map((l, k) => (k === 1 ? l.replace(/,(\d+),/, ",bogus,") : l)).join("\n"));
  assert.throws(() => construire(dossier), /inattendue/);
});

for (const [cas, fichier, modifier, erreur] of [
  ["année absente", "statent", (csv: string) => csv.replace(/^"2018","Suisse","692000 .*\r?\n/m, ""), /statent\.fiduciaire\.unites\.ch.*2018/],
  ["année en double", "statent", (csv: string) => csv.replace('"2018","Suisse","692000 ', '"2017","Suisse","692000 '), /statent\.fiduciaire\.unites\.ch.*2017/],
  ["série absente", "statent", (csv: string) => csv.replace(/^"\d+","Suisse","692000 .*\r?\n/gm, ""), /statent\.fiduciaire\.unites\.ch.*absente/],
  ["créations masquées", "udemo", (csv: string) => csv.replace(",980,", ",X,"), /UDEMO.*2023.*masquée/],
] as const) {
  test(`générateur : ${fichier}, ${cas}`, (t) => {
    const dossier = copieExtraits(t);
    const chemin = join(dossier, fichier === "statent" ? "statent-unites-institutionnelles-692000.csv" : "udemo-division-69.csv");
    const csv = readFileSync(chemin, "utf8");
    const modifie = modifier(csv);
    assert.notEqual(modifie, csv);
    writeFileSync(chemin, modifie);
    assert.throws(() => construire(dossier), erreur);
  });
}
