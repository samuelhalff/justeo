/* Tableaux de données citables (chiffres clés, liste de contrôle, calendrier, taux par branche, cotisations par canton,
   glossaire). Un jeu de données par tableau, src/data/tableaux/<id>.json : les lignes n'y figurent qu'une fois, avec
   leurs libellés fr/en/de, et servent au tableau de la page (jeton {{tableau:<id>}}, src/lib/jetons.ts) comme au
   fichier à télécharger (scripts/donnees-citables.mts). Le jeton est remplacé par du Markdown ordinaire avant la
   résolution des faits : mêmes tableaux, mêmes styles et mêmes contrôles que le reste du contenu.
   Valeur d'une cellule :
   - texte (ou { fr, en, de }), qui peut contenir des jetons {{fact:…}} et des liens Markdown ;
   - à défaut, pour une ligne qui porte « fait » : colonnes « valeur » (affichage du fait), « base » (référence légale)
     et « source » (lien vers la source officielle du fait) ;
   - à défaut, colonne « source » : lien vers « source_url » de la ligne.
   Une ligne sans fait porte sa propre preuve : source_url (https), quote (citation de la source) et date_checked,
   contrôlées par tests/unit/tableaux.test.mts. Identifiant ou cellule inconnus : le build échoue. */
import chiffres from "../data/tableaux/chiffres-cles-2027.json" with { type: "json" };
import checklist from "../data/tableaux/checklist-comptable.json" with { type: "json" };
import calendrier from "../data/tableaux/calendrier-2027.json" with { type: "json" };
import tdfn from "../data/tableaux/tdfn-2027.json" with { type: "json" };
import cantons from "../data/tableaux/charges-cantons-2027.json" with { type: "json" };
import glossaire from "../data/tableaux/glossaire.json" with { type: "json" };

export type Langue = "fr" | "en" | "de";
export type Texte = string | Partial<Record<Langue, string>>;
export type Ligne = { fait?: string; source_url?: string; quote?: string; date_checked?: string; langues?: Langue[] } & Record<string, unknown>;
export type Colonne = { cle: string; titre: Texte };
export type Tableau = {
  id: string;
  /* « table » : tableau Markdown ; « fiches » : un intertitre de niveau 3 par ligne (glossaire). */
  forme?: "table" | "fiches";
  colonnes: Colonne[];
  lignes: Ligne[];
  /* Fichier publié sous /donnees/ (CSV) ; colonnes supplémentaires du fichier, hors tableau. */
  fichier?: string;
};

export const TABLEAUX: Record<string, Tableau> = Object.fromEntries(
  ([chiffres, checklist, calendrier, tdfn, cantons, glossaire] as unknown as Tableau[]).map((t) => [t.id, t]),
);

const LANGUES: readonly Langue[] = ["fr", "en", "de"];
export const langueTableau = (locale: string): Langue => ((LANGUES as readonly string[]).includes(locale) ? (locale as Langue) : "en");

/* Nom d'hôte affiché comme texte du lien de source (identique dans toutes les langues). */
export const hote = (url: string) => new URL(url).hostname.replace(/^www\./, "");

export function texte(v: unknown, langue: Langue): string | undefined {
  if (typeof v === "string") return v;
  if (v && typeof v === "object") {
    const t = (v as Record<string, unknown>)[langue];
    if (typeof t === "string") return t;
  }
  return undefined;
}

export function dateEnLettres(iso: string, langue: Langue): string {
  const x = new Date(`${iso}T12:00:00Z`);
  const s = new Intl.DateTimeFormat(`${langue}-CH`, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(x);
  return langue === "fr" && x.getUTCDate() === 1 ? s.replace(/ 1 /, " 1er ") : s;
}

/* Cellule d'une ligne, en Markdown (jetons {{fact:…}} non encore résolus). */
export function cellule(ligne: Ligne, cle: string, langue: Langue): string | undefined {
  /* Colonne « date » : date ISO du jeu de données, écrite en toutes lettres dans la langue de la page. */
  if (cle === "date" && typeof ligne.date === "string" && /^\d{4}-\d\d-\d\d$/.test(ligne.date)) return dateEnLettres(ligne.date, langue);
  const propre = texte(ligne[cle], langue);
  if (propre !== undefined) return propre;
  if (ligne.fait) {
    if (cle === "valeur") return `{{fact:${ligne.fait}}}`;
    if (cle === "base") return `{{fact:${ligne.fait}|ref}}`;
    if (cle === "source") return `[${SOURCE_FAIT}]({{fact:${ligne.fait}|source}})`;
    /* Référence légale qui renvoie à la source officielle du fait. */
    if (cle === "base_liee") return `[{{fact:${ligne.fait}|ref}}]({{fact:${ligne.fait}|source}})`;
  }
  if (cle === "source" && ligne.source_url) return `[${hote(ligne.source_url)}](${ligne.source_url})`;
  return undefined;
}
/* Texte du lien de source d'un fait : remplacé par l'hôte une fois l'URL connue (voir lienSources). */
const SOURCE_FAIT = "JUSTEO7SOURCE7";
/* Après résolution des faits : « [JUSTEO7SOURCE7](https://hôte/…) » → « [hôte](https://hôte/…) ». */
export const lienSources = (md: string) => md.replace(new RegExp(`\\[${SOURCE_FAIT}\\]\\((https:\\/\\/[^)\\s]+)\\)`, "g"), (_m, url: string) => `[${hote(url)}](${url})`);

/* Barre verticale échappée pour le tableau Markdown, sauf dans un jeton {{fact:…|ref}}. */
const echapper = (s: string) => s.replace(/\{\{[^}]*\}\}|\|/g, (m) => (m === "|" ? "\\|" : m)).replace(/\s*\n\s*/g, " ").trim();

/* Lignes affichées dans une langue (« langues » restreint une ligne, par exemple la liste officielle en français ou en allemand). */
export const lignesDe = (t: Tableau, langue: Langue) => t.lignes.filter((l) => !l.langues || l.langues.includes(langue));

export function tableauMarkdown(id: string, locale: string, errors: string[]): string | undefined {
  const t = TABLEAUX[id];
  if (!t) { errors.push(`tableau inconnu : ${id}`); return; }
  const langue = langueTableau(locale);
  const lignes = lignesDe(t, langue);
  if (!lignes.length) { errors.push(`tableau ${id} : aucune ligne en ${langue}`); return; }
  const val = (l: Ligne, c: Colonne, i: number) => {
    const v = cellule(l, c.cle, langue);
    if (v === undefined || !v.trim()) { errors.push(`tableau ${id}, ligne ${i + 1} : cellule « ${c.cle} » absente (${langue})`); return ""; }
    return v;
  };
  const titre = (c: Colonne) => texte(c.titre, langue) ?? (errors.push(`tableau ${id} : titre de colonne « ${c.cle} » absent (${langue})`), "");
  if (t.forme === "fiches") {
    /* Glossaire : « ### terme {#ancre} », puis les autres colonnes en lignes « libellé : valeur ». */
    return lignes.map((l, i) => {
      const [tete, ...reste] = t.colonnes;
      const ancre = typeof l.ancre === "string" ? ` {#${l.ancre}}` : "";
      return `### ${val(l, tete!, i)}${ancre}\n\n${reste.map((c) => (c.cle === "definition" ? val(l, c, i) : `${titre(c)} : ${val(l, c, i)}`)).join("\n\n")}`;
    }).join("\n\n");
  }
  const tete = `| ${t.colonnes.map((c) => echapper(titre(c))).join(" | ")} |\n|${t.colonnes.map(() => "---").join("|")}|`;
  return `${tete}\n${lignes.map((l, i) => `| ${t.colonnes.map((c) => echapper(val(l, c, i))).join(" | ")} |`).join("\n")}`;
}
