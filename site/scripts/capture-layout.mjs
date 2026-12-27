// node scripts/capture-layout.mjs dossier [port] — revue de l'export local uniquement.
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { once } from "node:events";
import { chromium } from "playwright";
import { hrefFor } from "../src/lib/routes.ts";

const [dir, port = "4352"] = process.argv.slice(2);
if (!dir) throw new Error("Dossier de captures manquant");
const origin = "http://127.0.0.1:" + port;
const routes = [
  "accueil", "services", "service-comptabilite", "service-odoo", "service-salaires", "service-tva",
  "service-independants", "service-creation-entreprise", "guides", "outils", "espace-client", "comment-ca-marche", "tarifs", "contact", "guide-premier-employe",
  "outil-estimation-honoraires", "outil-charges-sociales", "outil-cout-creation-societe",
];
await mkdir(dir, { recursive: true });
const server = spawn(process.execPath, [join(import.meta.dirname, "serve-out.mjs"), port], { stdio: ["ignore", "pipe", "inherit"] });
let browser;
try {
  await Promise.race([once(server.stdout, "data"), once(server, "exit").then(() => { throw new Error("Serveur local indisponible"); })]);
  browser = await chromium.launch();
  for (const width of [390, 1440]) {
    const ctx = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 }, reducedMotion: "reduce", serviceWorkers: "block" });
    await ctx.addCookies([{ name: "justeo_consent", value: "none", url: origin }]);
    await ctx.route("**/*", r => r.request().method() === "GET" && new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
    const page = await ctx.newPage();
    for (const lang of ["fr", "de", "en", "es", "pt"]) {
      const captures = new Set();
      for (const id of lang === "fr" ? routes : ["accueil", "tarifs", "outil-estimation-honoraires", "outil-charges-sociales"]) {
        const url = origin + hrefFor(id, lang);
        if (!(await page.goto(url))?.ok()) throw new Error(url);
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        const capture = async (name) => {
          await page.screenshot({ path: join(dir, [lang, name, width].join("-") + ".png"), fullPage: true, animations: "disabled" });
          captures.add(name);
        };
        await capture(id);
        if (id === "outil-estimation-honoraires") {
          const total = page.locator(".outil-total-val");
          const initial = await total.innerText();
          await page.check('.outil-form input[value="tva"]');
          await page.check('.outil-form input[value="effective"]');
          if (initial === await total.innerText()) throw new Error("Estimation TVA inchangée " + url);
          await capture(id + "-tva");
        }
      }
      const required = ["outil-charges-sociales", "outil-estimation-honoraires", "outil-estimation-honoraires-tva"];
      if (lang === "fr") required.push("service-creation-entreprise", "guides", "outils");
      for (const name of required) {
        if (!captures.has(name)) throw new Error(`Capture manquante ${lang} ${name} ${width}`);
      }
    }
    await ctx.close();
  }
} finally {
  server.kill();
  await browser?.close();
}
