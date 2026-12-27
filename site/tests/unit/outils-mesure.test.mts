// I8 (revue rev26) : les calculateurs n'envoient à GA4 et PostHog que le nom de l'événement, l'outil et l'action.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = join(import.meta.dirname, "..", "..", "src", "components", "outils");

test("calculateurs : chaque appel de mesure n'a que l'outil et l'action, aucune sélection", () => {
  let n = 0;
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".tsx"))) {
    const s = readFileSync(join(dir, f), "utf8");
    for (const m of s.matchAll(/\bmesurer\(/g)) {
      const appel = s.slice(m.index, s.indexOf(")", m.index) + 1);
      assert.match(appel, /^mesurer\((?:"[a-z-]+"|outil), "(?:calcul|contact)"\)$/, `${f} : ${appel}`);
      n++;
    }
  }
  assert.ok(n >= 4, `appels de mesure introuvables (${n})`);
});

test("mesurer : signature à deux paramètres, filtre sansSaisies appliqué avant GA4 et PostHog", () => {
  const s = readFileSync(join(import.meta.dirname, "..", "..", "src", "lib", "outils", "mesure.ts"), "utf8");
  assert.match(s, /export function mesurer\(outil: string, action: "calcul" \| "contact"\): void/);
  assert.match(s, /sansSaisies\(/);
  assert.doesNotMatch(s, /\.\.\.params\b(?![^;]*sansSaisies)/);
});
