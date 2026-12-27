import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { LOCALES, type Locale } from "./site.ts";

/* Traductions : un fichier JSON par espace de noms et par langue, src/i18n/<langue>/<espace>.json.
   Clé complète : "<espace>:<chemin.pointé>", par ex. t("ui:footer.legal").
   Clé absente ou non textuelle : t() LÈVE une erreur (le build échoue) au lieu de renvoyer la clé
   (leçon « key-echo » : la clé brute s'affichait sur le site). scripts/check-i18n.mts le vérifie aussi
   statiquement avant le build : toute clé littérale citée dans src/ doit exister dans toutes les langues,
   et seules des clés littérales sont permises. */

export const I18N_DIR = join(process.cwd(), "src", "i18n");

export type Messages = Record<string, unknown>;
const cache = new Map<string, Messages>();

export function loadNamespace(locale: string, ns: string, dir = I18N_DIR): Messages {
  const key = `${dir}|${locale}|${ns}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const file = join(dir, locale, `${ns}.json`);
  if (!existsSync(file)) throw new Error(`i18n : fichier absent ${file}`);
  const data = JSON.parse(readFileSync(file, "utf8")) as Messages;
  cache.set(key, data);
  return data;
}

export const namespaces = (dir = I18N_DIR, locale: string = LOCALES[0]) =>
  readdirSync(join(dir, locale)).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();

export function lookup(messages: Messages, path: string): unknown {
  let cur: unknown = messages;
  for (const part of path.split(".")) {
    if (!cur || typeof cur !== "object" || Array.isArray(cur)) return undefined;
    cur = (cur as Messages)[part];
  }
  return cur;
}

export function translate(locale: string, fullKey: string, dir = I18N_DIR): string {
  const i = fullKey.indexOf(":");
  if (i <= 0) throw new Error(`i18n : clé « ${fullKey} » sans espace de noms (forme attendue "espace:chemin")`);
  const value = lookup(loadNamespace(locale, fullKey.slice(0, i), dir), fullKey.slice(i + 1));
  if (typeof value !== "string") throw new Error(`i18n : clé « ${fullKey} » absente ou non textuelle en ${locale}`);
  return value;
}

export const getT = (locale: Locale) => (fullKey: string) => translate(locale, fullKey);
