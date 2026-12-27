#!/usr/bin/env node
// Bloque les patterns de rédaction typiques IA (docs/style-redaction.md) dans les contenus Markdown et le HTML généré.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseHtml, siteRequire, visibleText } from "./html.mjs";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const matter = siteRequire("gray-matter");

const roots = process.argv.slice(2);
if (!roots.length) {
  roots.push("site/content", "site/src/i18n");
  if (existsSync("content-staging")) {
    for (const dir of readdirSync("content-staging", { withFileTypes: true })) {
      if (dir.isDirectory()) roots.push(join("content-staging", dir.name));
    }
  }
}
const HEADING_BANNED = [
  /^(ce que|ce qui|ce qu['’]|qui fait quoi|l['’]essentiel|en bref|en résumé|pour qui|pourquoi nous|pourquoi choisir|comment ça marche|les points clés|à retenir|le bon réflexe|quand se faire aider|notre approche|nos engagements|prêt à)/i,
  /^(what (you|the law)|who does what|the essentials|in short|in a nutshell|why choose|how it works|key takeaways|our approach|ready to)/i,
  /^(was (sie|das gesetz)|wer macht was|das wichtigste|kurz gesagt|warum wir|so funktioniert|unser ansatz)/i,
  /^(lo que|quién hace qué|lo esencial|en resumen|por qué elegir|cómo funciona)/i,
  /^(o que|quem faz o quê|o essencial|em resumo|por que escolher|como funciona)/i,
  /[!]|:\s*(ce qu|what|was |lo que|o que)/i,
];
const TEXT_BANNED = [
  /dans un monde où/i, /que vous soyez .{1,40} ou /i, /il est important de noter/i, /\bplongeons\b/i,
  /\bincontournable\b/i, /en toute sérénité/i, /simplifier votre quotidien/i, /clé en main/i,
  /n['’]hésitez pas/i, /nous sommes là pour/i, /accompagnement personnalisé/i,
  // Sous-titres de menu à compteur (« 11 prestations », « 3 calculateurs ») : retirés à la demande de Sam (2026-12-22).
  /(?:^|>)\s*\d+\s+(?:prestations|calculateurs|services|calculators|Leistungen|Rechner|servicios|calculadoras|serviços)\s*(?:<|$)/imu,
  /in today['’]s (fast-paced )?world/i, /whether you['’]re .{1,40} or /i, /don['’]t hesitate/i, /seamless(ly)?/i, /hassle-free/i,
];
// Ces formules sont aussi interdites en milieu de phrase, notamment dans les descriptions et les liens.
const FORMULAS = [
  /qui fait quoi|who does what|wer was tut|ce que prévoit|ce qu['’]ils comprennent|what the CO requires|what they include/i,
  /fiduciaire complète|full[- ]service fiduciary|umfassende Treuhandgesellschaft|fiduci[aá]ria completa/i,
];
// Copie relevée par Sam le 22.12.2026 (docs/revues/copy-rewrite-plan.md) : méta-discours sur le site, rôles,
// étiquettes de prix bureaucratiques. Interdits partout, y compris en milieu de phrase.
const SLOP = [
  /grilles? publiée|prix d['’]entrée publié|prix publiés de|Justeo publie|rôles de chacun|calculée? avec (?:la|notre) grille|une fois, HT|ouverture du dossier, une fois|quelques lignes suffisent|du formulaire à la signature|fiduciaire partenaire/i,
  /published (?:price list|entry price|prices of)|Justeo publishes|roles of each party|calculated with the published|a few lines are enough|from the form to the sign|one-time, excl\. VAT|partner fiduciary/i,
  // jeton .affichage (qui contient déjà « dès ») après une préposition : « commence à dès CHF 149 » (revue Codex du 22.12.2026), visible dans site/out
  /(?:^|[\s(])(?:à|de|pour|dès) dès\b/i,
  /veröffentlichte[nrm]? (?:Preisliste|Einstiegspreis|Preise der)|Justeo veröffentlicht|Rollen der Beteiligten|berechnet mit der veröffentlichten|wenige Zeilen genügen|vom Formular bis zur Unterzeichnung|einmalig, exkl\. MWST|Partner-Treuhand/i,
];
const RELATIVE = [
  /\b(?:(?:l['’])?année (?:prochaine|suivante|dernière|en cours)|prochaine année|cette année|l['’]an (?:prochain|dernier)|(?:(?:au |le )?(?:1er |premier ))?(?:mois|trimestre|semestre|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre) (?:prochain|dernier))\b/iu,
  /\b(?:next|last|this|following) (?:year|january|month|quarter)\b/i,
  /\b(?:nächste|letzte|diese|kommende)[snmr]? (?:Jahr(?:es)?|Januar|Monat)\b/iu,
  /(?:próximo (?:año|ano|enero|janeiro)|(?:año|ano) (?:próximo|siguiente|seguinte|pasado|passado)|este (?:año|ano))\b/iu,
];
// TODO en capitales uniquement : « todo » est un mot courant en espagnol et en portugais.
const UNFINISHED = [/\bTODO\b/, /sera complété|à compléter|\blorem\b|\[\s*à confirmer\s*\]|will be completed|wird (?:noch )?ergänzt/iu];
const FAQ = /^(?:questions fréquentes|faq|frequently asked questions|häufige fragen|preguntas frecuentes|perguntas frequentes)\s*$/i;
const errors = new Set();

function check(file, source) {
  let indexable = true;
  const matched = new Set();
  function inspect(field, value, heading = false, faq = false) {
    const text = value.normalize("NFC").replace(/\s+/gu, " ").trim();
    const report = (reason, match) => errors.add(`${file} [${field}] ${reason} « ${match} »`);
    if (heading) {
      if (HEADING_BANNED.some(re => re.test(text))) report("titre interdit", text);
      if (!faq && /[?？]/u.test(text)) report("titre en question hors FAQ", text);
    }
    const checks = [
      [TEXT_BANNED, "tournure interdite"], [FORMULAS, "tournure interdite"], [RELATIVE, "date relative"],
    ];
    // content-staging/ garde les brouillons d'avant la réécriture du 22.12.2026 : SLOP vise ce qui est publié.
    if (!/^content-staging[\\/]/.test(relative(REPO, resolve(file)))) checks.push([SLOP, "copie à réécrire"]);
    if (indexable) checks.push([UNFINISHED, "contenu inachevé"]);
    for (const [rules, reason] of checks) {
      for (const re of rules) {
        const m = text.match(re);
        if (m) { matched.add(re); report(reason, m[0]); }
      }
    }
  }

  function values(obj, path = []) {
    if (typeof obj === "string") {
      const key = path.findLast(part => !/^\d+$/.test(part)) ?? "";
      const question = /^(?:faq[_-]?)?(q|question)$/i.test(key);
      const inFaq = path.some(part => /^faq$/i.test(part));
      inspect(path.join("."), obj, question || /(?:title|heading|h[123]|titre)$/i.test(key), question && inFaq);
    } else if (obj && typeof obj === "object") {
      for (const [key, value] of Object.entries(obj)) values(value, [...path, key]);
    }
  }

  if (file.endsWith(".json")) {
    values(JSON.parse(source));
  } else if (file.endsWith(".md")) {
    // Ne jamais laisser gray-matter sélectionner un moteur exécutable (---js).
    if (/^\uFEFF?---(?!\r?\n)/.test(source)) throw new Error("en-tête non YAML");
    const { data, content } = matter(source);
    indexable = data.indexable !== false;
    values(data);
    inspect("corps", content);
    let inFaq = false;
    for (const line of content.split("\n")) {
      const m = line.match(/^\s{0,3}(#{1,3})\s+(.*)$/);
      if (!m) continue;
      const text = m[2].trim();
      if (m[1].length <= 2) inFaq = m[1] === "##" && FAQ.test(text);
      inspect(m[1], text, true, inFaq && m[1] === "###");
    }
  } else {
    const root = parseHtml(source);
    const metas = root.querySelectorAll("meta").map(node => [
      (node.getAttribute("name") || node.getAttribute("property") || "").toLowerCase(),
      node.getAttribute("content") || "",
    ]);
    indexable = !metas.some(([key, value]) => key === "robots" && /\b(noindex|none)\b/i.test(value));
    for (const [key, value] of metas) {
      if (/(^|:)(title|description)$/.test(key)) inspect(key, value, key.endsWith("title"));
    }
    // Le Markdown génère des H3 frères du H2 de FAQ. Le composant React crée une section dédiée.
    let faqParent;
    for (const node of root.querySelectorAll("title,h1,h2,h3")) {
      if (node.tagName === "H1" || node.tagName === "H2") {
        faqParent = node.tagName === "H2" && FAQ.test(node.text.trim()) ? node.parentNode : undefined;
      }
      const faq = node.tagName === "H3" && (faqParent === node.parentNode || !!node.closest("section.faq-wrap,section.faq,section#faq"));
      inspect(node.tagName, node.text, true, faq);
    }
    for (const node of root.querySelectorAll("[alt]")) inspect("alt", node.getAttribute("alt"));
    inspect("page", visibleText(root.querySelector("body") ?? root));
  }
  // Garder le contrôle historique du source brut, y compris les attributs et les scripts générés.
  for (const re of TEXT_BANNED) {
    const match = source.match(re);
    if (match && !matched.has(re)) {
      errors.add(`${file} [source] tournure interdite « ${match[0]} »`);
    }
  }
}

function* files(path) {
  if (statSync(path).isDirectory()) {
    for (const child of readdirSync(path)) yield* files(join(path, child));
  } else if ([".md", ".json", ".html"].includes(extname(path))) yield path;
}

let count = 0;
for (const root of roots) {
  const before = count;
  for (const file of files(root)) {
    count++;
    try { check(file, readFileSync(file, "utf8")); }
    catch (error) { errors.add(`${file} : ${error.message}`); }
  }
  if (count === before) errors.add(`${root} : aucun fichier à contrôler`);
}
if (errors.size) {
  console.error([...errors].join("\n"));
  console.error(`\n${errors.size} problème(s) de style (docs/style-redaction.md)`);
  process.exitCode = 1;
} else console.log(`${count} fichiers contrôlés : aucun pattern IA interdit`);
