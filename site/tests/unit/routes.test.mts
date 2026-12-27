// Carte de routage (src/lib/routes.ts) : slugs ASCII, uniques par langue, et identiques aux en-têtes des contenus.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadAll } from "../../src/lib/content.ts";
import { hrefFor, isRouteId, ROUTES, slugFor, type RouteId } from "../../src/lib/routes.ts";
import { LOCALES } from "../../src/lib/site.ts";
import { isValidSlugPath } from "../../src/lib/slug.ts";

const ids = Object.keys(ROUTES) as RouteId[];

test("slugs de la carte : ASCII minuscule, uniques par langue, français toujours présent", () => {
  for (const l of LOCALES) {
    const vus = new Map<string, string>();
    for (const id of ids) {
      const s = slugFor(id, l);
      if (s === undefined) { assert.notEqual(l, "fr", `${id} sans slug fr`); continue; }
      assert.ok(id === "accueil" ? s === "" : isValidSlugPath(s), `${l}/${id} : « ${s} »`);
      assert.ok(!vus.has(s), `${l} : slug « ${s} » partagé par ${vus.get(s)} et ${id}`);
      vus.set(s, id);
    }
  }
});

test("chaque contenu a une entrée de carte et le même slug ; chaque entrée de carte a son contenu", () => {
  const items = loadAll();
  for (const i of items) {
    assert.ok(isRouteId(i.id), `${i.file} : id absent de la carte`);
    if (isRouteId(i.id)) assert.equal(i.slug, slugFor(i.id, i.locale), `${i.file} : slug ≠ carte`);
  }
  for (const id of ids) for (const l of LOCALES) {
    if (slugFor(id, l) === undefined) continue;
    assert.ok(items.some((i) => i.id === id && i.locale === l), `contenu absent : content/${l}/${id}.md`);
  }
});

test("hrefFor : langue courante si publiée, sinon version française", () => {
  assert.equal(hrefFor("service-comptabilite", "de"), "/de/dienstleistungen/buchhaltung/");
  assert.equal(hrefFor("guides", "es"), "/fr/guides/");
  assert.equal(hrefFor("accueil", "pt"), "/pt/");
});

/* ES/PT : seules les pages de la liste blanche sont indexables (décision contenu : accueil et tarifs) ; toute autre
   page es/pt doit porter indexable: false. Élargir la liste demande une décision consignée (docs/DECISIONS.md). */
const INDEXABLES_ES_PT = new Set(["accueil", "tarifs"]);
test("ES/PT : pages indexables limitées à la liste blanche", () => {
  for (const l of ["es", "pt"] as const) {
    const ids = loadAll().filter((i) => i.locale === l && i.indexable).map((i) => i.id).sort();
    assert.deepEqual(ids, [...INDEXABLES_ES_PT].sort(), `${l} : pages indexables ${ids.join(", ")} ≠ liste blanche`);
  }
});
