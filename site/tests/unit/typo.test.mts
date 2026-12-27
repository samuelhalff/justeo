// Typographie au rendu (src/lib/typo.ts) et format CHF des outils : cas positifs et négatifs indépendants du garde-fou HTML.
import { test } from "node:test";
import assert from "node:assert/strict";
import { articleHtml, chiffresCles, exposants, guideHtml, nombres, typo } from "../../src/lib/typo.ts";
import { formatChf } from "../../src/lib/outils/format.ts";

test("nombres : milliers joints par ’, CHF insécable, citations RS", () => {
  assert.equal(nombres("capital de CHF 20 000"), "capital de CHF 20’000");
  assert.equal(nombres("1 250 000 francs"), "1’250’000 francs");
  assert.equal(nombres("20 000"), "20’000");
  assert.equal(nombres("(art. 773 CO (RS 220))"), "(art. 773 CO, RS 220)");
});

test("nombres : ne touche ni téléphones, ni dates, ni attributs HTML", () => {
  assert.equal(nombres("+41 22 123 45 67"), "+41 22 123 45 67");
  assert.equal(nombres("2026-12-22"), "2026-12-22");
  assert.equal(nombres('<a href="/x?a=1 000" aria-label="1 000">1 000</a>'), '<a href="/x?a=1 000" aria-label="1 000">1’000</a>');
  assert.equal(nombres("l'an 2026 et 31 mars"), "l'an 2026 et 31 mars");
});

test("typo (fr) : apostrophes, y compris encodées, hors balises", () => {
  assert.equal(typo("fr", "l'impôt"), "l’impôt");
  assert.equal(typo("fr", "<p>d&#39;un</p>"), "<p>d’un</p>");
  assert.equal(typo("fr", '<a href="https://a.ch/a&#39;b">x</a>'), '<a href="https://a.ch/a&#39;b">x</a>');
  assert.equal(typo("en", "don't"), "don't");
});

test("formatChf : arrondi au centime sans erreur binaire", () => {
  assert.equal(formatChf("fr", 4981.655, 2), "CHF 4’981.66");
  assert.equal(formatChf("fr", 1.005, 2), "CHF 1.01");
  assert.equal(formatChf("de", -1234.5, 2), "CHF -1’234.50");
  assert.equal(formatChf("fr", 20000), "CHF 20’000");
});

test("articles : exposants, durées et références sans toucher les liens", () => {
  const html = '<a href="/1er/">1er janvier</a> (art. 6quater RAVS) dans les 3 jours ouvrables';
  assert.equal(articleHtml("en", html), html);
  assert.equal(articleHtml("fr", html), '<a href="/1er/">1<sup>er</sup> janvier</a> <span class="ref">(art. 6<sup>quater</sup> RAVS)</span> dans les 3\u00a0jours ouvrables');
});

test("repères chiffrés : valeurs alignées, autres listes préservées", () => {
  const list = "<ul><li>Seuil · valeur (année), autre (année)</li></ul>";
  assert.equal(chiffresCles(list), '<ul class="facts"><li><span>Seuil</span><strong><span>valeur (année)</span> <span>autre (année)</span></strong></li></ul>');
  const mixte = "<ul><li>Texte</li><li>A · B</li></ul>";
  assert.equal(chiffresCles(mixte), mixte);
});

test("citations cantonales sans parenthèses imbriquées et notes longues réversibles", () => {
  const texte = "(art. 27 LAF-GE (rsGE J 5 10) ; RAF (rsGE J 5 10.01))";
  assert.equal(articleHtml("fr", texte), '<span class="ref">(art. 27 LAF-GE, rsGE J 5 10 ; RAF, rsGE J 5 10.01)</span>');
  const long = "Accord franco-suisse sur la compensation financière relative aux frontaliers";
  const guide = guideHtml("fr", "(" + long + ")");
  assert.match(guide, /id="appel-1"><a href="#note-1"/);
  assert.ok(guide.includes('id="note-1">' + long + ' <a href="#appel-1"'));
  assert.equal(typo("de", "Monats- und Jahresbudget, Quartals-, Halbjahres- oder Jahresabrechnung"), "Monats- und Jahresbudget, Quartals-, Halbjahres- oder Jahresabrechnung");
});

test("références imbriquées : un niveau de parenthèses internes reste dans .ref et part en note si long", () => {
  assert.equal(articleHtml("fr", "(art. 3 al. 1 LIFD (RS 642.11))"), '<span class="ref">(art. 3 al. 1 LIFD, RS 642.11)</span>');
  assert.equal(articleHtml("fr", "(art. 3 LIFD (version 2025))"), '<span class="ref">(art. 3 LIFD (version 2025))</span>');
  const long = "art. 3 al. 1 let. a LIFD (dans sa version en vigueur au 1er janvier 2027) et art. 5 LHID";
  const guide = guideHtml("fr", "<p>Texte (" + long + ").</p>");
  assert.ok(guide.startsWith('<p>Texte <sup id="appel-1"><a href="#note-1">[1]</a></sup>.</p>'), guide);
  assert.ok(guide.includes('<li id="note-1">art. 3 al. 1 let. a LIFD (dans sa version en vigueur au 1<sup>er</sup> janvier 2027) et art. 5 LHID <a href="#appel-1">↑</a></li>'), guide);
  const court = guideHtml("fr", "(art. 3 LIFD (version 2025))");
  assert.equal(court, '<span class="ref">(art. 3 LIFD (version 2025))</span>');
  assert.equal(articleHtml("fr", "(voir la note (a))"), "(voir la note (a))");
});

test("ordinaux (fr) : une seule graphie 1er, 1re, 2e, 3e, en exposant dans les articles", () => {
  assert.equal(typo("fr", "le 2ème pilier, la 1ère année, le 3° alinéa, les 2èmes, la 1ere fois, le 2eme mois, le 3è"), "le 2e pilier, la 1re année, le 3e alinéa, les 2es, la 1re fois, le 2e mois, le 3e");
  assert.equal(typo("fr", "1er janvier, 13e salaire, 20°C, 20 °C, n° 3, 2026"), "1er janvier, 13e salaire, 20°C, 20 °C, n° 3, 2026");
  assert.equal(typo("fr", '<a href="/2ème/">2ème</a>'), '<a href="/2ème/">2e</a>');
  assert.equal(typo("en", "2ème"), "2ème");
  assert.equal(articleHtml("fr", "la 1ère et les 2èmes années, les 1ers"), "la 1<sup>re</sup> et les 2<sup>es</sup> années, les 1<sup>ers</sup>");
  assert.equal(articleHtml("fr", "A1er B2e 2026"), "A1er B2e 2026");
});

test("exposants : découpe pour un rendu sans HTML (FAQ)", () => {
  assert.deepEqual(exposants("fr", "Le 1er et la 2e, art. 6quater, A1er, 2026"), ["Le 1", "er", " et la 2", "e", ", art. 6", "quater", ", A1er, 2026"]);
  assert.deepEqual(exposants("en", "1st and 2e"), ["1st and 2e"]);
});
