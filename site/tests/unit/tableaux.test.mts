// Tableaux de données citables (src/lib/tableaux.ts) : chaque ligne porte sa preuve, chaque tableau se rend dans les
// trois langues sans erreur, et les fichiers publiés (CSV, .ics) sont ceux que produit scripts/donnees-citables.mts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { resoudre } from "../../src/lib/jetons.ts";
import { TABLEAUX, tableauMarkdown, lignesDe, type Langue } from "../../src/lib/tableaux.ts";
import { PAGES_DONNEES } from "../../src/lib/jsonld-citables.ts";
import { ROUTES } from "../../src/lib/routes.ts";
import { fichiers } from "../../scripts/donnees-citables.mts";
import faits from "../../src/data/facts.json" with { type: "json" };
// @ts-expect-error module JavaScript sans types
import { construire, versJson } from "../../../scripts/tdfn.mjs";

const SITE = join(fileURLToPath(new URL(".", import.meta.url)), "..", "..");
const LANGUES: Langue[] = ["fr", "en", "de"];
const FAITS = new Map((faits as { faits: { id: string; status: string }[] }).faits.map((f) => [f.id, f]));

test("chaque ligne porte sa preuve : un fait vérifié du registre, ou une source https, une citation et une date", () => {
  for (const t of Object.values(TABLEAUX)) {
    assert.ok(t.lignes.length > 0, t.id);
    t.lignes.forEach((l, i) => {
      const ou = `${t.id}, ligne ${i + 1}`;
      if (l.fait) assert.equal(FAITS.get(l.fait)?.status, "VERIFIED", `${ou} : fait ${l.fait} absent ou non vérifié`);
      else {
        assert.match(l.source_url ?? "", /^https:\/\/\S+$/, `${ou} : source_url`);
        if (t.id !== "tdfn-2027") {
          assert.ok(l.quote && l.quote.length > 10, `${ou} : citation de la source`);
          assert.match(l.date_checked ?? "", /^\d{4}-\d\d-\d\d$/, `${ou} : date de lecture`);
        }
      }
    });
  }
});

test("chaque tableau se rend en français, en anglais et en allemand, sans jeton non résolu", () => {
  for (const t of Object.values(TABLEAUX)) for (const l of LANGUES) {
    const erreurs: string[] = [];
    const md = resoudre(tableauMarkdown(t.id, l, erreurs) ?? "", l, erreurs);
    assert.deepEqual(erreurs, [], `${t.id} (${l})`);
    assert.doesNotMatch(md, /\{\{|JUSTEO7|undefined/, `${t.id} (${l})`);
    assert.equal(md.split("\n").length, lignesDe(t, l).length + 2, `${t.id} (${l}) : une ligne de tableau par ligne de données`);
  }
});

test("taux de la dette fiscale nette : le jeu de données est celui que donne le texte officiel (scripts/tdfn.mjs)", () => {
  assert.equal(readFileSync(join(SITE, "src/data/tableaux/tdfn-2027.json"), "utf8"), versJson(construire()));
  const t = TABLEAUX["tdfn-2027"]!;
  /* Libellés repris du texte officiel : aucun caractère que Markdown interpréterait (lien, emphase, balise). */
  for (const l of t.lignes) { const lib = typeof l.activite === "string" ? l.activite : Object.values(l.activite as object).join(" "); assert.doesNotMatch(lib, /[*_`\[\]<>]/, lib); }
  assert.equal(lignesDe(t, "fr").length, 440);
  assert.equal(lignesDe(t, "de").length, 440);
  assert.equal(lignesDe(t, "en").length, 440);
  assert.deepEqual([...new Set(t.lignes.map((l) => l.taux_num as number))].sort((a, b) => a - b), [0.1, 0.6, 1.3, 2.1, 3, 3.7, 4.5, 5.3, 6.2, 6.8]);
});

test("cotisations par canton : 26 cantons, taux employeur entre 1 % et 3 %", () => {
  const t = TABLEAUX["charges-cantons-2027"]!;
  assert.equal(new Set(t.lignes.map((l) => l.code)).size, 26);
  for (const l of t.lignes) assert.ok((l.taux_num as number) >= 1 && (l.taux_num as number) <= 3, String(l.code));
});

test("fichiers publiés sous public/ : identiques à ceux que produit scripts/donnees-citables.mts", () => {
  const f = fichiers();
  assert.equal(f.size, Object.values(TABLEAUX).filter((t) => t.fichier).length);
  for (const [chemin, contenu] of f) assert.equal(readFileSync(join(SITE, "public", chemin), "utf8"), contenu, `public/${chemin} périmé : node --no-warnings scripts/donnees-citables.mts`);
});

test("chaque page de données est une route de guide", () => {
  for (const id of Object.keys(PAGES_DONNEES)) assert.equal((ROUTES as Record<string, { type: string }>)[id]?.type, "guide", id);
});
