// Saisie numérique des outils (src/lib/outils/format.ts) : séparateurs suisses, pas de remplacement silencieux.
import { test } from "node:test";
import assert from "node:assert/strict";
import { lireEntier, lireNombre } from "../../src/lib/outils/format.ts";

test("lireNombre : séparateurs de milliers, virgule décimale, invalide → NaN, vide → null", () => {
  assert.equal(lireNombre("6000"), 6000);
  assert.equal(lireNombre("6 000"), 6000);
  assert.equal(lireNombre("6\u2019000"), 6000);
  assert.equal(lireNombre("6'000.50"), 6000.5);
  /* Revue Codex n° 21 : un seul groupe de trois chiffres après « . » ou « , » est ambigu (milliers ou décimales). */
  assert.ok(Number.isNaN(lireNombre("6,000")));
  assert.ok(Number.isNaN(lireNombre("6.000")));
  assert.equal(lireNombre("1.250.000"), 1250000);
  assert.equal(lireNombre("6.5"), 6.5);
  assert.equal(lireNombre("1,250,000"), 1250000);
  assert.equal(lireNombre("6000,5"), 6000.5);
  assert.equal(lireNombre("0,029"), 0.029);
  assert.equal(lireNombre(""), null);
  assert.ok(Number.isNaN(lireNombre("abc")));
  assert.ok(Number.isNaN(lireNombre("1e20")));
  assert.ok(Number.isNaN(lireNombre("12-3")));
});

test("lireEntier : entier borné, sinon NaN", () => {
  assert.equal(lireEntier("", 20), 0);
  assert.equal(lireEntier("3", 20), 3);
  assert.ok(Number.isNaN(lireEntier("2.5", 20)));
  assert.ok(Number.isNaN(lireEntier("21", 20)));
  assert.ok(Number.isNaN(lireEntier("-1", 20)));
});
