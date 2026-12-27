/* JSON-LD Dataset de l'étude « secteur fiduciaire suisse en chiffres » (leçons GEO-22 et GEO-42) : seulement sur la page
   qui publie le tableau et le CSV. Créateur = Organization Justeo (@id) ; isBasedOn = tableaux de l'OFS ; couverture
   temporelle tirée du jeu de données ; aucune licence déclarée (les valeurs sont celles de l'OFS : Justeo ne les
   relicencie pas). dateModified = celle de la page (jamais la date du build). */
import jeu from "../data/etude-fiduciaire.json" with { type: "json" };
import type { ContentItem } from "./content.ts";
import { getT } from "./i18n.ts";
import { ORG_ID } from "./jsonld.ts";
import { abs, HREFLANG } from "./site.ts";
import { FORMES_CSV, formesSvg, SOURCE, TRIMESTRES } from "./formes-juridiques.ts";

export const ETUDE_ID = "guide-secteur-fiduciaire-chiffres";
export const CSV_CHEMIN = "/donnees/secteur-fiduciaire-suisse.csv";

export function datasetLd(item: ContentItem) {
  const t = getT(item.locale);
  const annees = Object.values(jeu.series).flatMap((s) => s.points.map((p) => p[0] as number));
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
    temporalCoverage: `${Math.min(...annees)}/${Math.max(...annees)}`,
    spatialCoverage: { "@type": "Place", name: t("etude:pays") },
    isBasedOn: Object.values(jeu.sources).map((s) => s.url),
    creditText: t("etude:credit"),
    distribution: [{ "@type": "DataDownload", encodingFormat: "text/csv", inLanguage: HREFLANG.fr, contentUrl: abs(CSV_CHEMIN) }],
  };
}

/* JSON-LD Dataset de l'indice des formes juridiques des nouvelles entreprises (FOSC, HR01), même modèle : couverture
   temporelle = premier et dernier trimestre du jeu de données ; isBasedOn = portail de la FOSC. */
export function datasetLdFormes(item: ContentItem) {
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
    temporalCoverage: `${TRIMESTRES[0]!.debut}/${TRIMESTRES.at(-1)!.fin}`,
    spatialCoverage: { "@type": "Place", name: t("etude:pays") },
    isBasedOn: [SOURCE.url],
    creditText: t("etude:formes.credit"),
    distribution: [
      { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: abs(FORMES_CSV) },
      { "@type": "DataDownload", encodingFormat: "image/svg+xml", contentUrl: abs(formesSvg(item.locale)) },
    ],
  };
}
