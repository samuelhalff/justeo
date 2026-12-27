// node scripts/generate-og.mjs : images Open Graph par langue (public/og/og-<langue>.png, 1200×630, ≤ 300 Ko),
// d'après design/assets/og-template.html, avec les polices auto-hébergées et les SEULS prix de src/data/tarifs.json.
// Images versionnées (pas de navigateur en CI) : relancer après un changement de tarifs ou de texte.
// Playwright requis : PLAYWRIGHT_MODULE=/chemin/vers/node_modules/playwright node scripts/generate-og.mjs
import { readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? "playwright");
/* Carte reprise de design/logo/final/og-logo.svg (fond bordeaux, logo blanc), avec titre et sous-titre par langue.
   Aucun prix sur les images OG : les prix vivent dans tarifs.json et sur les pages. */
const wm = readFileSync(join(ROOT, "src/brand/logo.svg"), "utf8"); // même dessin, currentColor (src/lib/brand.ts)

const L = {
  fr: { title: "Fiduciaire en Suisse, tarifs publiés", sub: "Comptabilité, TVA, salaires, impôts et sociétés. Prix de départ, calculateurs et guides sourcés.", head: "Grille publiée, en CHF", c: "Comptabilité, dès", cu: "/ mois", s: "Salaires, par collaborateur", su: "/ mois", k: "Création Sàrl ou SA", ku: "forfait", tot: "Exemple Sàrl, 1 employé, dès", totu: "/ mois" },
  en: { title: "Swiss fiduciary services, published prices", sub: "Accounting, VAT, payroll, tax and companies. Starting prices, calculators and sourced guides.", head: "Published price list, CHF", c: "Accounting, from", cu: "/ month", s: "Payroll, per employee", su: "/ month", k: "Sàrl or SA formation", ku: "flat fee", tot: "Example Sàrl, 1 employee, from", totu: "/ month" },
  de: { title: "Treuhand in der Schweiz, Preise publiziert", sub: "Buchhaltung, MWST, Löhne, Steuern und Gesellschaften. Einstiegspreise, Rechner und belegte Ratgeber.", head: "Publizierte Preisliste, CHF", c: "Buchhaltung, ab", cu: "/ Monat", s: "Löhne, pro Mitarbeitende", su: "/ Monat", k: "Gründung GmbH oder AG", ku: "Pauschale", tot: "Beispiel GmbH, 1 Angestellte, ab", totu: "/ Monat" },
  es: { title: "Fiduciaria en Suiza, tarifas publicadas", sub: "Contabilidad, IVA, nóminas, impuestos y sociedades. Precios de partida, calculadoras y guías con fuentes.", head: "Tarifas publicadas, CHF", c: "Contabilidad, desde", cu: "/ mes", s: "Nóminas, por empleado", su: "/ mes", k: "Constitución Sàrl o SA", ku: "tarifa fija", tot: "Ejemplo Sàrl, 1 empleado, desde", totu: "/ mes" },
  pt: { title: "Fiduciária na Suíça, preços publicados", sub: "Contabilidade, IVA, salários, impostos e sociedades. Preços de partida, calculadoras e guias com fontes.", head: "Tabela publicada, CHF", c: "Contabilidade, a partir de", cu: "/ mês", s: "Salários, por colaborador", su: "/ mês", k: "Constituição Sàrl ou SA", ku: "valor fixo", tot: "Exemplo Sàrl, 1 empregado, desde", totu: "/ mês" },
};
const font = (f) => `data:font/woff2;base64,${readFileSync(join(ROOT, "public/fonts", f)).toString("base64")}`; // data: (setContent ne charge pas file://)
const html = (l) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:N;src:url(${font("newsreader-var.woff2")});font-weight:400 600}
@font-face{font-family:P;src:url(${font("public-sans-var.woff2")});font-weight:400 700}
html,body{margin:0}body{width:1200px;height:630px;background:#6A1B2A;color:#FAF2F3;font-family:P,Arial,sans-serif;padding:84px 96px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center}
.wm{color:#fff;height:96px}.wm svg{height:96px;width:auto}
h1{font:450 64px/1.05 N,serif;letter-spacing:-.02em;color:#fff;margin:64px 0 0;max-width:900px}
p{font-size:26px;line-height:1.4;color:#E3C3C8;margin:24px 0 0;max-width:900px}
</style></head><body>
<div class="wm">${wm.replace(/<title>[\s\S]*?<\/title>/g, "")}</div><h1>${l.title}</h1><p>${l.sub}</p>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [loc, l] of Object.entries(L)) {
  await page.setContent(html(l), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const out = join(ROOT, "public/og", `og-${loc}.png`);
  await page.screenshot({ path: out, type: "png" });
  const kb = statSync(out).size / 1024;
  if (kb > 300) throw new Error(`${out} : ${kb.toFixed(0)} Ko > 300 Ko`);
  console.log(`${out} ${kb.toFixed(0)} Ko`);
}
await browser.close();
