// Modèles gratuits : chaque modèle existe en fr/en/de, porte la mention « à adapter, pas un conseil », un lien de
// téléchargement vers un .docx présent dans public/, une base légale sur Fedlex et une section « modèle » non vide.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { section } from "../../scripts/modeles-docx.mjs";
import { MODELE_IDS, ROUTES, hasLocale } from "../../src/lib/routes.ts";

const LANGS = ["fr", "en", "de"] as const;
const AVIS = { fr: "Modèle à adapter, ne constitue pas un conseil.", en: "Template to adapt; not legal advice.", de: "Vorlage zum Anpassen, keine Rechtsberatung." };
const ROOT = join(import.meta.dirname, "..", "..");

test("modèles : hub et pages publiés en fr, en et de", () => {
  assert.equal(ROUTES.modeles.type, "hub-modeles");
  for (const id of MODELE_IDS) for (const l of LANGS) assert.ok(hasLocale(id, l), `${id} sans version ${l}`);
});

for (const id of MODELE_IDS) for (const l of LANGS) {
  test(`modèle ${id} (${l}) : mention, téléchargement, base légale`, () => {
    const md = readFileSync(join(ROOT, "content", l, `${id}.md`), "utf8");
    assert.ok(md.includes(AVIS[l]), "mention « à adapter, pas un conseil » absente");
    const lien = new RegExp(`\\(/modeles/${l}/([a-z0-9-]+)\\.docx\\)`).exec(md);
    assert.ok(lien, "lien de téléchargement .docx absent");
    assert.ok(existsSync(join(ROOT, "public", "modeles", l, `${lien![1]}.docx`)), `fichier ${lien![1]}.docx absent (node scripts/modeles-docx.mjs)`);
    assert.ok(/\]\(https:\/\/www\.fedlex\.admin\.ch\/eli\/cc\/[0-9_/]+\/(fr|de|en)#art_[0-9a-z_]+\)/.test(md), "aucun article lié à Fedlex");
    assert.ok(/^\*\*(Quand l'utiliser|When to use it|Wann verwenden) ?:\*\*/m.test(md), "ligne « quand l'utiliser » absente");
    const blocs = section(md, l);
    assert.ok(blocs.length >= 4, "section modèle trop courte");
    assert.ok(!/\{\{/.test(blocs.flat().join(" ")), "jeton dans le modèle : le .docx ne le résoudrait pas");
  });
}
