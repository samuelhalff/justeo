// Exemple d'accueil : dans le volume inclus du prix d'entrée de la comptabilité, frais unique d'ouverture compris.
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXEMPLE_ACCUEIL, exempleAccueil } from "../../src/lib/prix.ts";
import { ECRITURES_REFERENCE_AN } from "../../src/lib/outils/honoraires.ts";

test("exemple d'accueil : volume inclus, ouverture du dossier comprise", () => {
  /* Écritures annuelles (constat 4) ; affichées par mois sur Tarifs, donc multiple de 12. */
  assert.ok(EXEMPLE_ACCUEIL.pieces <= ECRITURES_REFERENCE_AN, `${EXEMPLE_ACCUEIL.pieces} écritures/an > ${ECRITURES_REFERENCE_AN}`);
  assert.equal(EXEMPLE_ACCUEIL.pieces % 12, 0);
  const r = exempleAccueil();
  assert.equal(r.auDelaVolume, false);
  assert.ok(r.lignes.some((l) => l.service === "ouverture" && l.periodicite === "unique"), "frais d'ouverture absent");
  assert.ok(r.unique && r.unique.min > 0);
});

/* Revue Codex du 22.12 (n° 7) : le seuil d'écritures du code doit être celui que la grille publie pour la comptabilité. */
import { TARIFS as GRILLE } from "../../src/lib/tarifs.ts";
test("seuil d'écritures = celui de la grille de comptabilité", () => {
  const txt = JSON.stringify(GRILLE.filter((x: { id: string }) => x.id.startsWith("comptabilite.")));
  assert.match(txt, new RegExp(`${ECRITURES_REFERENCE_AN} écritures`), `la grille ne mentionne pas ${ECRITURES_REFERENCE_AN} écritures`);
});
