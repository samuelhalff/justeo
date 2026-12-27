// node scripts/lint-metadata.mts : contrôle bloquant des métadonnées des contenus (content/<langue>/*.md),
// lancé avant chaque build (prebuild). Code 1 en cas d'erreur (leçon : l'ancien lint sortait 0 sur erreur).
// Usage : node scripts/lint-metadata.mts [dossier de contenus]   (défaut : content/)
//  - title : 1 à 60 caractères, la marque au plus une fois ;
//  - description : 130 à 155 caractères ;
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadAll, type ContentItem } from "../src/lib/content.ts";
import { SITE_NAME } from "../src/lib/site.ts";

export const TITLE_MAX = 60, DESC_MIN = 130, DESC_MAX = 155;
const len = (s: string) => [...s].length;

export function lintMetadata(items: Pick<ContentItem, "file" | "title" | "description">[]): string[] {
  const errors: string[] = [];
  for (const i of items) {
    const t = len(i.title), d = len(i.description);
    if (!t || t > TITLE_MAX) errors.push(`${i.file} : title de ${t} caractères (max ${TITLE_MAX}) : « ${i.title} »`);
    const brand = i.title.toLowerCase().split(SITE_NAME.toLowerCase()).length - 1;
    if (brand > 1) errors.push(`${i.file} : la marque « ${SITE_NAME} » figure ${brand} fois dans le title`);
    if (d < DESC_MIN || d > DESC_MAX) errors.push(`${i.file} : description de ${d} caractères (attendu ${DESC_MIN}–${DESC_MAX})`);
  }
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // Entrée de prebuild (npm run lint:metadata). Un dossier explicite reste un contrôle isolé de métadonnées.
  if (!process.argv[2]) {
    const cwd = join(import.meta.dirname, "../..");
    for (const script of ["scripts/check-content.mjs", "scripts/lint-style.mjs"]) {
      const result = spawnSync(process.execPath, [script], { cwd, stdio: "inherit" });
      if (result.error) throw result.error;
      if (result.status !== 0) process.exitCode = 1;
    }
  }
  let items: ContentItem[];
  try { items = loadAll(process.argv[2] ?? join(fileURLToPath(new URL(".", import.meta.url)), "..", "content")); }
  catch (e) { console.error(`ÉCHEC métadonnées : ${(e as Error).message}`); process.exit(1); }
  const errors = items.length ? lintMetadata(items) : ["aucun contenu trouvé (dossier vide ou absent)"];
  if (errors.length) {
    console.error(`ÉCHEC métadonnées (${errors.length}) :\n${errors.map((e) => `  - ${e}`).join("\n")}`);
    process.exit(1);
  }
  console.log(`OK métadonnées : ${items.length} contenus conformes`);
}
