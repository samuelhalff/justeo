// canonical/hreflang (src/lib/paths.ts), plan du site (src/lib/sitemap.ts), robots, JSON-LD.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildAlternates, pathFor } from "../../src/lib/paths.ts";
import { sitemapEntries } from "../../src/lib/sitemap.ts";
import { loadAll } from "../../src/lib/content.ts";
import { siteGraph, jsonLdString } from "../../src/lib/jsonld.ts";

test("pathFor : préfixe de langue et barre finale", () => {
  assert.equal(pathFor("fr", ""), "/fr/");
  assert.equal(pathFor("de", "mwst"), "/de/mwst/");
});

test("buildAlternates : canonical absolu, hreflang par langue, x-default = FR", () => {
  const a = buildAlternates({ fr: "/fr/tva/", en: "/en/vat/", de: "/de/mwst/" }, "en");
  assert.equal(a.canonical, "https://justeo.ch/en/vat/");
  assert.deepEqual(a.languages, {
    "fr-CH": "https://justeo.ch/fr/tva/", en: "https://justeo.ch/en/vat/", "de-CH": "https://justeo.ch/de/mwst/", "x-default": "https://justeo.ch/fr/tva/",
  });
  assert.throws(() => buildAlternates({ en: "/en/vat/" }, "en"), /x-default/);
  assert.throws(() => buildAlternates({ fr: "/fr/tva/" }, "de"), /pas de version de/);
});

test("plan du site : pages indexables seulement, lastmod = dateModified du contenu (jamais la date du build)", () => {
  const items = loadAll().filter((i) => i.indexable);
  const entries = sitemapEntries();
  assert.equal(entries.length, items.length);
  for (const e of entries) {
    const item = items.find((i) => `https://justeo.ch${i.path}` === e.url);
    assert.ok(item, e.url);
    assert.equal(e.lastModified, item.dateModified);
    assert.equal(e.alternates.languages["x-default"], e.alternates.languages["fr-CH"]);
    assert.ok(!("priority" in e) && !("changeFrequency" in e));
  }
});

test("JSON-LD : Organization « Justeo » seule, sans raison sociale ni adresse, sérialisation sans </script>", () => {
  const g = siteGraph()["@graph"] as Record<string, unknown>[];
  const orgs = g.filter((n) => n["@type"] === "Organization");
  assert.equal(orgs.length, 1);
  const org = orgs[0]!;
  assert.equal(org.name, "Justeo");
  assert.equal(org.url, "https://justeo.ch/");
  assert.equal(org.email, "info@justeo.ch");
  for (const k of ["legalName", "parentOrganization", "address", "identifier"]) assert.ok(!(k in org), k);
  const web = g.find((n) => n["@type"] === "WebSite")!;
  assert.equal((web.publisher as { "@id": string })["@id"], org["@id"]);
  assert.ok(!/PostalAddress/.test(JSON.stringify(g)));
  assert.ok(!jsonLdString({ x: "</script>" }).includes("</script>"));
});
