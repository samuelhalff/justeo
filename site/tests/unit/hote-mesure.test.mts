// Mesure (GA4, PostHog) seulement sur les hôtes de production : une seule règle, lib/mesure-url.ts (hoteMesure), reprise
// telle quelle par le script d'amorçage GA4 (HOTE_JS). Le 22.12.2026, 48 sessions GA4 venaient de 127.0.0.1.
import { test } from "node:test";
import assert from "node:assert/strict";
import { HOTE_JS, hoteMesure, mesureSurCetHote } from "../../src/lib/mesure-url.ts";
import { bootstrapScript } from "../../src/lib/ga4-bootstrap.ts";

const OUI = ["justeo.ch", "www.justeo.ch", "JUSTEO.CH", "Www.Justeo.Ch"];
const NON = ["justeo.ch.", "localhost", "127.0.0.1", "::1", "[::1]", "0.0.0.0", "10.0.0.5", "192.168.1.20", "172.16.4.1", "preview.justeo.ch",
  "justeo-ch.pages.dev", "staging.justeo.ch", "justeo.ch.example.com", "evil-justeo.ch", "example.com", "", null, undefined];
const H = new Function(`${HOTE_JS};return H;`)() as (h: unknown) => boolean;

test("hôte de production mesuré : apex et www seulement, sans égard à la casse", () => {
  for (const h of OUI) assert.equal(hoteMesure(h), true, h);
  for (const h of NON) assert.equal(hoteMesure(h), false, String(h));
});

test("le script d'amorçage GA4 applique la même règle", () => {
  for (const h of OUI) assert.equal(H(h), true, h);
  for (const h of NON) assert.equal(H(h), false, String(h));
  assert.ok(bootstrapScript("G-TEST").includes(HOTE_JS));
});

/* Exécute le script d'amorçage sur un hôte donné et dit si la mesure y est coupée. */
function interne(hostname: string): boolean {
  const w: Record<string, unknown> = { dataLayer: [], localStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
  const d = { cookie: "", referrer: "", readyState: "loading", addEventListener() {}, createElement: () => ({}), head: { appendChild() {} } };
  new Function("window", "document", "location", "addEventListener", "removeEventListener", "setTimeout", bootstrapScript("G-TEST"))(
    w, d, { hostname, search: "", href: `https://${hostname}/fr/`, origin: `https://${hostname}` }, () => {}, () => {}, () => 0);
  return w.__mesureInterne === true;
}
test("amorçage GA4 : coupé hors production, actif sur justeo.ch et www", () => {
  for (const h of ["justeo.ch", "www.justeo.ch"]) assert.equal(interne(h), false, h);
  for (const h of ["localhost", "127.0.0.1", "[::1]", "192.168.1.20", "preview.justeo.ch"]) assert.equal(interne(h), true, h);
});

test("rendu serveur (pas de window) : pas de mesure", () => {
  assert.equal(typeof window, "undefined");
  assert.equal(mesureSurCetHote(), false);
});
