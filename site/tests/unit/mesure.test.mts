// Adresses transmises à la mesure (revue Codex M3) : règle TypeScript (PostHog) et règle embarquée dans l'amorçage GA4
// (URL_JS) identiques ; aucune valeur saisie (nom, e-mail, téléphone) ne passe.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chemin, URL_JS, urlMesure } from "../../src/lib/mesure-url.ts";
import { bootstrapScript } from "../../src/lib/ga4-bootstrap.ts";
import { gaAutorise, phAutorise } from "../../src/lib/consent.ts";

const O = "https://justeo.ch";
const U = new Function(`${URL_JS};return U;`)() as (v: string, o: string) => string;
const cas: [string, string][] = [
  [`${O}/fr/contact/?prestation=tva&email=a@b.ch`, `${O}/fr/contact/`],
  [`${O}/fr/?utm_source=Google&utm_medium=cpc&utm_campaign=jean.dupont`, `${O}/fr/?utm_source=google&utm_medium=cpc`],
  [`${O}/fr/?utm_source=079-123-45-67-CH`, `${O}/fr/`],
  [`${O}/fr/?utm_source=chatgpt.com`, `${O}/fr/?utm_source=chatgpt.com`],
  [`${O}/fr/jean.dupont@example.ch/`, `${O}/404/`],
  [`${O}/fr/0791234567/`, `${O}/404/`],
  [`${O}/fr/services/comptabilite/`, `${O}/fr/services/comptabilite/`],
  [`${O}/fr/jean-dupont/`, `${O}/404/`],
  [`${O}/fr/079-123-45-67/`, `${O}/404/`],
  [`${O}/zz/client-abc/`, `${O}/404/`],
  [`${O}/fr/services`, `${O}/fr/services/`],
  [`${O}/`, `${O}/`],
  ["https://exemple.ch/profil/jean.dupont@example.ch?x=1", "https://exemple.ch/"],
  ["javascript:alert(1)", ""],
  ["pas une adresse", ""],
];

test("urlMesure : chemins du site, campagnes en liste fermée, référent externe réduit à l'origine", () => {
  for (const [entree, attendu] of cas) assert.equal(urlMesure(entree, O), attendu, entree);
  assert.equal(chemin("/de/ratgeber/erster-mitarbeiter/"), "/de/ratgeber/erster-mitarbeiter/");
  assert.equal(chemin("/fr/a/b/c/d/e/"), "/404/");
  // Contre-revue Codex M3 : une forme plausible ne suffit pas, seule une page publiée est gardée.
  for (const x of ["/fr/jean-dupont/", "/fr/079-123-45-67/", "/zz/client-abc/", "/fr/services/jean-dupont/"]) assert.equal(chemin(x), "/404/", x);
  assert.equal(chemin("/fr/services"), "/fr/services/");
});

test("URL_JS (amorçage GA4) donne exactement le même résultat que urlMesure", () => {
  for (const [entree] of cas) assert.equal(U(entree, O), urlMesure(entree, O), entree);
});

test("amorçage GA4 : aucune exception par fuseau horaire, refus prioritaire, hôtes de production seulement", () => {
  const s = bootstrapScript("G-TEST123");
  assert.doesNotMatch(s, /Zurich|timeZone|region/);
  // Statistiques par défaut, aucune mesure après « Refuser » (décision Sam 25.12.2026).
  assert.match(s, /analytics_storage:gr\?'granted':'denied'/);
  assert.match(s, /if\(!c&&!l\)return true;/);
  assert.match(s, /'ga-disable-'\+"G-TEST123"/);
  for (const k of ["ad_storage", "ad_user_data", "ad_personalization"]) assert.match(s, new RegExp(`${k}:'denied'`));
  assert.match(s, /\["justeo\.ch","www\.justeo\.ch"\]/);
  assert.doesNotThrow(() => new Function(s));
});

test("consentement : outil autorisé sans choix, coupé par tout choix qui l'exclut", () => {
  assert.equal(gaAutorise(null), true); assert.equal(phAutorise(null), true);
  for (const c of ["all", "ga"] as const) assert.equal(gaAutorise(c), true, c);
  for (const c of ["none", "ph"] as const) assert.equal(gaAutorise(c), false, c);
  for (const c of ["all", "ph"] as const) assert.equal(phAutorise(c), true, c);
  for (const c of ["none", "ga"] as const) assert.equal(phAutorise(c), false, c);
});
