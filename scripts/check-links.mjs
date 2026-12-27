#!/usr/bin/env node
// Liens internes cassés dans le site généré (site/out), repris de guide-assurance.ch : href et src relatifs ou vers https://justeo.ch,
// résolus comme le proxy nginx (try_files $uri $uri/index.html $uri.html). Liens externes non vérifiés (instables).
// Ancres (#fragment, même page ou autre page) : l'identifiant doit exister dans la page cible (revue Codex, section 6).
// Usage : node scripts/check-links.mjs [site/out]   -> liste des liens cassés, code 1 s'il y en a.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, posix, relative } from "node:path";

const OUT = process.argv[2] || "site/out";
const HOTE = "https://justeo.ch";

function* pages(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* pages(p);
    else if (e.name.endsWith(".html")) yield p;
  }
}

function existe(chemin) {
  const p = join(OUT, decodeURIComponent(chemin));
  if (existsSync(p) && statSync(p).isFile()) return true;
  if (existsSync(join(p, "index.html"))) return true;
  return existsSync(p.replace(/\/$/, "") + ".html");
}

function fichier(chemin) {
  const p = join(OUT, decodeURIComponent(chemin));
  if (existsSync(p) && statSync(p).isFile()) return p;
  if (existsSync(join(p, "index.html"))) return join(p, "index.html");
  return existsSync(p.replace(/\/$/, "") + ".html") ? p.replace(/\/$/, "") + ".html" : null;
}
const ids = new Map();
function aId(f, id) {
  if (!ids.has(f)) ids.set(f, new Set([...readFileSync(f, "utf8").matchAll(/\sid=(?:"([^"]+)"|'([^']+)')/g)].map((m) => m[1] ?? m[2])));
  return ids.get(f).has(decodeURIComponent(id));
}
const casses = new Map();
let n = 0;
for (const f of pages(OUT)) {
  const html = readFileSync(f, "utf8");
  const page = "/" + relative(OUT, f).replace(/\\/g, "/");
  for (const m of html.matchAll(/\s(?:href|src)=(?:"([^"#?]*)[^"]*"|'([^'#?]*)[^']*')/g)) {
    let u = m[1] ?? m[2];
    if (u.startsWith(HOTE)) u = u.slice(HOTE.length) || "/";
    else if (u.startsWith("//justeo.ch")) u = u.slice("//justeo.ch".length) || "/";
    if (/^(?:[a-z]+:|\/\/)/i.test(u) || u === "") continue;
    const abs = u.startsWith("/") ? u : posix.join(posix.dirname(page), u);
    n++;
    if (!existe(abs)) {
      if (!casses.has(abs)) casses.set(abs, new Set());
      casses.get(abs).add(page);
    }
  }
  // Ancres : href="#x" (même page) ou href="/chemin/#x" (page interne).
  for (const m of html.matchAll(/\shref=(?:"([^"]*#[^"]+)"|'([^']*#[^']+)')/g)) {
    let u = (m[1] ?? m[2]).replace(/&amp;/g, "&");
    if (u.startsWith(HOTE)) u = u.slice(HOTE.length) || "/";
    if (/^(?:[a-z]+:|\/\/)/i.test(u)) continue;
    const [chemin, frag] = [u.slice(0, u.indexOf("#")).split("?")[0], u.slice(u.indexOf("#") + 1)];
    if (!frag) continue;
    const cible = chemin === "" ? f : fichier(chemin.startsWith("/") ? chemin : posix.join(posix.dirname(page), chemin));
    if (!cible) continue; // page absente : déjà signalée ci-dessus
    n++;
    if (!aId(cible, frag)) {
      const k = `${chemin || page}#${frag}`;
      if (!casses.has(k)) casses.set(k, new Set());
      casses.get(k).add(page);
    }
  }
}
console.log(`${n} liens internes vérifiés, ${casses.size} cible(s) introuvable(s)`);
for (const [cible, src] of casses) console.log(`${cible}  (dans ${[...src].slice(0, 3).join(", ")}${src.size > 3 ? ` et ${src.size - 3} autres` : ""})`);
process.exit(casses.size ? 1 : 0);
