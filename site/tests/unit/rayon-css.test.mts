// Rayon unique (décision Sam 2026-12-22) : toute déclaration border-radius du site vaut var(--radius). Seuls admis en plus :
// 0 dans une valeur à plusieurs angles qui contient var(--radius) (élément posé sur un bord de la fenêtre, comme le dock)
// (pas de pastille ronde ni de pilule sur le site). --radius reste 6px. Seule autre variable : --radius-btn (12px, boutons
// d'action, décision Sam 2026-12-23), admise uniquement dans src/app/globals.css.
// Le contrôle visuel (aucun encadré à angle droit) est dans tests/browser.test.mts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const SRC = join(import.meta.dirname, "../../src");
const fichiers = (readdirSync(SRC, { recursive: true }) as string[]).filter((f) => /\.(css|tsx?|mts)$/.test(f)).map((f) => join(SRC, f));

export function valeursFautives(source: string, boutons = false): string[] {
  const texte = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'])\/\/.*$/gm, "$1");
  const ko: string[] = [];
  // Toute propriété de rayon : border-radius, coins physiques et logiques (border-start-end-radius…), camelCase et clés JSON.
  // Valeur lue jusqu'au « ; », « } » ou « , » (une valeur répartie sur plusieurs lignes est lue en entier) ; variable de
  // rayon aussi sous forme de clé JSON ou TSX ("--radius-btn": "32px").
  const decl = /["']?\b(border(?:-[a-z]+)*-radius|border(?:[A-Z][a-z]+)*Radius)["']?\s*:\s*([^;},]+)|["']?--([\w-]*radius[\w-]*)["']?\s*:\s*["'`]?([^;},"'`]+)/gi;
  for (const m of texte.matchAll(decl)) {
    if (m[3] !== undefined) {
      const val = m[4]!.trim().replace(/\s*\/\*[\s\S]*$/, "");
      if (!((m[3] === "radius" && val === "6px") || (boutons && m[3] === "radius-btn" && val === "12px"))) ko.push(`--${m[3]}: ${val}`);
      continue;
    }
    const v = m[2]!.replace(/\s+/g, " ").trim().replace(/\s*!important$/i, "").replace(/^["'`]|["'`],?$/g, "").replace(/,$/, "").trim();
    const jetons = v.split(/\s+/);
    const ok = v === "var(--radius)" || (boutons && v === "var(--radius-btn)")
      || (jetons.length > 1 && jetons.includes("var(--radius)") && jetons.every((j) => j === "var(--radius)" || j === "0"));
    if (!ok) ko.push(`${m[1]!.toLowerCase()}: ${v}`);
  }
  return ko;
}

test("garde-fou rayon : détecte les valeurs parasites", () => {
  assert.deepEqual(valeursFautives(".a { border-radius: 4px; } .b { border-radius: 0; } .c { --outil-radius: var(--radius); }"),
    ["border-radius: 4px", "border-radius: 0", "--outil-radius: var(--radius)"]);
  assert.deepEqual(valeursFautives(".a { border-radius: var(--radius); } .d { border-radius: var(--radius) var(--radius) 0 0; } :root { --radius: 6px; }"), []);
  assert.deepEqual(valeursFautives("const s = { borderRadius: 8 };"), ["borderradius: 8"]);
  assert.deepEqual(valeursFautives('.a { Border-Radius: 5px; border-start-start-radius: 4px; border-radius: 50%; } x = { borderTopLeftRadius: 4, "borderRadius": 8 }'),
    ["border-radius: 5px", "border-start-start-radius: 4px", "border-radius: 50%", "bordertopleftradius: 4", "borderradius: 8"]);
  assert.deepEqual(valeursFautives("/* border-radius: 4px; */ .a { border-radius: var(--radius); }"), []);
  // --radius-btn : admis seulement là où il est déclaré (globals.css), à 12px.
  assert.deepEqual(valeursFautives(":root { --radius-btn: 12px; } .btn { border-radius: var(--radius-btn); }"), ["--radius-btn: 12px", "border-radius: var(--radius-btn)"]);
  assert.deepEqual(valeursFautives(":root { --radius-btn: 12px; } .btn { border-radius: var(--radius-btn); }", true), []);
  assert.deepEqual(valeursFautives(":root { --radius-btn: 999px; }", true), ["--radius-btn: 999px"]);
  assert.deepEqual(valeursFautives(".a { border-radius: var(--radius)\n    var(--radius-btn); }"), ["border-radius: var(--radius) var(--radius-btn)"]);
  assert.deepEqual(valeursFautives('const s = { "--radius-btn": "32px" };', true), ["--radius-btn: 32px"]);
});

test("rayon : aucune valeur de border-radius autre que var(--radius) dans src/", () => {
  const ko = fichiers.flatMap((f) => valeursFautives(readFileSync(f, "utf8"), f === join(SRC, "app/globals.css")).map((x) => `${f.slice(SRC.length + 1)} : ${x}`));
  assert.deepEqual(ko, []);
  assert.match(readFileSync(join(SRC, "app/globals.css"), "utf8"), /--radius:\s*6px;/);
  assert.match(readFileSync(join(SRC, "app/globals.css"), "utf8"), /--radius-btn:\s*12px;/);
});

/* Boutons à 12 px (décision Sam 2026-12-23) : var(--radius-btn) seulement sur les boutons d'action, et chacun d'eux l'utilise. */
const BOUTONS = [".btn", ".dock", ".consent button"];
test("rayon des boutons : var(--radius-btn) exactement sur les boutons d'action de globals.css", () => {
  const css = readFileSync(join(SRC, "app/globals.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const avec: string[] = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1]!.trim().replace(/\s+/g, " ").replace(/^@media[^{]*$/, "");
    const r = /border-radius\s*:\s*([^;]+)/.exec(m[2]!);
    if (r && r[1]!.includes("--radius-btn")) avec.push(sel);
    if (BOUTONS.includes(sel) && r && r[1]!.trim() !== "var(--radius-btn)") assert.fail(`${sel} : border-radius ${r[1]!.trim()}, attendu var(--radius-btn)`);
  }
  assert.deepEqual([...new Set(avec)].sort(), [...BOUTONS].sort());
});
