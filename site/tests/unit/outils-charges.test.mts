// Calculateur de charges sociales 2026 (src/lib/outils/charges-sociales.ts) : exemples chiffrés vérifiés à la main
// avec les taux officiels de src/data/facts/social-2026.ts (sources dans ce fichier).
import { test } from "node:test";
import assert from "node:assert/strict";
import { allocations, calculerCharges, pct, salaireCoordonne, type ChargesInput } from "../../src/lib/outils/charges-sociales.ts";

const base: ChargesInput = { salaire: 6000, periode: "mois12", canton: "GE", age: "35-44", lppPartEmployeur: 50, laaAp: null, laaAnp: null, fraisAdmin: null, enfants: 0, enfantsFormation: 0, masseGe: "jusqua2_5m" };
const ligne = (r: NonNullable<ReturnType<typeof calculerCharges>>, id: string) => r.lignes.find((l) => l.id === id);

test("Genève, CHF 6 000 × 12, 35–44 ans, LPP minimum 50/50 : chaque ligne et les totaux", () => {
  const r = calculerCharges(base)!;
  assert.equal(r.salaireAnnuel, 72000);
  assert.deepEqual([ligne(r, "avsAiApg")!.salarie, ligne(r, "avsAiApg")!.employeur], [3816, 3816]); // 72 000 × 5,3 %
  assert.deepEqual([ligne(r, "ac")!.salarie, ligne(r, "ac")!.employeur], [792, 792]); // 72 000 × 1,1 %
  assert.equal(r.salaireCoordonne, 45540); // 72 000 − 26 460
  assert.deepEqual([ligne(r, "lpp")!.salarie, ligne(r, "lpp")!.employeur], [2277, 2277]); // 45 540 × 10 % / 2
  assert.equal(ligne(r, "geAf")!.employeur, 1598.4); // 72 000 × 2,22 %
  assert.deepEqual([ligne(r, "geAmat")!.salarie, ligne(r, "geAmat")!.employeur], [20.88, 20.88]); // 72 000 × 0,029 %
  assert.equal(ligne(r, "gePetiteEnfance")!.employeur, 50.4); // 72 000 × 0,07 %
  assert.equal(ligne(r, "geFormationPro")!.employeur, 59.04); // 72 000 × 0,082 % (masse salariale ≤ 2,5 M)
  assert.equal(r.totalSalarie, 6905.88);
  assert.equal(r.totalEmployeur, 8613.72);
  assert.equal(r.netAvantImpot, 65094.12);
  assert.equal(r.coutEmployeur, 80613.72);
  assert.equal(ligne(calculerCharges({ ...base, masseGe: "plus50m" })!, "geFormationPro")!.employeur, 28.51); // 72 000 × 0,0396 %
  assert.equal(ligne(r, "laaAp"), undefined, "LAA non calculée sans taux saisi");
});

test("Vaud, CHF 15 000 × 13 : plafond AC et LAA à 148 200, LPP plafonnée, hypothèses LAA et frais saisies", () => {
  const r = calculerCharges({ ...base, salaire: 15000, periode: "mois13", canton: "VD", age: "55-65", laaAp: 0.1, laaAnp: 1.2, fraisAdmin: 2 })!;
  assert.equal(r.salaireAnnuel, 195000);
  assert.equal(r.acPlafonne, true);
  assert.equal(ligne(r, "avsAiApg")!.salarie, 10335);
  assert.equal(ligne(r, "ac")!.base, 148200);
  assert.equal(ligne(r, "ac")!.salarie, 1630.2);
  assert.equal(r.salaireCoordonne, 64260); // 90 720 − 26 460
  assert.deepEqual([ligne(r, "lpp")!.salarie, ligne(r, "lpp")!.employeur], [5783.4, 5783.4]); // 64 260 × 18 % / 2
  assert.equal(ligne(r, "laaAp")!.employeur, 148.2);
  assert.equal(ligne(r, "laaAnp")!.salarie, 1778.4);
  assert.equal(ligne(r, "fraisAdmin")!.employeur, 413.4); // 2 % de 20 670 (10,6 % de 195 000)
  assert.equal(ligne(r, "vdAf")!.employeur, 4465.5);
  assert.equal(ligne(r, "vdFonpro")!.employeur, 175.5);
  assert.equal(ligne(r, "vdAccueil")!.employeur, 312);
  assert.equal(ligne(r, "vdFraisAf")!.employeur, 156);
  assert.deepEqual([ligne(r, "vdPcfam")!.salarie, ligne(r, "vdPcfam")!.employeur], [175.5, 175.5]);
  assert.equal(r.totalSalarie, 19702.5);
  assert.equal(r.totalEmployeur, 23594.7);
});

test("LPP : seuil d'entrée (strictement supérieur), salaire coordonné minimal et maximal", () => {
  assert.equal(salaireCoordonne(22680), 0);
  assert.equal(salaireCoordonne(22681), 3780);
  assert.equal(salaireCoordonne(24000), 3780);
  assert.equal(salaireCoordonne(30240), 3780); // 30 240 − 26 460 = 3 780
  assert.equal(salaireCoordonne(50000), 23540);
  assert.equal(salaireCoordonne(250000), 64260);
  const bas = calculerCharges({ ...base, salaire: 1800 })!;
  assert.equal(bas.lppSoumis, false);
  assert.equal(ligne(bas, "lpp"), undefined);
});

test("LPP : moins de 25 ans sans bonification d'épargne ; part employeur bornée entre 50 et 100 %", () => {
  const jeune = calculerCharges({ ...base, age: "moins25" })!;
  assert.equal(jeune.lppSoumis, true);
  assert.equal(ligne(jeune, "lpp"), undefined);
  const r = calculerCharges({ ...base, lppPartEmployeur: 30 })!; // ramené à 50 %
  assert.equal(ligne(r, "lpp")!.employeur, 2277);
  const r100 = calculerCharges({ ...base, lppPartEmployeur: 100 })!;
  assert.deepEqual([ligne(r100, "lpp")!.salarie, ligne(r100, "lpp")!.employeur], [0, 4554]);
});

test("arrondi au centime exact (demi-centime) et frais d'administration bornés à 5 %", () => {
  assert.equal(pct(77285, 5.3), 4096.11); // 4 096,105 → 4 096,11
  assert.equal(pct(72000, 0.029), 20.88);
  assert.equal(calculerCharges({ ...base, fraisAdmin: 6 })!.lignes.some((l) => l.id === "fraisAdmin"), false);
  assert.equal(calculerCharges({ ...base, fraisAdmin: 5 })!.lignes.some((l) => l.id === "fraisAdmin"), true);
});

test("salaire annuel saisi, salaire minime et saisies invalides", () => {
  assert.equal(calculerCharges({ ...base, salaire: 72000, periode: "an" })!.totalSalarie, 6905.88);
  assert.equal(calculerCharges({ ...base, salaire: 2400, periode: "an" })!.salaireMinime, true);
  assert.equal(calculerCharges({ ...base, salaire: 0 }), null);
  assert.equal(calculerCharges({ ...base, salaire: -5 }), null);
  assert.equal(calculerCharges({ ...base, salaire: Number.NaN }), null);
  const r = calculerCharges({ ...base, laaAp: -1, laaAnp: 99, fraisAdmin: Number.NaN })!;
  assert.equal(r.lignes.some((l) => ["laaAp", "laaAnp", "fraisAdmin"].includes(l.id)), false);
});

test("allocations familiales : rang des enfants et supplément dès le 3e", () => {
  assert.equal(allocations("GE", 0, 0), 0);
  assert.equal(allocations("GE", 1, 0), 311);
  assert.equal(allocations("GE", 2, 1), 415 + 311 + 411);
  assert.equal(allocations("VD", 2, 1), 425 + 322 + 365);
  assert.equal(allocations("VD", 0, 3), 425 + 425 + 468);
  assert.equal(allocations("GE", 1.7, -2), 311);
  assert.equal(allocations("GE", 0, 4), 4 * 415 + 2 * 100);
  assert.equal(allocations("VD", 3, 0), 322 + 322 + 365);
  assert.equal(allocations("GE", 1e20, 1e20), 20 * 415 + 20 * 311 + 38 * 100, "borné, calcul en temps constant");
  assert.equal(calculerCharges({ ...base, enfants: 2 })!.allocationsMensuelles, 622);
});
