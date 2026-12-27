// Nettoyage des envois PostHog (lib/posthog.ts, règle de lib/mesure-url.ts) : liens des éléments cliqués réduits au chemin publié, sans paramètres
// (revue Codex rev23, n° 1 : sélection de l'estimateur dans le lien de langue, reprise par l'autocapture).
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { chaineMesure, hrefMesure } from '../../src/lib/mesure-url.ts';

const B = 'https://justeo.ch/fr/contact/', O = 'https://justeo.ch';
/* Même parcours que nettoyer (lib/posthog.ts) pour ces trois clés. */
function nettoyer(o: Record<string, unknown>): void {
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === 'string') { if (k === '$elements_chain') o[k] = chaineMesure(v, B, O); else if (k === 'href' || k === 'attr__href') o[k] = hrefMesure(v, B, O); }
    else if (v && typeof v === 'object') nettoyer(v as Record<string, unknown>);
  }
}

test('autocapture : href, attr__href et $elements_chain sans paramètres de lien', () => {
  const lien = '/en/contact/?outil=estimation-honoraires&prestations=comptabilite,salaires,tva&suggerees=comptabilite&prestation=tva';
  const e = {
    $elements_chain: `a.lang:attr__data-lang="en"attr__href="${lien}"href="${lien}"nth-child="2";li:nth-child="2"`,
    $elements: [{ tag_name: 'a', href: lien, attr__href: lien, attr__class: 'x', $el_text: 'English' }],
  };
  nettoyer(e);
  const texte = JSON.stringify(e);
  assert.doesNotMatch(texte, /prestations|suggerees|salaires|comptabilite|outil=/, texte);
  assert.match(e.$elements_chain, /attr__href="https:\/\/justeo\.ch\/en\/contact\/"href="https:\/\/justeo\.ch\/en\/contact\/"nth-child="2";li/);
  assert.equal(e.$elements[0]!.href, 'https://justeo.ch/en/contact/');
  assert.equal(e.$elements[0]!.$el_text, 'English');
});

test('autocapture : lien externe réduit à son origine, mailto sans paramètres, guillemets échappés conservés', () => {
  const e = { $elements_chain: 'a:attr__href="https://exemple.org/x?y=1"href="mailto:a@b.ch?subject=Salaires"attr__title="dit \\"oui\\""' };
  nettoyer(e);
  assert.equal(e.$elements_chain, 'a:attr__href="https://exemple.org/"href="mailto:a@b.ch"attr__title="dit \\"oui\\""');
});
