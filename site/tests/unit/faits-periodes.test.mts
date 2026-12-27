// Faits datés (src/lib/periodes.ts) : bascule automatique au 1er janvier, aucune valeur expirée publiée, formulation neutre
// sans chiffre pour une valeur officielle non publiée, calculateur par année. Les simulations de date passent par
// JUSTEO_BUILD_DATE dans un processus séparé (la date de référence est fixée une fois par build).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { A_CONFIRMER, controlerPeriodes, dateDeReference, enVigueur, type FaitDate } from "../../src/lib/periodes.ts";
import { ANNEES_SOCIAL, anneeSocialePour, faitsSociaux, social } from "../../src/data/facts/social.ts";
import { calculerCharges, salaireCoordonne } from "../../src/lib/outils/charges-sociales.ts";

const SITE = join(import.meta.dirname, "..", "..");
const RACINE = join(SITE, "..");
type Fait = FaitDate & { law_ref?: string; source_url?: string };
const registre = (p: string) => (JSON.parse(readFileSync(p, "utf8")) as { faits: Fait[] }).faits;
const SITE_FAITS = registre(join(SITE, "src/data/facts.json"));
/* Brouillons locaux, non versionnés : à défaut, les mêmes contrôles portent sur le registre publié. */
const STAGING = existsSync(join(RACINE, "content-staging/facts.json"));
const STAGING_FAITS = STAGING ? registre(join(RACINE, "content-staging/facts.json")) : SITE_FAITS;
const I18N = Object.fromEntries(["en", "de", "es", "pt"].map((l) => [l, JSON.parse(readFileSync(join(SITE, "src/data/facts-i18n", `${l}.json`), "utf8")) as Record<string, { display?: string }>]));

/* Exécute du code ESM avec une date de build simulée ; renvoie la sortie JSON. */
function aLaDate(date: string, code: string): unknown {
  const r = spawnSync(process.execPath, ["--no-warnings", "--input-type=module", "-e", code], { cwd: SITE, encoding: "utf8", env: { ...process.env, JUSTEO_BUILD_DATE: date } });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}
const url = (p: string) => pathToFileURL(join(SITE, p)).href;

test("date de référence : JUSTEO_BUILD_DATE validée, sinon jour courant à Zurich", () => {
  assert.equal(dateDeReference({ JUSTEO_BUILD_DATE: "2027-01-02" }), "2027-01-02");
  assert.throws(() => dateDeReference({ JUSTEO_BUILD_DATE: "2027-02-30" }), /invalide/);
  assert.equal(dateDeReference({}, new Date("2026-12-31T23:30:00Z")), "2027-01-01", "minuit à Zurich, pas en UTC");
});

test("chaîne de successeurs : bascule le lendemain de l'échéance, expiration sans successeur refusée", () => {
  const faits = new Map<string, FaitDate>([
    ["t", { id: "t", valid_until: "2026-12-31", suivant: "t_2027" }],
    ["t_2027", { id: "t_2027", valid_from: "2027-01-01", valid_until: "2027-12-31" }],
    ["c", { id: "c", valid_until: "2026-12-31", suivant: "c" }],
  ]);
  assert.equal(enVigueur(faits, "t", "2026-12-31").fait?.id, "t");
  assert.equal(enVigueur(faits, "t", "2027-01-01").fait?.id, "t_2027");
  assert.match(enVigueur(faits, "t", "2028-01-01").erreur ?? "", /expiré.*sans successeur/);
  assert.match(enVigueur(faits, "c", "2027-01-01").erreur ?? "", /cycle/);
  assert.match(enVigueur(faits, "x", "2027-01-01").erreur ?? "", /inconnu/);
  /* Épinglage : la date doit tomber dans une période (début = valid_from, ou 1er janvier de l'année d'échéance). */
  assert.match(enVigueur(faits, "t", "2025-12-31", true).erreur ?? "", /aucune période/);
  assert.match(enVigueur(faits, "t_2027", "2026-12-31", true).erreur ?? "", /aucune période/);
  assert.equal(enVigueur(faits, "t_2027", "2026-12-22").fait?.id, "t_2027", "non épinglé, un successeur reste citable d'avance");
  assert.deepEqual(controlerPeriodes([...faits.values()].filter((f) => f.id !== "c")), []);
  const erreurs = controlerPeriodes([
    { id: "a", valid_until: "2026-12-31", suivant: "b" }, { id: "b", valid_from: "2027-01-02" },
    { id: "n", status: A_CONFIRMER, display: "CHF 1 000", value: "1000" },
  ]);
  assert.equal(erreurs.length, 3, erreurs.join("\n"));
});

test("registres : chaînes cohérentes, successeurs traduits, faits à confirmer sans chiffre dans aucune langue", () => {
  for (const faits of [SITE_FAITS, STAGING_FAITS]) assert.deepEqual(controlerPeriodes(faits), []);
  for (const f of SITE_FAITS.filter((x) => x.suivant)) {
    for (const [l, d] of Object.entries(I18N)) if (d[f.id]?.display) assert.ok(d[f.suivant!]?.display, `${f.suivant} sans affichage ${l}`);
  }
  for (const f of SITE_FAITS.filter((x) => x.status === A_CONFIRMER))
    for (const [l, d] of Object.entries(I18N)) assert.ok(d[f.id]?.display && !/\d/.test(d[f.id]!.display!), `${f.id} : affichage neutre ${l} absent ou chiffré`);
});

test("au 2 janvier 2027 : aucun fait expiré, valeurs 2027 publiées, faits à confirmer neutres, dateModified au 1er janvier", () => {
  const r = aLaDate("2027-01-02", `
    const { loadAll } = await import(${JSON.stringify(url("src/lib/content.ts"))});
    const { resoudre } = await import(${JSON.stringify(url("src/lib/jetons.ts"))});
    const items = loadAll();
    const page = (l, id) => items.find((i) => i.locale === l && i.id === id);
    const e = [];
    const neutre = ["fr", "en", "de", "es", "pt"].map((l) => resoudre("{{fact:vd.impot_benefice_taux_effectif}}", l, e));
    const texte = (i) => [i.html, i.htmlAfter, ...i.faq.flatMap((f) => [f.q, f.a])].join(" ");
    console.log(JSON.stringify({
      pages: items.length,
      seuil: resoudre("{{fact:lpp.seuil_entree}}", "fr", e), seuilEn: resoudre("{{fact:lpp.seuil_entree}}", "en", e),
      annee: resoudre("{{fact:annee.reference}}", "de", e), epingle: resoudre("{{fact:p3a.max_avec_lpp@2026}} {{fact:annee.reference@2026}}", "fr", e),
      ref: resoudre("{{fact:ge.salaire_minimum|ref}}", "en", e), source: resoudre("{{fact:ge.af_taux|source}}", "fr", e),
      neutre, erreurs: e,
      outil: page("fr", "outil-charges-sociales").dateModified, guide: page("fr", "guide-declaration-impot-geneve").dateModified,
      impot: texte(page("fr", "guide-declaration-impot-geneve")).includes("période fiscale 2026"),
      impotEs: texte(page("es", "service-impots-particuliers")).includes("periodo fiscal 2026"),
      sources: page("de", "guide-premier-employe").sources.map((s) => s.url + " " + s.titre),
    }));`) as Record<string, unknown>;
  assert.ok((r.pages as number) > 100);
  assert.deepEqual(r.erreurs, []);
  assert.equal(r.seuil, "CHF 23 040");
  assert.equal(r.seuilEn, "CHF 23’040");
  assert.equal(r.annee, "2027");
  assert.equal(r.epingle, "CHF 7 258 2026", "jeton épinglé : valeur de l'année citée");
  assert.match(r.ref as string, /7 October 2026/);
  assert.match(r.source as string, /ocas\.ch\/.*2027/);
  for (const n of r.neutre as string[]) assert.ok(n && !/\d/.test(n), `formulation neutre attendue : « ${n} »`);
  assert.equal(r.outil, "2027-01-01", "une page dont un fait a basculé change de dateModified à la date d'effet");
  assert.equal(r.guide, "2026-12-22", "les jetons épinglés ne changent pas la page");
  assert.equal(r.impot, true);
  assert.equal(r.impotEs, true, "la période fiscale déclarée en 2027 reste 2026");
  assert.ok((r.sources as string[]).some((s) => /ocas\.ch\/.*2027 OCAS Genf/.test(s)), "la source du successeur suit la liste de sources de la page");
});

test("contenus : un bloc qui cite une valeur de l'année suivante épingle la valeur et l'année qu'il lui compare", () => {
  /* Sinon, après la bascule, « X en {{annee}} et Y dès le 1er janvier 2027 » devient « Y en 2027 et Y dès… ». */
  const fautes: string[] = [];
  for (const base of ["site/content", ...(STAGING ? ["content-staging"] : [])]) {
    for (const l of readdirSync(join(RACINE, base), { withFileTypes: true }).filter((d) => d.isDirectory())) {
      for (const f of readdirSync(join(RACINE, base, l.name)).filter((n) => n.endsWith(".md"))) {
        const md = readFileSync(join(RACINE, base, l.name, f), "utf8");
        /* Bloc = paragraphe, ligne de FAQ ou tableau entier. */
        for (const bloc of md.split(/\n(?!\|)|\n(?=[^|])/)) {
          for (const [, id, an] of bloc.matchAll(/\{\{fact:([a-z0-9_.-]+?)_(\d{4})(?:\|[a-z]+)?\}\}/g)) {
            for (const nu of [id, "annee.reference"])
              if (new RegExp(`\\{\\{fact:${nu!.replace(/\./g, "\\.")}(\\|(?!ref)[a-z]+)?\\}\\}`).test(bloc))
                fautes.push(`${base}/${l.name}/${f} : {{fact:${nu}}} non épinglé à côté de ${id}_${an}`);
          }
        }
      }
    }
  }
  assert.deepEqual([...new Set(fautes)], []);
});

test("avant l'échéance (22.12.2026) : valeurs 2026, fait à confirmer encore non publiable", () => {
  const r = aLaDate("2026-12-22", `
    const { resoudre } = await import(${JSON.stringify(url("src/lib/jetons.ts"))});
    const e = [];
    const seuil = resoudre("{{fact:lpp.seuil_entree}} {{fact:annee.reference}}", "fr", e);
    const e2 = [];
    resoudre("{{fact:vd.impot_benefice_taux_effectif}}", "fr", e2);
    console.log(JSON.stringify({ seuil, e, e2 }));`) as { seuil: string; e: string[]; e2: string[] };
  assert.equal(r.seuil, "CHF 22 680 2026");
  assert.deepEqual(r.e, []);
  assert.match(r.e2.join(), /non publiable/);
});

test("contrôle des jetons et échéances (scripts/check-content.mjs) : vert au 2.1.2027, rouge au 2.1.2028", () => {
  const lancer = (date: string) => spawnSync(process.execPath, ["--no-warnings", join(RACINE, "scripts/check-content.mjs")], { encoding: "utf8", env: { ...process.env, JUSTEO_BUILD_DATE: date } });
  const ok = lancer("2027-01-02");
  assert.equal(ok.status, 0, ok.stderr);
  const ko = lancer("2028-01-02");
  assert.equal(ko.status, 1);
  assert.match(ko.stderr, /expiré le 2027-12-31/);
});

test("calculateur : une table complète par année, faits du registre en vigueur l'année de la table", () => {
  assert.deepEqual(ANNEES_SOCIAL, [2026, 2027]);
  const parId = new Map(STAGING_FAITS.map((f) => [f.id, f]));
  // Tranche « 25–34 » : borne inférieure (âge à partir duquel), comme dans tests/unit/outils-faits.test.mts.
  const nombre = (v: unknown) => { const t = /^(\d+)\s*[–-]\s*\d+$/.exec(String(v).trim()); return t ? Number(t[1]) : Number(String(v).replace(/[\s ']/g, "").replace(",", ".")); };
  const forme = (o: unknown): unknown => (o && typeof o === "object" ? ("value" in o ? "fait" : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, forme(v)]))) : typeof o);
  for (const a of ANNEES_SOCIAL) {
    const s = social(a);
    assert.equal(s.year, a);
    assert.deepEqual(forme(s), forme(social(2026)), `${a} : structure incomplète`);
    for (const f of faitsSociaux(s).filter((x) => x.registry)) {
      const r = parId.get(f.registry!) as (Fait & { value?: unknown; status?: string }) | undefined;
      assert.ok(r, `${a} : ${f.registry} absent du registre`);
      assert.equal(nombre(r.value), f.value, `${a} : ${f.registry}`);
      assert.ok(!r.valid_until || r.valid_until >= `${a}-01-01`, `${a} : ${f.registry} expiré le ${r.valid_until}`);
      assert.ok(!r.valid_from || r.valid_from <= `${a}-12-31`, `${a} : ${f.registry} pas encore en vigueur`);
    }
  }
  assert.equal(anneeSocialePour("2026-12-31"), 2026);
  assert.equal(anneeSocialePour("2027-01-01"), 2027);
  assert.equal(anneeSocialePour("2028-03-01"), 2027);
  assert.equal(anneeSocialePour("2025-06-01"), 2026);
});

test("calculateur : seuils LPP 2027 appliqués à l'année choisie", () => {
  assert.equal(salaireCoordonne(23_000, 2026), 3_780, "2026 : au-dessus du seuil de 22 680, salaire coordonné minimal");
  assert.equal(salaireCoordonne(23_000, 2027), 0, "2027 : sous le seuil de 23 040");
  assert.equal(salaireCoordonne(100_000, 2027), 92_160 - 26_880);
  const r = (annee: number) => calculerCharges({ salaire: 100_000, periode: "an", canton: "GE", age: "35-44", lppPartEmployeur: 50, laaAp: null, laaAnp: null, fraisAdmin: null, enfants: 0, enfantsFormation: 0, masseGe: "jusqua2_5m", annee })!;
  assert.equal(r(2026).lignes.find((l) => l.id === "lpp")!.base, 90_720 - 26_460);
  assert.equal(r(2027).lignes.find((l) => l.id === "lpp")!.base, 65_280);
  assert.equal(r(2027).lignes.find((l) => l.id === "avsAiApg")!.salarie, r(2026).lignes.find((l) => l.id === "avsAiApg")!.salarie, "taux inchangés");
});

test("CI : reconstruction planifiée le 1er janvier à 00 h 30 (Zurich), déploiement seulement si DEPLOY_ENABLED", () => {
  const ci = readFileSync(join(RACINE, ".github/workflows/ci.yml"), "utf8");
  assert.match(ci, /^\s+schedule:\n\s+- cron: "30 23 31 12 \*"/m, "23 h 30 UTC le 31 décembre = 00 h 30 à Zurich le 1er janvier");
  const t = new Date(Date.UTC(2026, 11, 31, 23, 30));
  assert.equal(dateDeReference({}, t), "2027-01-01", "le build planifié prend la date du 1er janvier");
  // Déploiement : push ou bascule planifiée seulement, jamais workflow_dispatch (revue Codex, section 6).
  assert.match(ci, /deploy:[\s\S]*?if: github\.ref == 'refs\/heads\/main' && \(github\.event_name == 'push' \|\| github\.event_name == 'schedule'\) && vars\.DEPLOY_ENABLED == 'true'/);
});
