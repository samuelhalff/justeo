#!/usr/bin/env node
/* Mesure des dix pages notées (plan de correction, passe 10) : Lighthouse (mobile et bureau, 3 passages, médianes) et
   axe-core (390 et 1440 px, Chromium et WebKit, toutes les violations), sur site/out servi en local.
   Usage : node scripts/mesure.mjs <dossier de sortie> [--sans-lighthouse] [--sans-axe]
   Lighthouse est lancé par npx (version figée), sans dépendance du site ; axe-core et Playwright sont déjà en
   devDependencies. Requêtes analytiques et Formspark bloquées. Écrit les rapports et resume.md dans le dossier. */
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { chromium, webkit } from "playwright";

const SITE = resolve(import.meta.dirname, "..");
const OUT = resolve(process.argv[2] ?? "mesure");
const avecLh = !process.argv.includes("--sans-lighthouse"), avecAxe = !process.argv.includes("--sans-axe");
const PORT = 4801, BASE = `http://127.0.0.1:${PORT}`;
const LIGHTHOUSE = "lighthouse@12.8.2", RUNS = 3;
const PAGES = ["/fr/", "/fr/services/", "/fr/services/comptabilite/", "/fr/services/salaires/", "/fr/tarifs/",
  "/fr/outils/estimation-honoraires/", "/fr/contact/", "/fr/guides/", "/fr/guides/creer-sarl-geneve/", "/fr/espace-client/"];
const BLOQUES = ["*googletagmanager.com*", "*google-analytics.com*", "*posthog.com*", "*submit-form.com*", "*formspark.io*"];
const BLOQUES_RE = /^https?:\/\/([a-z0-9-]+\.)*(googletagmanager\.com|google-analytics\.com|posthog\.com|submit-form\.com|formspark\.io)(\/|$)/i;

mkdirSync(OUT, { recursive: true });
const srv = spawn(process.execPath, [join(SITE, "scripts/serve-out.mjs"), String(PORT)], { stdio: "ignore" });
for (let i = 0; i < 50; i++) { try { if ((await fetch(BASE + "/fr/")).ok) break; } catch { /* attente */ } await new Promise((r) => setTimeout(r, 100)); }
const nom = (u) => u.replace(/^\/|\/$/g, "").replace(/\//g, "_") || "accueil";
const mediane = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const lignes = [];
try {
  const env = { commit: execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: SITE }).toString().trim(), node: process.version, date: new Date().toISOString(), lighthouse: LIGHTHOUSE, chrome: chromium.executablePath() };
  lignes.push(`# Mesure des 10 pages notées`, "", `Commit ${env.commit} (arbre de travail), ${env.date}, Node ${env.node}, ${env.lighthouse}, Chromium de Playwright. Analytique et Formspark bloqués.`, "");
  if (avecLh) {
    lignes.push("## Lighthouse (médiane de 3 passages)", "", "| Page | Mode | Perf. | A11y | SEO | LCP (ms) | CLS | TBT (ms) |", "|---|---|---:|---:|---:|---:|---:|---:|");
    const dossier = join(OUT, "lighthouse"); mkdirSync(dossier, { recursive: true });
    for (const u of PAGES) for (const mode of ["mobile", "bureau"]) {
      const runs = [];
      for (let i = 1; i <= RUNS; i++) {
        const base = join(dossier, `${nom(u)}-${mode}-${i}`);
        const args = ["-y", LIGHTHOUSE, BASE + u, "--quiet", "--output=json", "--output=html", `--output-path=${base}`,
          "--only-categories=performance,accessibility,seo", "--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage",
          ...BLOQUES.map((b) => `--blocked-url-patterns=${b}`), ...(mode === "bureau" ? ["--preset=desktop"] : [])];
        execFileSync("npx", args, { env: { ...process.env, CHROME_PATH: chromium.executablePath() }, stdio: "ignore" });
        const r = JSON.parse(readFileSync(base + ".report.json", "utf8"));
        runs.push({ perf: r.categories.performance.score * 100, a11y: r.categories.accessibility.score * 100, seo: r.categories.seo.score * 100,
          lcp: r.audits["largest-contentful-paint"].numericValue, cls: r.audits["cumulative-layout-shift"].numericValue, tbt: r.audits["total-blocking-time"].numericValue });
      }
      const m = (k) => mediane(runs.map((x) => x[k]));
      lignes.push(`| ${u} | ${mode} | ${Math.round(m("perf"))} | ${Math.round(m("a11y"))} | ${Math.round(m("seo"))} | ${Math.round(m("lcp"))} | ${m("cls").toFixed(3)} | ${Math.round(m("tbt"))} |`);
      process.stdout.write(`lighthouse ${u} ${mode} ok\n`);
    }
    lignes.push("");
  }
  if (avecAxe) {
    const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
    lignes.push("## axe-core (toutes les règles, toutes les violations)", "", "| Page | Navigateur | Largeur | Violations | Nœuds | Règles |", "|---|---|---:|---:|---:|---|");
    const dossier = join(OUT, "axe"); mkdirSync(dossier, { recursive: true });
    for (const [nomNav, type] of [["chromium", chromium], ["webkit", webkit]]) {
      const nav = await type.launch();
      for (const w of [390, 1440]) {
        const ctx = await nav.newContext({ viewport: { width: w, height: w > 500 ? 900 : 844 } });
        await ctx.addCookies([{ name: "justeo_consent", value: "none", url: BASE }]);
        await ctx.route(BLOQUES_RE, (r) => r.abort("blockedbyclient"));
        const p = await ctx.newPage();
        for (const u of PAGES) {
          await p.goto(BASE + u, { waitUntil: "load" });
          await p.evaluate(() => document.fonts.ready);
          /* Écrans animés : chaque écran joue sa séquence quand il entre dans la fenêtre ; axe mesure l'état final, pas un
             fondu en cours (contrastes transitoires). */
          const h = await p.evaluate(() => document.documentElement.scrollHeight);
          for (let y = 0; y < h; y += 400) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(120); }
          await p.waitForTimeout(4000);
          await p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
          await p.evaluate(() => scrollTo(0, 0));
          await p.addScriptTag({ content: axe });
          const r = await p.evaluate(() => window.axe.run(document, { resultTypes: ["violations"] }));
          writeFileSync(join(dossier, `${nom(u)}-${nomNav}-${w}.json`), JSON.stringify(r.violations, null, 2));
          const noeuds = r.violations.reduce((a, v) => a + v.nodes.length, 0);
          lignes.push(`| ${u} | ${nomNav} | ${w} | ${r.violations.length} | ${noeuds} | ${r.violations.map((v) => `${v.id} (${v.impact})`).join(", ") || "—"} |`);
        }
        await ctx.close();
      }
      await nav.close();
      process.stdout.write(`axe ${nomNav} ok\n`);
    }
    lignes.push("");
  }
  writeFileSync(join(OUT, "resume.md"), lignes.join("\n") + "\n");
} finally { srv.kill(); }
