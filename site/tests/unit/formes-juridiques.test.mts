// Indice des formes juridiques des nouvelles entreprises (scripts/indice-formes-juridiques.mjs → src/data/formes-juridiques.json,
// lu par src/lib/formes-juridiques.ts) : cohérence du jeu de données publié, CSV identique, table des codes, graphique SVG.
// Si le cache local de la collecte existe, le jeu publié doit être identique au recalcul depuis ce cache.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { CATEGORIES, entreprises, GROUPES, libelleTrimestre, parts, TRIMESTRES } from "../../src/lib/formes-juridiques.ts";
import { svgFormes } from "../../src/lib/formes-svg.ts";

type Script = {
  CODES: Record<string, string>; CATEGORIES: string[]; CANTONS: string[]; SORTIE_JSON: string; SORTIE_CSV: string;
  agreger: (t: string) => unknown; fichiers: (s: unknown[]) => { json: string; csv: string };
};
const S = (await import(join(import.meta.dirname, "../../../scripts/indice-formes-juridiques.mjs"))) as Script;

test("codes de forme juridique : correspondance contrôlée sur des publications (0101 EI, 0106 SA, 0107 Sàrl, 0151 succursale)", () => {
  assert.equal(S.CODES["0101"], "ei");
  assert.equal(S.CODES["0106"], "sa");
  assert.equal(S.CODES["0107"], "sarl");
  assert.equal(S.CODES["0105"], "autre");
  assert.equal(S.CODES["0151"], "succ_ch");
  assert.equal(S.CODES["0111"], "succ_etr");
  for (const c of Object.values(S.CODES)) assert.ok(S.CATEGORIES.includes(c), c);
  assert.deepEqual(CATEGORIES, S.CATEGORIES);
});

test("jeu de données : trimestres consécutifs, totaux cohérents, cantons connus", () => {
  assert.ok(TRIMESTRES.length >= 1);
  for (const [i, q] of TRIMESTRES.entries()) {
    assert.match(q.trimestre, /^\d{4}-T[1-4]$/);
    assert.equal(q.trimestre, `${q.annee}-T${q.numero}`);
    if (i) { const p = TRIMESTRES[i - 1]!; assert.equal(q.annee * 4 + q.numero, p.annee * 4 + p.numero + 1, "trimestres consécutifs"); }
    const somme = CATEGORIES.reduce((s, c) => s + q.parForme[c], 0);
    assert.equal(somme, q.total);
    assert.equal(q.publications - q.doublons, q.total);
    const parCantons = Object.values(q.parCanton).reduce((s, f) => s + CATEGORIES.reduce((x, c) => x + f[c], 0), 0);
    assert.equal(parCantons, q.total);
    for (const k of Object.keys(q.parCanton)) assert.ok(S.CANTONS.includes(k), k);
    const p = parts(q.parForme);
    assert.ok(Math.abs(GROUPES.reduce((s, g) => s + p[g], 0) - 100) <= 0.3, "parts ≈ 100 %");
    assert.ok(entreprises(q.parForme) <= q.total);
  }
  /* Dernier trimestre complet : il est terminé à la date de la collecte. */
  assert.ok(TRIMESTRES.at(-1)!.fin < new Date().toISOString().slice(0, 10));
});

test("CSV publié identique à celui produit depuis le JSON, et au recalcul depuis le cache s'il existe", () => {
  const jeu = JSON.parse(readFileSync(S.SORTIE_JSON, "utf8")) as { trimestres: { trimestre: string }[] };
  const { json, csv } = S.fichiers(jeu.trimestres);
  assert.equal(readFileSync(S.SORTIE_JSON, "utf8"), json, "JSON non produit par le script");
  assert.equal(readFileSync(S.SORTIE_CSV, "utf8"), csv, "CSV périmé : node scripts/indice-formes-juridiques.mjs --jusqua …");
  const cache = process.env.JUSTEO_HR01_CACHE || join(homedir(), ".cache/justeo-hr01");
  if (jeu.trimestres.every((t) => { const [a, n] = t.trimestre.split("-T").map(Number); return existsSync(join(cache, `${a}-${String((n! - 1) * 3 + 3).padStart(2, "0")}.liste.json`)); })) {
    const r = S.fichiers(jeu.trimestres.map((t) => S.agreger(t.trimestre)));
    assert.equal(r.json, readFileSync(S.SORTIE_JSON, "utf8"), "JSON différent du recalcul depuis le cache");
  }
});

test("libellés de trimestre et graphique SVG autonome par langue", () => {
  assert.equal(libelleTrimestre("fr", { annee: 2026, numero: 3 }), "3e trimestre 2026");
  assert.equal(libelleTrimestre("fr", { annee: 2026, numero: 1 }), "1er trimestre 2026");
  assert.equal(libelleTrimestre("de", { annee: 2026, numero: 3 }), "3. Quartal 2026");
  assert.equal(libelleTrimestre("en", { annee: 2026, numero: 3 }), "Q3 2026");
  for (const l of ["fr", "en", "de"] as const) {
    const svg = svgFormes(l);
    assert.ok(svg.startsWith("<svg xmlns=\"http://www.w3.org/2000/svg\""));
    assert.ok(!/<script|<foreignObject|href=/i.test(svg), "aucun script ni lien actif dans l'image");
    for (const q of TRIMESTRES) assert.ok(svg.includes(`>${libelleTrimestre(l, q, true)}<`), q.trimestre);
    assert.ok(svg.includes("amtsblattportal.ch"));
  }
});
