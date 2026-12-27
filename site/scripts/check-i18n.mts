// node scripts/check-i18n.mts : contrôle bloquant des traductions, lancé avant chaque build (prebuild).
//  1. chaque fichier src/i18n/<langue>/<espace>.json est un JSON valide, et toutes les langues ont les mêmes
//     espaces de noms et exactement les mêmes clés (feuilles textuelles ; "" permis) ;
//  2. toute clé citée dans le code, t("espace:chemin"), existe en texte dans TOUTES les langues (leçon « key-echo » :
//     la parité seule ne voit pas une clé absente partout) ;
//  3. t() n'est appelé qu'avec une clé littérale (sinon le contrôle 2 serait aveugle).
// Code 1 en cas d'erreur.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { lookup, type Messages } from "../src/lib/i18n.ts";
import { LOCALES } from "../src/lib/site.ts";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");

function leaves(obj: unknown, prefix = ""): Map<string, unknown> {
  const out = new Map<string, unknown>();
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj)) for (const [kk, vv] of leaves(v, prefix ? `${prefix}.${k}` : k)) out.set(kk, vv);
  } else out.set(prefix, obj);
  return out;
}

function* sources(dir: string): Generator<string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* sources(p);
    else if (/\.(ts|tsx)$/.test(e.name)) yield p;
  }
}

/* Appels t(…) : t précédé d'un caractère qui n'appartient pas à un identifiant ni à un accès membre.
   Le traducteur ne s'obtient que sous la forme « const t = getT(…) » : tout autre usage de getT (alias, appel
   direct getT(l)("…")) est refusé, sinon ses clés échapperaient au contrôle. */
export function findKeys(code: string): { keys: string[]; dynamic: string[]; aliases: string[] } {
  const keys: string[] = [], dynamic: string[] = [], aliases: string[] = [];
  for (const m of code.matchAll(/(?<![\w$.])getT\s*\(/g)) {
    const avant = code.slice(Math.max(0, m.index! - 40), m.index!);
    if (!/\bconst\s+t\s*=\s*$/.test(avant)) aliases.push(code.slice(m.index!, m.index! + 40).split("\n")[0]!);
  }
  for (const m of code.matchAll(/(?<![\w$.])t\s*\(\s*/g)) {
    const rest = code.slice(m.index! + m[0].length);
    const lit = /^(["'`])((?:(?!\1)[^\\\n$])*)\1\s*[),]/.exec(rest);
    if (lit) keys.push(lit[2]!);
    else dynamic.push(rest.slice(0, 40).split("\n")[0]!);
  }
  return { keys, dynamic, aliases };
}

export function checkI18n(i18nDir: string, srcDir: string, exclude: string[] = []): string[] {
  const errors: string[] = [];
  const data = new Map<string, Map<string, Messages>>(); // langue → espace → contenu
  for (const l of LOCALES) {
    const m = new Map<string, Messages>();
    let files: string[] = [];
    try { files = readdirSync(join(i18nDir, l)).filter((f) => f.endsWith(".json")); } catch { errors.push(`${l} : dossier src/i18n/${l} absent`); }
    for (const f of files) {
      try { m.set(f.slice(0, -5), JSON.parse(readFileSync(join(i18nDir, l, f), "utf8")) as Messages); }
      catch (e) { errors.push(`${l}/${f} : JSON invalide (${(e as Error).message})`); }
    }
    data.set(l, m);
  }
  const nsAll = new Set([...data.values()].flatMap((m) => [...m.keys()]));
  for (const ns of nsAll) {
    const keySets = LOCALES.map((l) => leaves(data.get(l)?.get(ns)));
    const all = new Set(keySets.flatMap((k) => [...k.keys()]));
    LOCALES.forEach((l, i) => {
      if (!data.get(l)?.has(ns)) { errors.push(`${l} : espace de noms ${ns}.json absent`); return; }
      for (const k of all) {
        if (!keySets[i]!.has(k)) errors.push(`${l} : clé ${ns}:${k} absente (présente en ${LOCALES.filter((_, j) => keySets[j]!.has(k)).join(", ")})`);
        else if (typeof keySets[i]!.get(k) !== "string") errors.push(`${l} : clé ${ns}:${k} non textuelle`);
      }
    });
  }
  for (const file of sources(srcDir)) {
    if (exclude.some((x) => file.endsWith(x))) continue;
    const rel = relative(ROOT, file);
    const { keys, dynamic, aliases } = findKeys(readFileSync(file, "utf8"));
    for (const a of aliases) errors.push(`${rel} : getT utilisé hors de « const t = getT(…) » (« ${a}… »)`);
    for (const d of dynamic) errors.push(`${rel} : t() appelé sans clé littérale (« t(${d}… »)`);
    for (const key of keys) {
      const i = key.indexOf(":");
      if (i <= 0) { errors.push(`${rel} : clé « ${key} » sans espace de noms`); continue; }
      const ns = key.slice(0, i), path = key.slice(i + 1);
      for (const l of LOCALES) {
        const msgs = data.get(l)?.get(ns);
        if (!msgs) { errors.push(`${rel} : « ${key} » → ${l}/${ns}.json absent`); continue; }
        if (typeof lookup(msgs, path) !== "string") errors.push(`${rel} : clé « ${key} » absente en ${l}`);
      }
    }
  }
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const errors = checkI18n(join(ROOT, "src", "i18n"), join(ROOT, "src"), [join("src", "lib", "i18n.ts")]);
  if (errors.length) {
    console.error(`ÉCHEC i18n (${errors.length}) :\n${errors.map((e) => `  - ${e}`).join("\n")}`);
    process.exit(1);
  }
  console.log(`OK i18n : ${LOCALES.length} langues, clés cohérentes, toutes les clés du code présentes`);
}
