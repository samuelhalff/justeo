// Audit des leçons n° 40 (reste) : calendrier, compteurs de navigation et catégories genevoises tirés des faits et des
// constantes, jamais tapés dans les textes traduits.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dateLongue, echeances, fait, REGLES } from "../../src/lib/echeances.ts";

const I18N = join(import.meta.dirname, "..", "..", "src", "i18n");
const ui = (l: string) => JSON.parse(readFileSync(join(I18N, l, "ui.json"), "utf8"));
const outils = (l: string) => JSON.parse(readFileSync(join(I18N, l, "outils.json"), "utf8"));
const LANGUES = ["fr", "en", "de", "es", "pt"];
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

test("calendrier : textes sans date ni article, période injectée", () => {
  for (const l of LANGUES) {
    const c = ui(l).cal as Record<string, string>;
    for (const k of ["tvaDate", "vdDate", "gePpDate", "gePmDate"]) assert.equal(k in c, false, `${l} : ${k} tapé à la main`);
    for (const k of ["tva", "vd", "gePp", "gePm"]) {
      assert.match(c[k]!, /\{annee\}/, `${l} : cal.${k} sans {annee}`);
      assert.doesNotMatch(c[k]!.replace(/\{\w+\}/g, "").replace(/31/g, ""), /\b20\d\d\b/, `${l} : année tapée dans cal.${k}`);
    }
    assert.match(c.tvaSrc!, /\{ref\}/); assert.doesNotMatch(c.tvaSrc!, /\d/, `${l} : article tapé dans cal.tvaSrc`);
  }
});

test("calendrier : règles concordantes avec le texte des faits, dates calculées", () => {
  for (const r of Object.values(REGLES)) assert.ok(fait(r.fait).value.includes(`${r.jour} ${MOIS[r.mois - 1]}`), `${r.fait} : « ${r.jour} ${MOIS[r.mois - 1]} » absent du fait`);
  assert.deepEqual(echeances("2026-12-22").map((e) => [e.cle, e.d, e.annee]), [["tva", "2027-03-01", 2026], ["vd", "2027-03-15", 2026], ["gePp", "2027-03-31", 2026], ["gePm", "2027-04-30", 2026]]);
  assert.deepEqual(echeances("2027-03-20").map((e) => e.cle), ["gePp", "gePm"], "échéances passées retirées");
  assert.equal(echeances("2027-05-01")[0]!.annee, 2027, "période suivante après le 30 avril");
  assert.equal(echeances("2028-01-05")[0]!.d, "2028-02-29", "année bissextile : 31 décembre + 60 jours");
  assert.ok(echeances().length > 0, "calendrier échu");
  assert.equal(dateLongue("fr", "2027-03-01"), "1er mars 2027");
  assert.equal(dateLongue("de", "2027-03-15"), "15. März 2027");
});

/* Menu mobile sans sous-titres (critique de Sam 2026-12-22) : plus aucun libellé « hint » ni compteur. */
test("navigation : aucun sous-titre de menu (hint) dans les cinq langues", () => {
  for (const l of LANGUES) assert.deepEqual(Object.keys(ui(l).nav).filter((k) => k.startsWith("hint")), [], l);
});

/* Genève, art. 63 al. 2 LFP (rsGE C 2 05) : « jusqu'à 2,5 millions », « à partir de 2,5 millions jusqu'à 10 millions »,
   « à partir de 10 millions jusqu'à 50 millions », « dès 50 millions » (texte consulté le 22.12.2026 sur silgeneve.ch ;
   OCAS 2026 : « jusqu'à 2,5 millions », « comprise entre 2,5 et 10 », « entre 10 et 50 », « dès 50 »). Les bornes se
   chevauchent dans le texte : une masse égale à un seuil est rangée dans la catégorie inférieure, au taux le plus
   élevé (jamais de coût sous-estimé). Libellés : « jusqu'à » pour chaque borne supérieure, « plus de » pour la suivante. */
test("Genève : catégories de masse salariale, seuil compris dans la catégorie inférieure", () => {
  const motifs: Record<string, [RegExp, RegExp, RegExp, RegExp]> = {
    fr: [/^jusqu'à \{s1\}$/, /^plus de \{s1\}, jusqu'à \{s2\}$/, /^plus de \{s2\}, jusqu'à \{s3\}$/, /^plus de \{s3\}$/],
    en: [/^up to \{s1\}$/, /^over \{s1\}, up to \{s2\}$/, /^over \{s2\}, up to \{s3\}$/, /^over \{s3\}$/],
    de: [/^bis \{s1\}$/, /^über \{s1\} bis \{s2\}$/, /^über \{s2\} bis \{s3\}$/, /^über \{s3\}$/],
    es: [/^hasta \{s1\}$/, /^más de \{s1\} y hasta \{s2\}$/, /^más de \{s2\} y hasta \{s3\}$/, /^más de \{s3\}$/],
    pt: [/^até \{s1\}$/, /^mais de \{s1\} e até \{s2\}$/, /^mais de \{s2\} e até \{s3\}$/, /^mais de \{s3\}$/],
  };
  for (const l of LANGUES) {
    const m = outils(l).charges.massesGe;
    [m.jusqua2_5m, m.jusqua10m, m.jusqua50m, m.plus50m].forEach((x: string, i: number) => assert.match(x, motifs[l]![i]!, `${l} : catégorie ${i + 1}`));
  }
});

/* Textes des calculateurs : aucun taux, seuil ni montant légal tapé à la main (interpolés depuis les faits) ; seul
   « 100 % » (borne mathématique) est admis. Le nom du règlement genevois cité doit être celui du registre. */
test("calculateurs : pas de taux ni seuil tapé dans les textes, règlement cité présent au registre", () => {
  const faits = (JSON.parse(readFileSync(join(import.meta.dirname, "..", "..", "src", "data", "facts.json"), "utf8")) as { faits: { law_ref?: string }[] }).faits;
  for (const l of LANGUES) {
    const vus: string[] = [];
    const parcourir = (o: unknown, p: string) => {
      if (typeof o === "string") vus.push(`${p}=${o}`);
      else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) parcourir(v, `${p}.${k}`);
    };
    parcourir(outils(l), "outils");
    for (const v of vus) {
      const sans = v.replace(/100\s?%/g, "");
      assert.doesNotMatch(sans, /\d[\d'’ .,]*\s?(%|‰|millions?|Millionen|millones|milhões)/, `${l} : valeur tapée à la main : ${v.slice(0, 120)}`);
    }
    for (const m of vus.join("\n").matchAll(/\((RE[A-Za-z]+|R[A-Z][A-Za-z]*Not)\)/g))
      assert.ok(faits.some((f) => (f.law_ref ?? "").includes(m[1]!)), `${l} : règlement « ${m[1]} » absent du registre`);
    assert.match(vus.join("\n"), /\(REmNot\)/, `${l} : référence REmNot attendue (contrôle actif)`);
  }
});
