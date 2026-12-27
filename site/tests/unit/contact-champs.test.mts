// Champs envoyés à Formspark : libellés français de la notification, dans l'ordre demandé, Estimation et Outil
// seulement s'ils sont remplis, objet fixé par _email.subject, « Email » pour l'adresse de réponse.
import { test } from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { chargeUtile, ESTIMATION_FR, NOMS, OBJET } from "../../src/lib/contact-champs.ts";

const d = { nom: "A", societe: "", telephone: "", email: "a@b.ch", prestation: "tva", message: "Bonjour", consentement: "oui", consentement_version: "fr-2026-12-22-abcdef12", langue: "fr", page: "/fr/contact/" };

test("ordre et libellés de la notification", () => {
  assert.deepEqual(Object.keys(chargeUtile(d, "", "")), ["Nom", "Société", "Tél", "Email", "Prestation", "Message", "Langue", "Page", "Consentement", "Version consentement", "_email"]);
  assert.deepEqual(Object.keys(chargeUtile(d, "charges-sociales", "Genève")).slice(6, 8), ["Estimation", "Outil"]);
  assert.deepEqual(chargeUtile(d, "", "")._email, { subject: OBJET });
  assert.equal(OBJET, "Nouvelle demande - justeo.ch");
  assert.match(NOMS.email, /^e?mail$/i, "Formspark : adresse de réponse par un champ mail/email");
});

test("notification : aucune prestation présentée comme choisie, résumé dit comme estimation du visiteur (passe 11)", () => {
  const c = chargeUtile(d, "estimation-honoraires", "Sàrl · Tenue de la comptabilité");
  assert.ok(!Object.keys(c).some((k) => /choisi/i.test(k)), "champ de prestations choisies");
  assert.ok(!Object.values(NOMS).some((n) => /choisi/i.test(n)));
  assert.equal(c["Estimation"], `${ESTIMATION_FR}Sàrl · Tenue de la comptabilité`);
  assert.match(ESTIMATION_FR, /visiteur.*hypothèses à confirmer/);
  assert.ok(!("Estimation" in chargeUtile(d, "estimation-honoraires", "")), "estimation vide omise, sans libellé seul");
  assert.equal(chargeUtile(d, "estimation-honoraires", "x")["Prestation"], "tva", "seule la prestation choisie dans le formulaire");
});

test("adresse de réponse : forme local@domaine.extension, sans espace, point doublé ni ponctuation finale (revue du 23.12)", async () => {
  const { emailValide } = await import("../../src/lib/contact-champs.ts");
  for (const ok of ["test@example.ch", "jean.dupont+offre@sous.domaine.ch", "a_b-c@exemple-x.com", "anne@müller.ch", "x@exemple.xn--p1ai", "PRENOM@EXEMPLE.CH"])
    assert.equal(emailValide(ok), true, ok);
  for (const ko of ["test@example..ch", "test@example.ch,", "test@example.ch.", "test@example.c", "test@example", "test@.example.ch", "test@-exemple.ch", "test@exemple-.ch",
    ".test@example.ch", "test.@example.ch", "te..st@example.ch", "te st@example.ch", "test@exa mple.ch", "test@@example.ch", "@example.ch", "test@example.ch;autre@example.ch", "test@example.12", ""])
    assert.equal(emailValide(ko), false, ko);
});

test("adresse e-mail : IDN, punycode et longueurs (revue Codex du 23.12)", async () => {
  const { emailValide } = await import("../../src/lib/contact-champs.ts");
  for (const ok of ["anne@m\u00fcller.ch", "anne@mu\u0308ller.ch", "a@exemple.\u092d\u093e\u0930\u0924", "a@xn--mller-kva.ch", `${"a".repeat(64)}@exemple.ch`, `a@${"b".repeat(63)}.ch`])
    assert.equal(emailValide(ok), true, ok);
  for (const ko of ["a@xn--a.ch", "a@example.xn--abc-", `${"a".repeat(65)}@exemple.ch`, `a@${"b".repeat(64)}.ch`, "a@exemple", "a@1.2.3.4", "a@exemple.ch/x", "@exemple.ch"])
    assert.equal(emailValide(ko), false, ko);
});

test("délai de réponse décidé (passe 11) : fait interne, repris dans la confirmation et la note du formulaire, 5 langues", async () => {
  const { readFileSync } = await import("node:fs");
  const lire = (x: string) => JSON.parse(readFileSync(new URL(x, import.meta.url), "utf8"));
  const fait = (lire("../../src/data/facts.json").faits as { id: string; display: string; status: string }[]).find((f) => f.id === "politique.delai_reponse");
  assert.equal(fait?.status, "DECISION_INTERNE");
  for (const l of ["fr", "en", "de", "es", "pt"]) {
    const d = l === "fr" ? fait!.display : lire(`../../src/data/facts-i18n/${l}.json`)["politique.delai_reponse"].display;
    const f = lire(`../../src/i18n/${l}/ui.json`).form;
    assert.ok(f.okText.includes(d) && f.notice.includes(d), `${l} : « ${d} » absent de la confirmation ou de la note`);
    assert.ok(readFileSync(new URL(`../../content/${l}/contact.md`, import.meta.url), "utf8").includes("{{fact:politique.delai_reponse}}"), `${l} : page contact sans le délai`);
    /* Première réponse, jamais l'offre, dans le délai (revue codex du 24.12) ; même mention sur la page « comment ça marche ». */
    const premiere = { fr: "Première réponse", en: "First reply", de: "Erste Antwort", es: "Primera respuesta", pt: "Primeira resposta" }[l]!;
    assert.ok(f.okText.includes(premiere) && f.notice.includes(premiere), `${l} : délai sans « ${premiere} »`);
    assert.ok(readFileSync(new URL(`../../content/${l}/comment-ca-marche.md`, import.meta.url), "utf8").includes("{{fact:politique.delai_reponse}}"), `${l} : déroulement sans le délai`);
  }
});

test('revue rev27 : liens secondaires des prestations et guides vers les calculateurs avec leur origine, 5 langues', () => {
  const GUIDES: Record<string, string> = { 'guide-premier-employe': 'salaires', 'guide-creer-sarl-geneve': 'creation-entreprise' };
  for (const l of ['fr', 'en', 'de', 'es', 'pt']) for (const f of readdirSync(join('content', l))) {
    const id = f.replace(/\.md$/, '');
    const q = id.startsWith('service-') ? id.slice(8) : GUIDES[id];
    if (!q) continue;
    const s = readFileSync(join('content', l, f), 'utf8');
    for (const m of s.matchAll(/(?:\]\(|href: ")(\/[a-z]{2}\/outils\/[a-z0-9-]+\/[^)"\s]*)/g)) assert.ok(m[1]!.endsWith(`?prestation=${q}`), `${l}/${f} : ${m[1]}`);
  }
});

test('revue rev29 : attribut pattern de l’adresse aligné sur emailValide, drapeaux u et v', async () => {
  const { EMAIL_PATTERN, emailValide } = await import('../../src/lib/contact-champs.ts');
  const cas = ['a@b.ch', 'prenom.nom@exemple.ch', 'x+y@sub.exemple.ch', 'a@müller.ch', 'sam..sam@mail.ch', '.a@b.ch', 'a.@b.ch', 'a@exemple..ch', 'a@b.c', 'a@exemple.ch,', 'a@-b.ch', 'a b@c.ch', '@b.ch', 'a@b', `${'a'.repeat(32)}.${'b'.repeat(32)}@c.ch`, `${'a'.repeat(31)}.${'b'.repeat(32)}@c.ch`, `${'a'.repeat(65)}@c.ch`];
  for (const f of ['u', 'v']) {
    const r = new RegExp(`^(?:${EMAIL_PATTERN})$`, f);
    for (const c of cas) assert.equal(r.test(c), emailValide(c), `${f} : ${c}`);
  }
});
