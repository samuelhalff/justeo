// « Combien coûte mon premier employé en 2027 » (src/lib/outils/cout-employeur.ts) : taux 2027, lien partageable,
// tableau d'exemples et fragment à intégrer. Exemple chiffré vérifié à la main avec src/data/facts/social-2027.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { calculerCharges } from "../../src/lib/outils/charges-sociales.ts";
import { ANNEE_COUT, calculerCout, ecrireParams, exemples, fragmentIntegration, lireParams, PARAMS_DEFAUT } from "../../src/lib/outils/cout-employeur.ts";
import { social } from "../../src/data/facts/social.ts";

test("année des taux : 2027, montants LPP 2027 (RO 2026 547)", () => {
  assert.equal(ANNEE_COUT, 2027);
  const L = social(2027).lpp;
  assert.deepEqual([L.seuilEntree.value, L.deductionCoordination.value, L.salaireMax.value, L.coordonneMin.value], [23040, 26880, 92160, 3840]);
});

test("Genève, CHF 80 000 par an, 35–44 ans, LPP 50 % : lignes et totaux 2027", () => {
  const r = calculerCout(PARAMS_DEFAUT)!;
  const l = (id: string) => r.lignes.find((x) => x.id === id)!;
  assert.equal(r.salaireAnnuel, 80000);
  assert.equal(l("avsAiApg").employeur, 4240); // 80 000 × 5,3 %
  assert.equal(l("ac").employeur, 880); // 80 000 × 1,1 %
  assert.equal(r.salaireCoordonne, 53120); // 80 000 − 26 880 (déduction de coordination 2027)
  assert.deepEqual([l("lpp").salarie, l("lpp").employeur], [2656, 2656]); // 53 120 × 10 % / 2
  assert.equal(l("geAf").employeur, 1776); // 80 000 × 2,22 %
  assert.deepEqual([l("geAmat").salarie, l("geAmat").employeur], [23.2, 23.2]); // 80 000 × 0,029 %
  assert.equal(l("gePetiteEnfance").employeur, 56);
  assert.equal(l("geFormationPro").employeur, 65.6);
  assert.equal(r.totalEmployeur, 9696.8);
  assert.equal(r.totalSalarie, 7799.2);
  assert.equal(r.coutEmployeur, 89696.8);
  assert.equal(l("laaAp" as string), undefined, "pas de LAA sans taux saisi");
});

test("Vaud : lignes cantonales vaudoises, aucune ligne genevoise", () => {
  const ids = calculerCout({ ...PARAMS_DEFAUT, canton: "VD" })!.lignes.map((x) => x.id);
  for (const id of ["vdAf", "vdFonpro", "vdAccueil", "vdFraisAf", "vdPcfam"]) assert.ok(ids.includes(id as never), id);
  assert.ok(!ids.some((x) => x.startsWith("ge")));
});

test("exemples : 60 000, 80 000 et 100 000 à Genève et Vaud, égaux au calcul 2027", () => {
  const ex = exemples();
  assert.equal(ex.length, 6);
  for (const e of ex) {
    const r = calculerCharges({ salaire: e.salaire, periode: "an", canton: e.canton, age: "35-44", lppPartEmployeur: 50, laaAp: null, laaAnp: null, fraisAdmin: null, enfants: 0, enfantsFormation: 0, masseGe: "jusqua2_5m", annee: 2027 })!;
    assert.equal(e.charges, r.totalEmployeur);
    assert.equal(e.cout, r.coutEmployeur);
    assert.ok(e.cout > e.salaire);
  }
  assert.equal(ex.find((e) => e.canton === "GE" && e.salaire === 80000)!.cout, 89696.8);
});

test("paramètres d'URL : aller-retour, valeurs invalides ignorées", () => {
  const p = { ...PARAMS_DEFAUT, salaire: 5500, periode: "mois13" as const, canton: "VD" as const, age: "25-34" as const, lpp: 60, laa: 0.5, anp: 1.2, frais: null };
  assert.deepEqual(lireParams(new URLSearchParams(ecrireParams(p))), p);
  assert.equal(ecrireParams(PARAMS_DEFAUT), "salaire=80000&periode=an&canton=GE&age=35-44&lpp=50");
  const q = lireParams(new URLSearchParams("salaire=-5&periode=x&canton=ZH&age=99&lpp=20&laa=abc&anp=50&frais=9"));
  assert.deepEqual(q, PARAMS_DEFAUT);
  assert.equal(lireParams(new URLSearchParams("canton=vd")).canton, "VD");
  assert.equal(lireParams(new URLSearchParams("salaire=1e5")).salaire, PARAMS_DEFAUT.salaire, "notation exponentielle refusée");
});

test("fragment à intégrer : sans script ni iframe, texte échappé, lien vers le calcul", () => {
  const f = fragmentIntegration({ titre: "Coût <b>", lignes: [["Coût total", "CHF 1"]], credit: "Calcul Justeo", lien: "https://justeo.ch/fr/outils/cout-premier-employe/?salaire=1&canton=GE", lienTexte: "Refaire" });
  assert.ok(!/<script|<iframe|on\w+=/i.test(f));
  assert.ok(f.includes("Coût &lt;b&gt;"));
  assert.ok(f.includes('href="https://justeo.ch/fr/outils/cout-premier-employe/?salaire=1&amp;canton=GE"'));
});
