#!/usr/bin/env node
// Similarité de contenu (Jaccard sur 5-grammes, seuil 0,25), rapport sans hôte distant ni extrait de texte :
//   - interne : chaque paire de pages Justeo de même langue (doublons internes) ;
//   - externe : chaque page Justeo contre les pages de même langue du site de référence (SIMILARITY_REFERENCE_SITEMAP).
// Bloquant dans la CI avant publication (SIMILARITY_BLOCKING=1, job site de ci.yml) : tout dépassement, toute page de
// référence illisible ou un secret absent font échouer le contrôle (doute = blocage). Le rapport hebdomadaire
// (similarity.yml) reste en place pour suivre l'évolution du site de référence.
import { readFileSync, readdirSync, writeFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseHtml, visibleText } from "./html.mjs";

const threshold = 0.25;

export function shingles(text) {
  const words = text.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const grams = new Set();
  for (let i = 4; i < words.length; i++) grams.add(words.slice(i - 4, i + 1).join(" "));
  return grams;
}

export function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  if (a.size > b.size) return jaccard(b, a);
  let common = 0;
  for (const gram of a) if (b.has(gram)) common++;
  return common / (a.size + b.size - common);
}

export function page(path, html) {
  const root = parseHtml(html);
  const lang = (root.querySelector("html")?.getAttribute("lang") || path.split("/")[1]).toLowerCase().split("-")[0];
  const main = root.querySelector("main") ?? root.querySelector("article") ?? root.querySelector("body") ?? root;
  for (const node of main.querySelectorAll("nav,footer,aside")) node.remove();
  return { path, lang, grams: shingles(visibleText(main)) };
}

export function compare(pages, references) {
  return pages.map(({ path, lang, grams }) => {
    let best = null;
    const alerts = [];
    let compared = 0;
    for (const ref of references) {
      if (ref.lang !== lang) continue;
      compared++;
      const score = jaccard(grams, ref.grams);
      const match = { path: ref.path, score };
      if (!best || score > best.score) best = match;
      if (score > threshold) alerts.push(match);
    }
    return { path, lang, compared, best, alerts };
  });
}

/* Doublons internes : paires de pages de même langue au-dessus du seuil. */
export function interne(pages) {
  const alerts = [];
  for (let i = 0; i < pages.length; i++)
    for (let j = i + 1; j < pages.length; j++)
      if (pages[i].lang === pages[j].lang) {
        const score = jaccard(pages[i].grams, pages[j].grams);
        if (score > threshold) alerts.push({ a: pages[i].path, b: pages[j].path, score });
      }
  return alerts;
}

async function download(url) {
  const res = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error("Téléchargement impossible");
  return res.text();
}

export async function references(sitemap, get = download) {
  const origin = new URL(sitemap).origin;
  if (!origin.startsWith("https://")) throw new Error("HTTPS obligatoire");
  const seen = new Set(), urls = new Set();
  async function crawl(url) {
    if (seen.has(url)) return;
    seen.add(url);
    const xml = parseHtml(await get(url));
    for (const loc of xml.querySelectorAll("loc")) {
      const target = new URL(loc.text.trim());
      if (target.origin !== origin || target.username || target.password) throw new Error("Origine refusée");
      if (loc.parentNode.tagName === "SITEMAP") await crawl(target.href);
      if (loc.parentNode.tagName === "URL") urls.add(target.href);
    }
  }
  await crawl(sitemap);
  if (!urls.size) throw new Error("Sitemap vide");
  const queue = [...urls].values(), pages = [], failed = [];
  async function worker() {
    for (const url of queue) {
      const path = new URL(url).pathname;
      try {
        pages.push(page(path, await get(url)));
      } catch {
        failed.push(path);
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  return { pages, failed };
}

async function main() {
  const out = join(import.meta.dirname, "../site/out");
  const pages = readdirSync(out, { recursive: true })
    .filter(f => /^[a-z]{2}\/.*index\.html$/.test(f))
    .map(f => page("/" + f.slice(0, -"index.html".length), readFileSync(join(out, f), "utf8")));
  if (!pages.length) throw new Error("Export absent");
  const internes = interne(pages);
  const bloquant = process.env.SIMILARITY_BLOCKING === "1";
  if (!process.env.SIMILARITY_REFERENCE_SITEMAP) throw new Error("SIMILARITY_REFERENCE_SITEMAP absent");
  const refs = await references(process.env.SIMILARITY_REFERENCE_SITEMAP);
  const results = compare(pages, refs.pages);
  const count = results.reduce((sum, row) => sum + row.alerts.length, 0) + internes.length;
  const report = { threshold, count, references: refs.pages.length, failed: refs.failed, internes, results };
  writeFileSync("similarity.json", JSON.stringify(report, null, 2) + "\n");
  console.log(`${pages.length} pages, ${refs.pages.length} références, ${count} alertes (dont ${internes.length} internes), ${refs.failed.length} erreurs`);
  for (const a of internes) console.log(`doublon interne ${a.score.toFixed(3)} : ${a.a} ~ ${a.b}`);
  for (const r of results) for (const a of r.alerts) console.log(`proche de la référence ${a.score.toFixed(3)} : ${r.path}`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `count=${count}\n`);
  if (refs.failed.length || results.some(r => !r.compared)) process.exitCode = 1;
  if (bloquant && count > 0) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(() => {
    console.error("Audit impossible. Vérifier l’export, le secret et la disponibilité du sitemap.");
    process.exitCode = 1;
  });
}
