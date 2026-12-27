#!/usr/bin/env node
// Contrôle les jetons avant résolution, y compris dans le YAML et dans les traductions en préparation.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { controlerPeriodes, dateDeReference, dateEpinglee, enVigueur } from "../site/src/lib/periodes.ts";

function annualDeadline(fact) {
  const year = String(fact.valid_for).match(/^(2026|2027)\b/)?.[1];
  return year && `${year}-12-31`;
}

export function checkContent(facts, tarifs, pages, today) {
  const errors = new Set(), report = [];
  const ids = new Map(facts.map(f => [f.id, f]));
  const prices = new Map(tarifs.map(t => [t.id, t]));
  const uses = new Map();
  for (const [file, source] of pages) {
    for (const [, kind, token] of source.matchAll(/\{\{(fact|tarif):([^{}]*)\}\}/gi)) {
      if (kind.toLowerCase() === "tarif") {
        if (prices.has(token)) continue;
        const dot = token.lastIndexOf(".");
        const id = dot > 0 ? token.slice(0, dot) : token;
        const field = token.slice(dot + 1);
        if (!prices.has(id)) errors.add(`${file} : tarif inconnu « ${token} »`);
        else if (field !== "prix" && !Object.hasOwn(prices.get(id), field)) errors.add(`${file} : champ de tarif inconnu « ${token} »`);
      } else {
        const [ref, annee] = token.split("|")[0].split("@");
        const id = ref;
        if (!ids.has(id)) errors.add(`${file} : fait inconnu « ${id} »`);
        else if (annee !== undefined) {
          const r = /^\d{4}$/.test(annee) ? enVigueur(ids, id, dateEpinglee(annee), true) : { erreur: `année « ${annee} » invalide` };
          if (r.erreur) errors.add(`${file} : {{fact:${token}}} : ${r.erreur}`);
          continue;
        }
        if (!uses.has(id)) uses.set(id, new Set());
        uses.get(id).add(file);
      }
    }
  }
  for (const fact of facts) {
    const { id, valid_until = annualDeadline(fact) } = fact;
    if (valid_until === undefined) continue;
    const files = [...(uses.get(id) ?? [])];
    const date = Date.parse(valid_until);
    if (!/^\d{4}-\d\d-\d\d$/.test(valid_until) || !Number.isFinite(date) || new Date(date).toISOString().slice(0, 10) !== valid_until) {
      errors.add(`${id} : valid_until invalide « ${valid_until} »`);
    } else if (valid_until < today) {
      /* Un successeur en vigueur (« suivant », src/lib/periodes.ts) prend le relais au build : pas d'expiration. */
      const r = fact.suivant ? enVigueur(ids, id, today) : { erreur: "sans successeur" };
      if (r.erreur) errors.add(`${id} : fait expiré le ${valid_until}${files.length ? " utilisé dans " + files.join(", ") : ""} (${r.erreur})`);
    }
    const next = fact.suivant ?? (id.includes("2026") ? id.replace("2026", "2027") : id + "_2027");
    if (annualDeadline(fact) === "2026-12-31" && ids.has(next)) {
      report.push(`${id} → ${next} (échéance ${valid_until}, ${files.length} page(s))`);
    }
  }
  for (const e of controlerPeriodes(facts)) errors.add(e);
  return { errors: [...errors], report };
}

function registry(dir, write) {
  const file = join(dir, "facts.json");
  const raw = readFileSync(file, "utf8");
  const data = JSON.parse(raw);
  const { faits } = data;
  const { tarifs } = JSON.parse(readFileSync(join(dir, "tarifs.json"), "utf8"));
  // Migration explicite seulement. Le prebuild applique la même date à un registre encore sans ce champ.
  if (write) {
    for (const fact of faits) {
      if (annualDeadline(fact) && !Object.hasOwn(fact, "valid_until")) fact.valid_until = annualDeadline(fact);
    }
    writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
  }
  return { faits, tarifs };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = resolve(import.meta.dirname, "..");
  // Date du jour à Zurich, ou JUSTEO_BUILD_DATE pour simuler une date (même règle que le build).
  const today = dateDeReference();
  const write = process.argv.includes("--write-dates");
  const published = registry(join(root, "site/src/data"), write);
  for (const folder of ["site/content", "content-staging"]) {
    const dir = join(root, folder);
    // Le staging peut ne pas encore être versionné.
    if (folder === "content-staging" && !existsSync(dir)) continue;
    const pages = readdirSync(dir, { recursive: true }).filter(f => f.endsWith(".md"))
      .map(f => [join(folder, f), readFileSync(join(dir, f), "utf8")]);
    // Une copie en staging ne doit pas masquer les suppressions dans le registre du site.
    const { errors, report } = checkContent(published.faits, published.tarifs, pages, today);
    if (folder === "content-staging" && existsSync(join(dir, "facts.json"))) {
      const staged = registry(dir, write);
      const own = checkContent(staged.faits, staged.tarifs, pages, today);
      errors.push(...own.errors.filter(e => !errors.includes(e)).map(e => "Registre staging — " + e));
      report.push(...own.report.filter(line => !report.includes(line)));
    }
    console.log(`### ${folder} — ${pages.length} pages, ${published.faits.length} faits au ${today}`);
    if (report.length) console.log("Relève 2026 → 2027\n\n- " + report.join("\n- "));
    if (errors.length) {
      console.error(errors.join("\n"));
      process.exitCode = 1;
    }
  }
}
