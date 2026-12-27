// Estimateur du coût de création (src/lib/outils/creation.ts) : capital, émolument RC (OEmol-RC), droit d'émission (LT),
// forfait publié et hypothèses saisies.
import { test } from "node:test";
import assert from "node:assert/strict";
import { creationParDefaut, droitEmission, estimerCreation, liberationMinimale, resumeCreation, type CreationInput } from "../../src/lib/outils/creation.ts";
import { loadNamespace } from "../../src/lib/i18n.ts";
import { formatChfExact } from "../../src/lib/outils/format.ts";
import type { OutilsMessages } from "../../src/lib/outils/messages.ts";
import { LOCALES } from "../../src/lib/site.ts";

const base: CreationInput = { forme: "sarl", canton: "GE", capital: 20000, libere: null, agio: 0, notaire: null, banque: null, accompagnement: true };

test("Sàrl au capital minimum, Genève, forfait : 2750 HT tout compris (notaire et émolument RC), rien en sus", () => {
  const r = estimerCreation({ ...base, notaire: 1200 });
  assert.equal(r.capitalMin, 20000);
  assert.equal(r.libere, 20000);
  assert.deepEqual(r.erreurs, []);
  assert.equal(r.rc, 420);
  assert.equal(r.droitEmission, 0);
  assert.equal(r.forfait, 2750);
  assert.equal(r.notaire, null, "notaire compris dans le forfait : saisie ignorée");
  assert.equal(r.notaireManquant, false);
  assert.equal(r.fraisTiers, 0);
  assert.equal(r.total, 2750);
  assert.equal(r.supplementCapital, false);
});

test("SA à Genève avec forfait : 3500 HT ; banque et droit d'émission en sus ; capital au-delà du minimum signalé", () => {
  const r = estimerCreation({ ...base, forme: "sa", capital: 2000000, libere: 2000000, banque: 150 });
  assert.equal(r.forfait, 3500);
  assert.equal(r.droitEmission, 10000);
  assert.equal(r.fraisTiers, 10150);
  assert.equal(r.total, 13650);
  assert.equal(r.supplementCapital, true);
});

test("forfait demandé pour un siège vaudois : prix confirmé dans l'offre, frais de tiers estimés sans forfait", () => {
  const r = estimerCreation({ ...base, canton: "VD", notaire: 1200 });
  assert.equal(r.forfait, null);
  assert.equal(r.forfaitSurDevis, true);
  assert.equal(r.fraisTiers, 420 + 1200);
});

test("sans forfait : émolument RC, notaire et banque saisis additionnés", () => {
  const r = estimerCreation({ ...base, notaire: 1200, banque: 150, accompagnement: false });
  assert.equal(r.fraisTiers, 420 + 1200 + 150);
  assert.equal(r.total, 420 + 1200 + 150);
  assert.equal(r.notaireManquant, false);
  assert.equal(r.forfait, null);
  assert.equal(r.forfaitSurDevis, false);
  assert.equal(estimerCreation({ ...base, accompagnement: false }).notaireManquant, true);
});

test("SA : libération minimale = max(20 % du capital, CHF 50 000)", () => {
  assert.equal(liberationMinimale("sa", 100000), 50000);
  assert.equal(liberationMinimale("sa", 250000), 50000);
  assert.equal(liberationMinimale("sa", 300000), 60000);
  assert.equal(liberationMinimale("sarl", 35000), 35000);
  assert.equal(liberationMinimale("sa", 250001), 50000.2); // au centime supérieur, jamais sous-estimé
  const r = estimerCreation({ ...base, forme: "sa", capital: 100000 });
  assert.equal(r.libere, 50000);
  assert.deepEqual(r.erreurs, []);
});

test("erreurs de saisie : capital sous le minimum, libération insuffisante ou supérieure au capital", () => {
  assert.deepEqual(estimerCreation({ ...base, capital: 10000 }).erreurs, ["capitalMin"]);
  assert.deepEqual(estimerCreation({ ...base, forme: "sa", capital: 100000, libere: 40000 }).erreurs, ["libereMin"]);
  assert.deepEqual(estimerCreation({ ...base, forme: "sa", capital: 100000, libere: 120000 }).erreurs, ["libereMax"]);
});

test("apports en espèces = montant libéré + agio ; saisies négatives ou invalides signalées", () => {
  const r = estimerCreation({ ...base, forme: "sa", capital: 100000, libere: 50000, agio: 100000 });
  assert.equal(r.apports, 150000);
  assert.deepEqual(estimerCreation({ ...base, accompagnement: false, notaire: -5 }).erreurs, ["saisie"]);
  /* Revue Codex n° 19 : une saisie invalide dans un champ masqué ne bloque pas (notaire compris dans le forfait, libération d'une Sàrl). */
  assert.deepEqual(estimerCreation({ ...base, notaire: -5 }).erreurs, []);
  assert.deepEqual(estimerCreation({ ...base, libere: Number.NaN }).erreurs, []);
  assert.deepEqual(estimerCreation({ ...base, forme: "sa", capital: 100000, libere: Number.NaN }).erreurs, ["saisie"]);
  assert.deepEqual(estimerCreation({ ...base, agio: Number.NaN }).erreurs, ["saisie"]);
});

test("droit d'émission (montant maximal, avant déductions AFC) : 1 % au-delà de la franchise de CHF 1 million, base au moins égale au nominal, agio compris", () => {
  assert.equal(droitEmission(100000, 50000, 0), 0);
  assert.equal(droitEmission(1000000, 1000000, 0), 0);
  assert.equal(droitEmission(2000000, 2000000, 0), 10000);
  assert.equal(droitEmission(900000, 900000, 300000), 2000);
  assert.equal(droitEmission(1500000, 300000, 0), 5000);
});

test("forfait de création : projet hors cadre (fondateurs, société fondatrice, apport en nature) sur devis (revue du 23.12)", () => {
  const dans = estimerCreation({ ...base, accompagnement: true, canton: "GE" });
  assert.ok(dans.forfait !== null && !dans.forfaitSurDevis && !dans.horsCadre);
  const hors = estimerCreation({ ...base, accompagnement: true, canton: "GE", horsCadre: true });
  assert.equal(hors.forfait, null);
  assert.ok(hors.forfaitSurDevis && hors.horsCadre);
  assert.ok(hors.rc > 0 && hors.total >= hors.rc, "frais de tiers estimés sans forfait");
});

test("SA, capital vide : l'erreur reste sur le capital, pas sur le montant libéré (revue du 23.12)", () => {
  const r = estimerCreation({ ...base, forme: "sa", capital: Number.NaN, libere: null });
  assert.ok(r.erreurs.includes("saisie"));
  assert.ok(!r.erreurs.includes("libereMax") && !r.erreurs.includes("libereMin"));
});

/* Revue du 24.12, C2 : deux structures de capital différentes ne donnent jamais le même résumé transmis. */
test("résumé SA : montant libéré et agio séparés, « valeur par défaut » si le libéré est laissé vide", () => {
  for (const l of LOCALES) {
    const m = loadNamespace(l, "outils") as OutilsMessages;
    const chf = (n: number) => formatChfExact(l, n);
    const res = (i: CreationInput) => resumeCreation(i, estimerCreation(i), m.creation, m.commun.valeurDefaut, chf);
    const sa: CreationInput = { ...base, forme: "sa", capital: 200000, libere: 100000, agio: 0 };
    /* Mêmes apports (100'000) : libéré 100'000 sans agio, ou libéré 50'000 avec 50'000 d'agio. */
    const a = res(sa), b = res({ ...sa, libere: 50000, agio: 50000 });
    assert.equal(estimerCreation(sa).apports, estimerCreation({ ...sa, libere: 50000, agio: 50000 }).apports);
    assert.notEqual(a, b, l);
    assert.ok(b.includes(chf(50000)) && a.includes(chf(100000)), `${l} : ${a} / ${b}`);
    const vide = res({ ...sa, libere: null });
    assert.ok(vide.includes(chf(estimerCreation({ ...sa, libere: null }).liberationMin) + ` (${m.commun.valeurDefaut})`), `${l} : ${vide}`);
    assert.ok(!a.includes(chf(100000) + ` (${m.commun.valeurDefaut})`), `${l} : libéré saisi marqué par défaut`);
    /* Sàrl avec agio : dit aussi. */
    assert.notEqual(res({ ...base, capital: 20000, agio: 5000 }), res({ ...base, capital: 20000, agio: 0 }));
  }
});

test("création : valeur par défaut, fonction de la seule saisie actuelle", () => {
  assert.deepEqual(creationParDefaut(base), ["forme", "canton", "capital", "forfait"]);
  assert.deepEqual(creationParDefaut({ ...base, forme: "sa", capital: 100000 }), ["canton", "capital", "libere", "forfait"]);
  assert.deepEqual(creationParDefaut({ ...base, forme: "sa", capital: 100000, libere: 50000, canton: "VD", accompagnement: false }), ["capital"]);
  assert.deepEqual(creationParDefaut({ ...base, capital: 25000 }), ["forme", "canton", "forfait"]);
  assert.deepEqual(creationParDefaut({ ...base, capital: 20000 }), ["forme", "canton", "capital", "forfait"], "retour au minimum");
});
