// Revue rev26 : la mesure ne reçoit que des noms d'événements (I8) et le code client n'utilise pas d'assertion arrière (I5).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { sansSaisies } from '../../src/lib/analytics-cles.ts';
import { chaineMesure } from '../../src/lib/mesure-url.ts';

test('I8 : aucune sélection du visiteur ne passe le filtre de mesure', () => {
  const p = sansSaisies({ tool_name: 'cout-creation', tool_action: 'calcul', form_id: 'contact', canton: 'GE', forme: 'sa', notaire: true, tranche_age: '25-34', periode: 'mois', service: 'tva', source_tool: 'honoraires', language: 'fr', method: 'contact_form' });
  assert.deepEqual(p, { tool_name: 'cout-creation', tool_action: 'calcul', form_id: 'contact' });
});

function fichiers(d: string): string[] {
  return readdirSync(d).flatMap((n) => { const c = join(d, n); return statSync(c).isDirectory() ? fichiers(c) : /\.tsx?$/.test(n) ? [c] : []; });
}

test('I8 : les appels de mesure du code client ne transmettent aucune sélection', () => {
  const interdits = /\b(canton|forme|notaire|age|tranche|periode|period|service|source_tool|prestation|language|entite)\s*[:,}]/;
  for (const f of fichiers('src/components')) {
    const s = readFileSync(f, 'utf8');
    for (const m of s.matchAll(/\b(mesurer|track|trackLeadOnce)\(([^;]*?)\);/g)) assert.doesNotMatch(m[2] ?? "", interdits, `${f} : ${m[0]}`);
  }
});

test('I5 : chaîne PostHog nettoyée sans assertion arrière, data-href intact', () => {
  const B = 'https://justeo.ch/fr/', O = 'https://justeo.ch';
  const v = 'a:attr__data-href="https://justeo.ch/fr/contact/?t=1"attr__href="https://justeo.ch/fr/contact/?t=1"href="https://justeo.ch/fr/contact/?t=1"';
  assert.equal(chaineMesure(v, B, O), 'a:attr__data-href="https://justeo.ch/fr/contact/?t=1"attr__href="https://justeo.ch/fr/contact/"href="https://justeo.ch/fr/contact/"');
  assert.doesNotMatch(readFileSync('src/lib/mesure-url.ts', 'utf8'), /\(\?<[=!]/);
});

test('revue rev27 : la page confidentialité décrit la mesure réelle, sans sélection du visiteur, 5 langues', () => {
  const interdits = /prestation choisi|service chosen|gewählten (Dienstleistung|Leistungsart)|servicio elegido|serviço escolhido|tranche d'âge,|age band,|Altersgruppe,|tramo de edad,|escalão etário,/;
  for (const l of ['fr', 'en', 'de', 'es', 'pt']) {
    const s = readFileSync(join('content', l, 'confidentialite.md'), 'utf8');
    assert.doesNotMatch(s, interdits, l);
    assert.equal((s.match(/(identifiant du formulaire|form identifier|Kennung des Formulars|identificador del formulario|identificador do formulário)/g) ?? []).length, 2, l);
  }
});
