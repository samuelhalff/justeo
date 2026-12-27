// Slugs ASCII minuscules : règle (src/lib/slug.ts) et tous les contenus réels (content/<langue>/*.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { isValidSlug, isValidSlugPath } from "../../src/lib/slug.ts";
import { CONTENT_DIR, loadAll } from "../../src/lib/content.ts";
import { LOCALES } from "../../src/lib/site.ts";

test("règle de slug : ASCII minuscule, chiffres, tirets simples", () => {
  for (const ok of ["tarifs", "creation-sarl", "tva-2027", "a"]) assert.ok(isValidSlug(ok), ok);
  for (const bad of ["", "Tarifs", "barèmes", "création", "a--b", "-a", "a-", "a_b", "a b", "a/b", "%c3%a8", "straße"]) assert.ok(!isValidSlug(bad), bad);
});

test("slug de contenu à segments : outils/charges-sociales", () => {
  for (const ok of ["tarifs", "outils/charges-sociales", "a/b/c"]) assert.ok(isValidSlugPath(ok), ok);
  for (const bad of ["", "/a", "a/", "a//b", "outils/Charges", "outils/coût"]) assert.ok(!isValidSlugPath(bad), bad);
});

test("tous les contenus ont un slug ASCII minuscule (\"\" seulement pour l'accueil) et un id valide", () => {
  const items = loadAll();
  assert.ok(items.length > 0);
  for (const i of items) {
    assert.ok(i.slug === "" ? i.id === "accueil" : isValidSlugPath(i.slug), `${i.file} : slug « ${i.slug} »`);
    assert.ok(isValidSlug(i.id), `${i.file} : id « ${i.id} »`);
    assert.match(i.path, /^\/[a-z]{2}\/(?:[a-z0-9-]+\/)*$/, i.path);
  }
});

test("un fichier par contenu : uniquement des .md dans content/<langue>/", () => {
  for (const l of LOCALES) for (const f of readdirSync(join(CONTENT_DIR, l))) assert.match(f, /^[a-z0-9]+(?:-[a-z0-9]+)*\.md$/, `${l}/${f}`);
});
