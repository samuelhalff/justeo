import { readFileSync } from "node:fs";
import { join } from "node:path";

/* Logo du site : UN SEUL fichier source, src/brand/logo.svg (couleur currentColor). Changer de logo = remplacer ce fichier
   (par ex. par design/logo/final/justeo-logo.svg). Lu au build (export statique), inséré en ligne. Décoratif : le lien
   parent porte le nom. Les favicons sont déclarés dans src/lib/brand.ts. */
const SOURCE = readFileSync(join(process.cwd(), "src", "brand", "logo.svg"), "utf8");
const VIEWBOX = /viewBox="([^"]+)"/.exec(SOURCE)?.[1] ?? "0 0 100 40";
const INNER = SOURCE.replace(/^[\s\S]*?<svg\b[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/<title>[\s\S]*?<\/title>/g, "");

export function Wordmark() {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox={VIEWBOX} fill="currentColor" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: INNER }} />;
}
