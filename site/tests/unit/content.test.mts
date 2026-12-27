// Chargeur de contenus (src/lib/content.ts) : validation stricte, échec plutôt que publication douteuse.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadAll, parseItem } from "../../src/lib/content.ts";

const fm = (o: Record<string, string>, body = "Texte.") =>
  `---\n${Object.entries(o).map(([k, v]) => `${k}: ${v}`).join("\n")}\n---\n\n${body}\n`;
const ok = { slug: '"guide-tva"', title: '"Titre"', description: '"Description"', h1: '"Titre"', datePublished: '"2026-12-01"', dateModified: '"2026-12-10"' };

test("contenu valide : champs, chemin, dates, HTML", () => {
  const i = parseItem("/x/fr/guide-tva.md", "fr", fm(ok, "Un **texte**."));
  assert.equal(i.path, "/fr/guide-tva/");
  assert.equal(i.dateModified, "2026-12-10");
  assert.equal(i.indexable, true);
  assert.match(i.html, /<strong>texte<\/strong>/);
});

test("dates YAML non citées acceptées (normalisées AAAA-MM-JJ)", () => {
  const i = parseItem("/x/fr/guide-tva.md", "fr", fm({ ...ok, datePublished: "2026-12-01", dateModified: "2026-12-10" }));
  assert.equal(i.datePublished, "2026-12-01");
});

test("rejets : slug accentué, champ manquant, date invalide, dates inversées, id invalide", () => {
  assert.throws(() => parseItem("/x/fr/a.md", "fr", fm({ ...ok, slug: '"barèmes"' })), /slug/);
  assert.throws(() => parseItem("/x/fr/a.md", "fr", fm({ ...ok, title: '""' })), /title absent/);
  assert.throws(() => parseItem("/x/fr/a.md", "fr", fm({ ...ok, dateModified: '"10.12.2026"' })), /dateModified/);
  assert.throws(() => parseItem("/x/fr/a.md", "fr", fm({ ...ok, datePublished: '"2026-12-20"' })), /antérieure/);
  assert.throws(() => parseItem("/x/fr/Guide_TVA.md", "fr", fm(ok)), /id/);
  assert.throws(() => parseItem("/x/fr/a.md", "fr", fm({ ...ok, indexable: '"non"' })), /indexable/);
});

test("rejets globaux : version française manquante, slug en double dans une langue", () => {
  const d1 = mkdtempSync(join(tmpdir(), "justeo-c1-"));
  mkdirSync(join(d1, "en"), { recursive: true });
  writeFileSync(join(d1, "en", "vat.md"), fm(ok));
  assert.throws(() => loadAll(d1), /pas de version fr/);
  const d2 = mkdtempSync(join(tmpdir(), "justeo-c2-"));
  mkdirSync(join(d2, "fr"), { recursive: true });
  writeFileSync(join(d2, "fr", "a.md"), fm(ok));
  writeFileSync(join(d2, "fr", "b.md"), fm(ok));
  assert.throws(() => loadAll(d2), /utilisé par a et b/);
});

test("sécurité : en-tête non YAML (---js, eval) refusé, HTML brut et liens javascript: refusés", () => {
  assert.throws(() => parseItem("/x/fr/a.md", "fr", `---js\n{ slug: "a" }\n---\n`), /YAML/);
  assert.throws(() => parseItem("/x/fr/a.md", "fr", fm(ok, "<script>alert(1)</script>")), /HTML brut/);
  assert.throws(() => parseItem("/x/fr/a.md", "fr", fm(ok, "Texte <img src=x onerror=alert(1)>")), /HTML brut/);
  assert.throws(() => parseItem("/x/fr/a.md", "fr", fm(ok, "[x](javascript:alert(1))")), /lien refusé/);
  assert.throws(() => parseItem("/x/fr/a.md", "fr", fm(ok, "[x](//evil.example/)")), /lien refusé/);
  assert.match(parseItem("/x/fr/a.md", "fr", fm(ok, "[x](/fr/) [y](https://www.admin.ch/)")).html, /href="\/fr\/"/);
});

test("dates calendaires strictes", () => {
  assert.throws(() => parseItem("/x/fr/a.md", "fr", fm({ ...ok, datePublished: '"2026-02-31"', dateModified: '"2026-03-01"' })), /datePublished/);
  // Date non citée, clé entre guillemets ou espace avant « : » (contre-revue Codex n° 22) : jamais convertie au 3 mars.
  const base = `---\nslug: "guide-tva"\ntitle: "Titre"\ndescription: "Description"\nh1: "Titre"\ndatePublished: 2026-01-01\n`;
  for (const l of ['dateModified: 2027-02-31', '"dateModified": 2027-02-31', 'dateModified : 2027-02-31', "'dateModified': 2027-02-31", 'dateModified: !!timestamp 2027-02-31', 'dateModified: !!timestamp 2027-02-31 # 2027-03-03', 'dateModified: &d 2027-02-31', 'dateModified: &2027-03-03 2027-02-31', '{ dateModified: 2027-02-31 }'])
    assert.throws(() => parseItem("/x/fr/a.md", "fr", `${base}${l}\n---\n\nTexte.\n`), /dateModified|unknown tag/, l);
  const indente = `---\n  slug: "guide-tva"\n  title: "Titre"\n  description: "Description"\n  h1: "Titre"\n  datePublished: 2026-01-01\n  dateModified: 2027-02-31\n---\n\nTexte.\n`;
  assert.throws(() => parseItem("/x/fr/a.md", "fr", indente), /dateModified/, "en-tête indenté");
  // Écritures valides acceptées (non-régression, contre-revue n° 5) : notation { … }, indentée, !!timestamp.
  const flux = `---\n{ slug: "guide-tva", title: "Titre", description: "Description", h1: "Titre", datePublished: 2026-01-01, dateModified: 2026-03-03 }\n---\n\nTexte.\n`;
  assert.equal(parseItem("/x/fr/a.md", "fr", flux).dateModified, "2026-03-03");
  assert.equal(parseItem("/x/fr/a.md", "fr", indente.replace("2027-02-31", "2026-03-03")).dateModified, "2026-03-03");
  assert.equal(parseItem("/x/fr/a.md", "fr", `${base}dateModified: &d 2026-03-03\n---\n\nTexte.\n`).dateModified, "2026-03-03");
  const fluxMulti = `---\n{ slug: "guide-tva", title: "Titre", description: "Description", h1: "Titre", datePublished: 2026-01-01,\n  dateModified:\n    2026-03-03 }\n---\n\nTexte.\n`;
  assert.equal(parseItem("/x/fr/a.md", "fr", fluxMulti).dateModified, "2026-03-03");
  // Clé de fusion « << » refusée (sinon indexable: false serait perdu).
  assert.throws(() => parseItem("/x/fr/a.md", "fr", `${base}dateModified: 2026-03-03\n<<: { indexable: false }\n---\n\nTexte.\n`), /fusion/);
  // Clé explicite et commentaire trompeur : la valeur réelle (2027-02-31) est refusée.
  assert.throws(() => parseItem("/x/fr/a.md", "fr", `${base}? dateModified\n: 2027-02-31 # {dateModified: 2027-03-03}\n---\n\nTexte.\n`), /dateModified/);
});

/* {{tarif:<id>.prix}} : le prix sans la mention HT ni TTC (une seule mention HT par bloc de prix, demande de Sam). */
test("jeton tarif .prix : sans HT ni TTC, dans chaque langue", async () => {
  const { resoudre } = await import("../../src/lib/jetons.ts");
  for (const l of ["fr", "en", "de", "es", "pt"] as const) {
    const errors: string[] = [];
    const out = resoudre("{{tarif:tva.decomptes.prix}} | {{tarif:comptabilite.suivi_simple.prix}} | {{tarif:taux.associe.prix}}", l, errors);
    assert.deepEqual(errors, [], l);
    assert.doesNotMatch(out, /\bHT\b|excl\.|exkl\.|no incluido|sem IVA|TTC|incl\. VAT|inkl\./, `${l} : ${out}`);
    assert.match(out, /CHF 1.000/, `${l} : ${out}`);
  }
});
