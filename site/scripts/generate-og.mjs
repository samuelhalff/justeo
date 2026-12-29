// node scripts/generate-og.mjs : images Open Graph par langue (public/og/og-<langue>.png, 1200×630, ≤ 300 Ko),
// Signature de marque issue de src/i18n/<langue>/ui.json, polices locales.
// Images versionnées : relancer après un changement de signature, de logo ou de sous-titre.
// Playwright requis : PLAYWRIGHT_MODULE=/chemin/vers/node_modules/playwright node scripts/generate-og.mjs
// PLAYWRIGHT_EXECUTABLE_PATH permet d'utiliser un Chromium local.
import { readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? "playwright");
/* Carte reprise de design/logo/final/og-logo.svg (fond bordeaux, logo blanc), avec titre et sous-titre par langue.
   Aucun prix sur les images OG : les prix vivent dans tarifs.json et sur les pages. */
const wm = readFileSync(join(ROOT, "src/brand/logo.svg"), "utf8"); // même dessin, currentColor (src/lib/brand.ts)

const subtitles = {
  fr: "Comptabilité, salaires et fiscalité pour PME et indépendants à Genève et dans le canton de Vaud.",
  en: "Accounting, payroll and tax for small businesses and the self-employed in Geneva and Vaud.",
  de: "Buchhaltung, Löhne und Steuern für KMU und Selbstständige in Genf und der Waadt.",
  es: "Contabilidad, nóminas e impuestos para pymes y autónomos en Ginebra y Vaud.",
  pt: "Contabilidade, salários e fiscalidade para PME e trabalhadores independentes em Genebra e Vaud.",
};
const L = Object.fromEntries(Object.entries(subtitles).map(([loc, sub]) => [
  loc,
  { title: JSON.parse(readFileSync(join(ROOT, "src/i18n", loc, "ui.json"), "utf8")).footer.slogan, sub },
]));
const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const font = (f) => `data:font/woff2;base64,${readFileSync(join(ROOT, "public/fonts", f)).toString("base64")}`; // data: (setContent ne charge pas file://)
const html = (l) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:N;src:url(${font("newsreader-var.woff2")});font-weight:400 600}
@font-face{font-family:P;src:url(${font("public-sans-var.woff2")});font-weight:400 700}
html,body{margin:0}body{width:1200px;height:630px;background:#6A1B2A;color:#FAF2F3;font-family:P,Arial,sans-serif;padding:84px 96px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center}
.wm{color:#fff;height:96px}.wm svg{height:96px;width:auto}
h1{font:450 64px/1.05 N,serif;letter-spacing:-.02em;color:#fff;margin:64px 0 0;max-width:900px}
p{font-size:26px;line-height:1.4;color:#E3C3C8;margin:24px 0 0;max-width:900px}
</style></head><body>
<div class="wm">${wm.replace(/<title>[\s\S]*?<\/title>/g, "")}</div><h1>${escapeHtml(l.title)}</h1><p>${escapeHtml(l.sub)}</p>
</body></html>`;

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [loc, l] of Object.entries(L)) {
  await page.setContent(html(l), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const fits = await page.evaluate(() => [...document.querySelectorAll(".wm, h1, p")].every((el) => {
    const { left, top, right, bottom } = el.getBoundingClientRect();
    return left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight;
  }));
  if (!fits) throw new Error(`Carte OG ${loc} : contenu hors cadre`);
  const out = join(ROOT, "public/og", `og-${loc}.png`);
  await page.screenshot({ path: out, type: "png" });
  const kb = statSync(out).size / 1024;
  if (kb > 300) throw new Error(`${out} : ${kb.toFixed(0)} Ko > 300 Ko`);
  console.log(`${out} ${kb.toFixed(0)} Ko`);
}
await browser.close();
