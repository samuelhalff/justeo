// node --no-warnings scripts/donnees-citables.mts : écrit les fichiers à télécharger des tableaux de données citables
// (src/lib/tableaux.ts) dans public/donnees/ : un CSV par tableau qui déclare « fichier », et le calendrier des
// échéances au format iCalendar (.ics) dans chaque langue. Les valeurs sont celles du tableau de la page : mêmes jeux
// de données, mêmes faits du registre (résolus en français). --check compare sans écrire ; le test
// tests/unit/tableaux.test.mts fait la même comparaison (un fichier publié périmé fait échouer la CI).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { resoudre } from "../src/lib/jetons.ts";
import { cellule, lignesDe, TABLEAUX, type Langue, type Ligne, type Tableau } from "../src/lib/tableaux.ts";
import { versIcs, ICS_LANGUES, icsChemin } from "../src/lib/calendrier.ts";

const PUBLIC = join(fileURLToPath(new URL(".", import.meta.url)), "..", "public");
const LANGUES: Langue[] = ["fr", "en", "de"];

/* Cellule en texte seul : faits résolus dans la langue, liens Markdown réduits à leur texte, espaces simples. */
function clair(md: string, langue: Langue, erreurs: string[]): string {
  return resoudre(md, langue, erreurs).replace(/\[([^\]]+)\]\((?:[^)\s]+)\)/g, "$1").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();
}
const url = (md: string, erreurs: string[]) => /\]\((https:\/\/[^)\s]+)\)/.exec(resoudre(md, "fr", erreurs))?.[1] ?? "";
const champ = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

export function versCsv(t: Tableau): string {
  const erreurs: string[] = [];
  const parLangue = t.lignes.some((l) => l.langues);
  const lignes: string[][] = [];
  let tete: string[];
  const source = (l: Ligne) => l.source_url ?? url(cellule(l, "source", "fr") ?? "", erreurs);
  const cols = t.colonnes.filter((c) => c.cle !== "source");
  if (parLangue) {
    /* Lignes propres à une langue (texte officiel français ou allemand) : une ligne par libellé, langue en colonne. */
    tete = ["langue", ...cols.map((c) => c.cle), "source_url"];
    for (const l of t.lignes) {
      const langue = (l.langues ?? LANGUES)[0]!;
      lignes.push([langue, ...cols.map((c) => clair(cellule(l, c.cle, langue) ?? "", "fr", erreurs)), source(l)]);
    }
  } else {
    /* Une colonne par langue seulement quand le texte diffère d'une langue à l'autre. */
    const valeurs = t.lignes.map((l) => cols.map((c) => LANGUES.map((g) => clair(cellule(l, c.cle, g) ?? "", g, erreurs))));
    const traduite = cols.map((_c, i) => valeurs.some((v) => new Set(v[i]).size > 1));
    tete = [...cols.flatMap((c, i) => (traduite[i] ? LANGUES.map((g) => `${c.cle}_${g}`) : [c.cle])), "source_url"];
    t.lignes.forEach((l, k) => lignes.push([...cols.flatMap((_c, i) => (traduite[i] ? valeurs[k]![i]! : [valeurs[k]![i]![0]!])), source(l)]));
  }
  if (erreurs.length) throw new Error(`CSV ${t.id} :\n  - ${[...new Set(erreurs)].join("\n  - ")}`);
  return [tete, ...lignes].map((l) => l.map(champ).join(",")).join("\n") + "\n";
}

/* Fichiers publiés : chemin sous public/ → contenu. */
export function fichiers(): Map<string, string> {
  const out = new Map<string, string>();
  for (const t of Object.values(TABLEAUX)) if (t.fichier) out.set(`donnees/${t.fichier}`, versCsv(t));
  for (const l of ICS_LANGUES) out.set(icsChemin(l).replace(/^\//, ""), versIcs(lignesDe(TABLEAUX["calendrier-2027"]!, l), l));
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let perimes = 0;
  for (const [chemin, contenu] of fichiers()) {
    const cible = join(PUBLIC, chemin);
    if (process.argv.includes("--check")) {
      let actuel = "";
      try { actuel = readFileSync(cible, "utf8"); } catch { /* absent */ }
      if (actuel !== contenu) { perimes++; console.error(`périmé : public/${chemin}`); }
    } else {
      mkdirSync(dirname(cible), { recursive: true });
      writeFileSync(cible, contenu);
      console.log(`public/${chemin}`);
    }
  }
  if (perimes) { console.error("relancer : node --no-warnings scripts/donnees-citables.mts"); process.exit(1); }
}
