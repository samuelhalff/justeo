/* JSON-LD des pages qui publient un tableau de données citable (src/lib/tableaux.ts) et son fichier à télécharger :
   Dataset avec DataDownload, même modèle que l'étude du secteur fiduciaire (src/lib/jsonld-etude.ts). isBasedOn = les
   sources officielles de la page (en-tête « sources ») ; aucune licence déclarée (valeurs des sources officielles, non
   relicenciées). Glossaire : DefinedTermSet, un DefinedTerm par terme, avec ses équivalents dans les deux autres
   langues. dateModified = celle de la page, jamais la date du build. */
import type { ContentItem } from "./content.ts";
import { getT } from "./i18n.ts";
import { ORG_ID } from "./jsonld.ts";
import { resoudre } from "./jetons.ts";
import { abs, HREFLANG } from "./site.ts";
import { icsChemin } from "./calendrier.ts";
import { cellule, langueTableau, lignesDe, TABLEAUX, type Langue } from "./tableaux.ts";

type Fichier = { chemin: string; format: string };
const csv = (id: string): Fichier => ({ chemin: `/donnees/${TABLEAUX[id]!.fichier!}`, format: "text/csv" });

/* Page (identifiant de contenu) → fichiers publiés et période couverte. */
export const PAGES_DONNEES: Record<string, { fichiers: (langue: Langue) => Fichier[]; periode?: string }> = {
  "guide-montants-2027": { fichiers: () => [csv("chiffres-cles-2027")], periode: "2027" },
  "guide-obligations-comptables-pme": { fichiers: () => [csv("checklist-comptable")] },
  "guide-calendrier-fiscal-social-2027": { fichiers: (l) => [{ chemin: icsChemin(l), format: "text/calendar" }, csv("calendrier-2027")], periode: "2027" },
  "guide-tdfn-2027": { fichiers: () => [csv("tdfn-2027")], periode: "2027" },
  "guide-charges-patronales-cantons-2027": { fichiers: () => [csv("charges-cantons-2027")], periode: "2027" },
  "guide-glossaire": { fichiers: () => [csv("glossaire")] },
};
export const GLOSSAIRE_ID = "guide-glossaire";

export function datasetLdCitable(item: ContentItem) {
  const page = PAGES_DONNEES[item.id];
  if (!page) return null;
  const t = getT(item.locale);
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    "@id": `${abs(item.path)}#dataset`,
    name: item.h1,
    description: item.description,
    url: abs(item.path),
    inLanguage: HREFLANG[item.locale],
    creator: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    datePublished: item.datePublished,
    dateModified: item.dateModified,
    ...(page.periode ? { temporalCoverage: page.periode } : {}),
    spatialCoverage: { "@type": "Place", name: t("etude:pays") },
    isBasedOn: item.sources.map((s) => s.url),
    distribution: page.fichiers(langueTableau(item.locale)).map((f) => ({ "@type": "DataDownload", encodingFormat: f.format, contentUrl: abs(f.chemin) })),
  };
}

/* Texte seul d'une cellule : jetons résolus dans la langue, liens Markdown réduits à leur texte. */
function clair(md: string, item: ContentItem): string {
  const erreurs: string[] = [];
  const s = resoudre(md, item.locale, erreurs).replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1").replace(/\s+/g, " ").trim();
  if (erreurs.length) throw new Error(`glossaire (${item.locale}) : ${erreurs.join(" ; ")}`);
  return s;
}

export function glossaireLd(item: ContentItem) {
  const jeu = TABLEAUX.glossaire!;
  const langue = langueTableau(item.locale);
  const autres = (["fr", "en", "de"] as const).filter((l) => l !== langue);
  return {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    "@id": `${abs(item.path)}#glossaire`,
    name: item.h1,
    url: abs(item.path),
    inLanguage: HREFLANG[item.locale],
    publisher: { "@id": ORG_ID },
    hasDefinedTerm: lignesDe(jeu, langue).map((l) => ({
      "@type": "DefinedTerm",
      name: clair(cellule(l, `terme_${langue}`, langue) ?? "", item),
      alternateName: autres.map((a) => clair(cellule(l, `terme_${a}`, a) ?? "", item)),
      description: clair(cellule(l, "definition", langue) ?? "", item),
      inDefinedTermSet: `${abs(item.path)}#glossaire`,
    })),
  };
}
