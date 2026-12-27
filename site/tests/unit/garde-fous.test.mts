import { test } from "node:test";
import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const root = join(import.meta.dirname, "../../..");
const scripts = join(root, "scripts");
const { checkContent } = await import(join(scripts, "check-content.mjs"));
const { page, shingles, jaccard, compare, references } = await import(join(scripts, "check-similarity.mjs"));

function fixture(files: Record<string, string>, run: (dir: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), "justeo-check-"));
  try {
    for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
    run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function lint(files: Record<string, string>, ...failures: string[]) {
  fixture(files, dir => {
    const result = spawnSync(process.execPath, [join(scripts, "lint-style.mjs"), dir], { encoding: "utf8" });
    assert.equal(result.status, failures.length ? 1 : 0, result.stderr);
    for (const expected of failures) assert.ok(result.stderr.includes(expected), expected + "\n" + result.stderr);
  });
}

test("YAML et JSON imbriqués, descriptions, questions isolées et liens", () => {
  lint({
    "fr.md": "---\ntitle: 'Quel prix ? | Justeo'\nh1: Une fiduciaire complète\ndescription: Voici ce que prévoit la loi\nfaq:\n  - q: Qui fait quoi ?\n    a: Voici ce qu’ils comprennent\n---\n",
    "en.json": JSON.stringify({ header: [{ link: "Who does what", heroTitle: "Tax?" }], note: "What the CO requires" }),
    "q.md": "---\nquestion: Quand ?\n---\n",
  }, "[title]", "[h1]", "[description]", "[faq.0.q]", "[faq.0.a]", "[header.0.link]", "[header.0.heroTitle]", "[note]", "[question]");
  lint({ "a.json": '{"Who does what":"Roles","faq":[{"q":"Why?"}]}', "a.md": "---\ntitle: TVA\nfaq:\n  - q: Quand ?\n    a: En 2027\n---\n## FAQ\n### Où ?" });
  lint({ "bad.md": "---js\nthrow new Error()\n---" }, "non YAML");
  lint({ "a.md": "## FAQ\n### Où ?\n## Délais\n### Quand ?" }, "Quand ?");
});

test("HTML décodé, attributs dans un ordre quelconque, exemption limitée à la FAQ", () => {
  lint({ "a.html": `<title>Prix&#63; | Justeo</title><meta content="Ce qu&rsquo;ils comprennent" name="description">
      <h1>Quelle <em>TVA</em> ?</h1><h2>Qui fait quoi</h2><h3>Quand ?</h3>` },
    "[TITLE]", "[description]", "[H1]", "[H2]", "[H3]");
  lint({ "faq.html": '<h2>FAQ</h2><h3>Quand ?</h3><section class="faq-wrap"><h3>Où ?</h3></section>' });
  lint({ "faq.html": '<section id="faq"><h1>Quand ?</h1></section><h3>Où ?</h3>' }, "[H1]", "[H3]");
});

test("copie relevée par Sam (méta-discours, rôles, étiquettes de prix) interdite en FR, EN et DE", () => {
  const slop = ["grille publiée", "Rôles de chacun", "Calculé avec la grille", "une fois, HT", "quelques lignes suffisent",
    "Du formulaire à la signature", "fiduciaire partenaire", "published price list", "a few lines are enough", "partner fiduciary",
    "veröffentlichte Preisliste", "wenige Zeilen genügen", "Partner-Treuhand"];
  lint(Object.fromEntries(slop.map((s, i) => [i + ".md", `Texte : ${s}.`])), ...slop);
  lint({ "a.md": "Le forfait commence à dès CHF 149 HT par mois." }, "à dès");
  lint({ "ok.md": "Comptabilité et comptes annuels dès CHF 149 HT par mois. Les tarifs sont publiés sur la page tarifs." });
});

test("contenu inachevé interdit sur les pages indexables, dates relatives dans les cinq langues", () => {
  const markers = ["sera complété", "à compléter", "TODO", "lorem", "[à confirmer]"];
  const dates = ["l'année prochaine", "au premier janvier prochain", "next year", "nächstes Jahr", "próximo año", "ano seguinte"];
  const files = Object.fromEntries([...markers, ...dates].map((s, i) => [i + ".md", s]));
  lint({ ...files, "a.html": "<main>À compléter</main>" }, ...markers, ...dates, "À compléter");
  lint({ "a.md": "---\nindexable: false\n---\nTODO", "b.html": '<meta name="robots" content="noindex, follow"><p>lorem</p>', "es.md": "todo incluido en 2027" });
  lint({ "a.md": "---\nindexable: false\n---\nl’année prochaine" }, "date relative");
});

test("jetons des deux arborescences, modes, champs, identifiants composés et inconnus", () => {
  const facts = [{ id: "a.b" }], tarifs = [{ id: "c.d", affichage: "CHF 50" }];
  const pages = [["site/content/fr/a.md", "{{fact:a.b|ref}} {{tarif:c.d.affichage}}"], ["content-staging/de/b.md", "{{tarif:c.d}} {{fact:a.b}}"]];
  assert.deepEqual(checkContent(facts, tarifs, pages, "2026-01-01").errors, []);
  pages.push(["site/content/pt/a.md", "{{fact:absent|source}}"], ["content-staging/es/b.md", "{{tarif:x.y.affichage}} {{tarif:c.d.absent}}"]);
  const errors = checkContent(facts, tarifs, pages, "2026-01-01").errors;
  assert.equal(errors.length, 3);
  assert.match(errors.join("\n"), /pt\/a.md.*absent/);
  assert.match(errors.join("\n"), /es\/b.md.*x.y/);
});

test("échéance inclusive, rapport des successeurs, faits utilisés ou non et dates impossibles", () => {
  const facts = [{ id: "taux", valid_for: "2026 (montant annuel)" }, { id: "taux_2027", valid_for: "2027" }];
  const pages = [["fr/a.md", "{{fact:taux|ref}}"]];
  const active = checkContent(facts, [], pages, "2026-12-31");
  assert.deepEqual(active.errors, []);
  assert.match(active.report[0], /taux → taux_2027/);
  assert.match(checkContent(facts, [], pages, "2027-01-01").errors[0], /expiré.*fr\/a.md/);
  assert.equal(checkContent(facts, [], [], "2028-01-01").errors.length, 2);
  const dated = [{ id: "x", valid_for: "2026", valid_until: "2026-02-01" }];
  assert.deepEqual(checkContent(dated, [], [], "2026-02-01").errors, []);
  assert.match(checkContent(dated, [], [], "2026-02-02").errors[0], /expiré/);
  assert.match(checkContent([{ id: "x", valid_until: "2026-02-30" }], [], [], "2026-01-01").errors[0], /invalide/);
});

test("le prebuild déduit les échéances sans écriture et la migration conserve les dates explicites", () => {
  fixture({}, dir => {
    const file = join(dir, "scripts/check-content.mjs");
    mkdirSync(join(dir, "scripts"));
    copyFileSync(join(scripts, "check-content.mjs"), file);
    /* check-content.mjs importe les règles de périodes du site (site/src/lib/periodes.ts). */
    mkdirSync(join(dir, "site/src/lib"), { recursive: true });
    copyFileSync(join(scripts, "..", "site/src/lib/periodes.ts"), join(dir, "site/src/lib/periodes.ts"));
    const data = join(dir, "site/src/data");
    mkdirSync(data, { recursive: true });
    mkdirSync(join(dir, "site/content/fr"), { recursive: true });
    mkdirSync(join(dir, "content-staging/de"), { recursive: true });
    const facts = join(data, "facts.json");
    const original = JSON.stringify({ faits: [
      { id: "a", valid_for: "2026" }, { id: "b", valid_for: "2027" },
      { id: "c", valid_for: "2026", valid_until: "2026-01-31" }, { id: "d", valid_for: "en vigueur" },
    ] });
    writeFileSync(facts, original);
    writeFileSync(join(data, "tarifs.json"), '{"tarifs":[]}');
    writeFileSync(join(dir, "content-staging/de/tarif.md"), "{{tarif:absent}}");
    const run = spawnSync(process.execPath, [file], { encoding: "utf8" });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /content-staging\/de\/tarif.md.*absent/);
    assert.equal(readFileSync(facts, "utf8"), original);
    const migration = spawnSync(process.execPath, [file, "--write-dates"]);
    assert.equal(migration.status, 1, "la migration ne dispense pas du contrôle des jetons");
    const dates = JSON.parse(readFileSync(facts, "utf8")).faits.map((f: { valid_until?: string }) => f.valid_until);
    assert.deepEqual(dates, ["2026-12-31", "2027-12-31", "2026-01-31", undefined]);
  });
});

test("mentions interdites dans un brouillon de staging", () => {
  fixture({ "test.md": "Page publiée" }, dir => {
    const scan = () => spawnSync("bash", [join(scripts, "check-forbidden.sh"), dir], {
      env: { ...process.env, FORBIDDEN_PATTERNS: "motif-factice" },
    }).status;
    assert.equal(scan(), 0);
    writeFileSync(join(dir, "test.md"), "Motif-factice");
    assert.equal(scan(), 1);
  });
});

test("raison sociale (motif legal:) admise dans le seul texte des pages légales, bloquée partout ailleurs", () => {
  const md = (corps: string, fm = "title: \"Mentions légales\"") => `---\nslug: "mentions-legales"\n${fm}\n---\n\n${corps}\n`;
  const html = (head: string, body: string) => `<html><head>${head}</head><body>${body}</body></html>`;
  const base = {
    "site/content/fr/mentions-legales.md": md("Justeo est une marque de Societe-Factice SA."),
    "site/content/en/confidentialite.md": md("Controller: Societe-Factice SA."),
    "site/content/de/cookies.md": md("Verantwortlich: Societe-Factice SA."),
    "site/out/fr/mentions-legales/index.html": html('<title>Mentions légales</title><script type="application/ld+json">{"@type":"Organization","name":"Justeo"}</script>', "<p>Societe-Factice SA</p>"),
    "site/out/fr/mentions-legales/index.txt": "Societe-Factice SA",
    "site/out/fr/index.html": html("<title>Justeo</title>", "<p>Accueil</p>"),
    "site/out/sitemap.xml": "<urlset></urlset>",
    "site/out/llms.txt": "# Justeo",
  };
  const env = { ...process.env, FORBIDDEN_PATTERNS: "legal:Societe-Factice\nmotif-general" };
  const scan = (files: Record<string, string>) => {
    let r: { status: number | null; stdout: string } = { status: null, stdout: "" };
    fixture({}, dir => {
      for (const [f, c] of Object.entries(files)) { mkdirSync(join(dir, f, ".."), { recursive: true }); writeFileSync(join(dir, f), c); }
      const x = spawnSync("bash", [join(scripts, "check-forbidden.sh"), dir], { env: { ...env, CHECK_FORBIDDEN_BASE: dir }, encoding: "utf8" });
      r = { status: x.status, stdout: x.stdout };
    });
    return r;
  };
  assert.equal(scan(base).status, 0, "texte des pages légales (source, HTML, charge RSC) admis");
  const bloque = (f: string, c: string, msg: string) => {
    const r = scan({ ...base, [f]: c });
    assert.equal(r.status, 1, msg);
    assert.match(r.stdout, new RegExp(f.replace(/[.]/g, "\\.") + "$", "m"), msg);
  };
  bloque("site/out/sitemap.xml", "<urlset><loc>Societe-Factice</loc></urlset>", "plan du site");
  bloque("site/out/llms.txt", "# Justeo, Societe-Factice SA", "llms.txt");
  bloque("site/out/fr/index.html", html("<title>Justeo</title>", "<p>Societe-Factice SA</p>"), "page indexée");
  bloque("site/out/fr/mentions-legales/index.html", html('<script type="application/ld+json">{"legalName":"Societe-Factice SA"}</script>', "<p>x</p>"), "JSON-LD d'une page légale");
  bloque("site/out/fr/mentions-legales/index.html", html("<title>x</title>", '<p>x</p><script type="application/ld+json">{"legalName":"Societe-Factice SA"}</script>'), "JSON-LD dans le body");
  bloque("site/out/fr/mentions-legales/index.html", html('<meta property="og:description" content="Societe-Factice SA">', "<p>x</p>"), "Open Graph d'une page légale");
  bloque("site/content/fr/mentions-legales.md", md("x", 'description: "Societe-Factice SA"'), "front matter (title, description, OG, JSON-LD)");
  bloque("site/content/fr/service-comptabilite.md", md("Societe-Factice SA"), "autre contenu");
  bloque("content-staging/fr/mentions-legales.md", md("Societe-Factice SA"), "staging non admis");
  bloque("content-staging/content/fr/cookies.md", md("Societe-Factice SA"), "chemin imitant content/ hors racine");
  bloque("archive/site/out/fr/mentions-legales/index.html", html("<title>x</title>", "<p>Societe-Factice SA</p>"), "copie hors site/out");
  bloque("site/out/fr/mentions-legales/index.html", html("<title>x</title>", '<p><a href="https://societe-factice.example">x</a></p>'), "lien (attribut) dans une page légale");
  bloque("site/content/fr/mentions-legales.md", md("[site](https://societe-factice.example)"), "cible de lien Markdown");
  bloque("site/out/fr/mentions-legales/index.html", html("<title>x</title>", "<p>motif-general</p>"), "motif sans préfixe interdit même sur une page légale");
  const nom = scan({ ...base, "site/out/fr/Societe-Factice.html": "x" });
  assert.equal(nom.status, 1, "nom de fichier");
});

test("health.json généré et lu par le déploiement, site absent ou incorrect refusé", () => {
  fixture({}, dir => {
    mkdirSync(join(dir, "out"));
    const result = spawnSync(process.execPath, [join(root, "site/scripts/write-health.mjs")], { cwd: dir });
    assert.equal(result.status, 0);
    const health = JSON.parse(readFileSync(join(dir, "out/health.json"), "utf8"));
    assert.equal(health.site, "justeo.ch");
    const read = (data: object) => spawnSync("bash", ["-c", "source scripts/deploy-common.sh && health_build_id"], {
      cwd: root, input: JSON.stringify(data), encoding: "utf8",
      env: { ...process.env, DEPLOY_SSH_HOST: "example.invalid", SSH_KEY_FILE: "/dev/null", KNOWN_HOSTS_FILE: "/dev/null" },
    });
    assert.equal(read(health).stdout.trim(), health.buildId);
    assert.equal(read({ buildId: "ok" }).status, 1);
    assert.equal(read({ ...health, site: "example.invalid" }).status, 1);
    assert.equal(read({ site: "justeo.ch" }).status, 1);
  });
});

test("Jaccard sur cinq mots, seuil strict, extraction du texte et langue", () => {
  const a = page("/fr/", '<html lang="fr-CH"><main>Un deux trois quatre cinq<script>six sept</script></main></html>');
  const b = page("/fr/b/", "un deux trois quatre cinq six sept huit");
  assert.equal(shingles("un deux trois quatre").size, 0);
  assert.equal(jaccard(a.grams, b.grams), 0.25);
  assert.equal(compare([a], [b, { ...a, lang: "de" }])[0].alerts.length, 0);
  assert.equal(compare([a], [a])[0].alerts[0].score, 1);
});

test("sitemaps imbriqués, dédoublonnage, erreurs partielles et origine stricte", async () => {
  const url = "https://example.org/";
  const get = async (u: string) => {
    if (u === url) return `<sitemapindex><sitemap><loc>${url}sub</loc></sitemap></sitemapindex>`;
    if (u.endsWith("sub")) return "<urlset>" + ["fr/", "fr/", "en/"].map(p => `<url><loc>${url}${p}</loc></url>`).join("") + "</urlset>";
    if (u.endsWith("en/")) throw new Error();
    return "<main>Un deux trois quatre cinq</main>";
  };
  const result = await references(url, get);
  assert.equal(result.pages.length, 1);
  assert.deepEqual(result.failed, ["/en/"]);
  await assert.rejects(references(url, async () => "<url><loc>https://example.net/</loc></url>"), /Origine/);
  await assert.rejects(references(url, async () => "<urlset/>"), /vide/);
});
