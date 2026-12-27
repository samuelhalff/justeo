// Contrôles bloquants du prebuild : clés i18n (scripts/check-i18n.mts) et métadonnées (scripts/lint-metadata.mts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { checkI18n, findKeys } from "../../scripts/check-i18n.mts";
import { lintMetadata } from "../../scripts/lint-metadata.mts";
import { translate } from "../../src/lib/i18n.ts";
import { LOCALES } from "../../src/lib/site.ts";

const ROOT = join(import.meta.dirname, "..", "..");

test("findKeys : clés littérales relevées, clés dynamiques signalées", () => {
  const { keys, dynamic, aliases } = findKeys(`t("common:a.b"); x.t("ignored"); t('ns:c', 1); t (key); t(\`ns:\${x}\`); const at = 1; format(1); const t = getT(l);`);
  assert.deepEqual(keys, ["common:a.b", "ns:c"]);
  assert.equal(dynamic.length, 2);
  assert.equal(aliases.length, 0);
  assert.equal(findKeys(`const tr = getT(l); getT(l)("common:a"); let t = getT(l)`).aliases.length, 3);
});

function fixture(messages: Record<string, unknown>, code: string, sauf?: string) {
  const d = mkdtempSync(join(tmpdir(), "justeo-i18n-"));
  for (const l of LOCALES) {
    mkdirSync(join(d, "i18n", l), { recursive: true });
    writeFileSync(join(d, "i18n", l, "common.json"), JSON.stringify(l === sauf ? {} : messages));
  }
  mkdirSync(join(d, "src"));
  writeFileSync(join(d, "src", "page.tsx"), code);
  return checkI18n(join(d, "i18n"), join(d, "src"));
}

test("check-i18n : clé du code absente partout = erreur (key-echo), même si les langues sont à parité", () => {
  assert.deepEqual(fixture({ a: "A" }, `t("common:a")`), []);
  const e = fixture({ a: "A" }, `t("common:absente")`);
  assert.equal(e.length, LOCALES.length);
  assert.match(e[0]!, /absente/);
});

test("check-i18n : parité entre langues, clé dynamique, espace de noms manquant", () => {
  assert.ok(fixture({ a: "A" }, `t("common:a")`, "de").some((x) => /de : clé common:a absente/.test(x)));
  assert.ok(fixture({ a: "A" }, `t(cle)`).some((x) => /sans clé littérale/.test(x)));
  assert.ok(fixture({ a: "A" }, `t("autre:a")`).some((x) => /autre\.json absent/.test(x)));
  assert.deepEqual(fixture({ vide: "" }, `t("common:vide")`), [], "une valeur vide est permise");
});

test("check-i18n et lint-metadata passent sur le dépôt réel", () => {
  execFileSync(process.execPath, ["--no-warnings", "scripts/check-i18n.mts"], { cwd: ROOT, stdio: "pipe" });
  execFileSync(process.execPath, ["--no-warnings", "scripts/lint-metadata.mts"], { cwd: ROOT, stdio: "pipe" });
});

test("translate : clé absente = erreur (jamais la clé renvoyée telle quelle)", () => {
  assert.equal(typeof translate("fr", "common:skipLink"), "string");
  assert.throws(() => translate("fr", "common:nexiste.pas"), /absente/);
  assert.throws(() => translate("fr", "sansespace"), /espace de noms/);
});

test("lint-metadata : longueurs du title et de la description, marque en double", () => {
  const d = "x".repeat(140);
  assert.deepEqual(lintMetadata([{ file: "a", title: "Titre", description: d }]), []);
  assert.equal(lintMetadata([{ file: "a", title: "t".repeat(61), description: d }]).length, 1);
  assert.equal(lintMetadata([{ file: "a", title: "Titre", description: "x".repeat(129) }]).length, 1);
  assert.equal(lintMetadata([{ file: "a", title: "Titre", description: "x".repeat(156) }]).length, 1);
  assert.equal(lintMetadata([{ file: "a", title: "Justeo et Justeo", description: d }]).length, 1);
  assert.equal(lintMetadata([{ file: "a", title: "Justeo et JUSTEO", description: d }]).length, 1);
});

test("lint-metadata : dossier sans contenu = échec (jamais un faux vert)", () => {
  const vide = mkdtempSync(join(tmpdir(), "justeo-vide-"));
  assert.throws(() => execFileSync(process.execPath, ["--no-warnings", "scripts/lint-metadata.mts", vide], { cwd: ROOT, stdio: "pipe" }),
    (e: { status: number }) => e.status === 1);
});

test("lint-metadata : sort avec le code 1 sur erreur", () => {
  const d = mkdtempSync(join(tmpdir(), "justeo-meta-"));
  mkdirSync(join(d, "fr"));
  writeFileSync(join(d, "fr", "a.md"), `---\nslug: "a"\ntitle: "${"t".repeat(70)}"\ndescription: "court"\nh1: "A"\ndatePublished: "2026-12-01"\ndateModified: "2026-12-01"\n---\n`);
  assert.throws(() => execFileSync(process.execPath, ["--no-warnings", "scripts/lint-metadata.mts", d], { cwd: ROOT, stdio: "pipe" }),
    (e: { status: number; stderr: Buffer }) => e.status === 1 && /title de 70 caractères/.test(String(e.stderr)));
});
