/* JSON-LD par type de page, en complément du graphe du site (src/lib/jsonld.ts, présent sur toutes les pages) :
   - BreadcrumbList : reprend exactement le fil d'Ariane visible ;
   - Service : provider = Organization Justeo (@id), areaServed = Suisse ; jamais AccountingService, jamais d'avis
     ni de note (aucune affirmation invérifiable) ;
   - Article : guides, dateModified = dateModified du contenu ;
   - FAQPage : seulement si la FAQ est rendue visible sur la page (mêmes textes) ;
   - WebApplication (chaque calculateur, gratuit, sans note ni avis) ; CollectionPage + ItemList (index des
     calculateurs, mêmes entrées et même ordre que la liste visible) — SEO-45, revue Codex n° 28. */
import type { ContentItem } from "./content.ts";
import { getT } from "./i18n.ts";
import { ORG_ID, WEBSITE_ID } from "./jsonld.ts";
import { remplir } from "./outils/messages.ts";
import { abs, HREFLANG, type Locale } from "./site.ts";
import { ENVOIS_MOIS } from "./tarifs.ts";
import { resoudre } from "./jetons.ts";
import { typo } from "./typo.ts";
import { nombreDans, PRIX_COMPTE, PRIX_TRANCHE, TRANCHE_ECRITURES } from "./tarifs-limites.ts";
export { PRIX_COMPTE, PRIX_TRANCHE, TRANCHE_ECRITURES };

export type Crumb = { name: string; path?: string };

export function breadcrumbLd(crumbs: Crumb[], currentPath: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: abs(c.path ?? currentPath) })),
  };
}

/* Zone desservie (revue du 23.12 : « CH » contredisait les pages) : Genève et Vaud ; domiciliation à Genève seulement. */
const CANTON = (nom: string) => ({ "@type": "AdministrativeArea", name: nom, containedInPlace: { "@type": "Country", name: "CH" } });
/* Limites publiées dans un texte de tarifs.json : extraction partagée avec l'estimateur (lib/tarifs-limites.ts). */
export const VARIABLES_FICHE = nombreDans("salaires.par_collaborateur", "inclus", /Jusqu'à (\d+) éléments variables par fiche/);
export const MOIS_DERNIERES_PIECES = nombreDans("comptabilite.suivi_simple", "prealables", /au plus tard (\d+) mois après la clôture/);
/* Délais et suppléments publiés (revue codex du 24.12, parité des surfaces) : même texte sur la grille, le JSON-LD,
   /llms.txt, le profil IA et le calculateur. Le supplément par tranche vaut pour l'exercice qui dépasse, comme la grille. */
export const SEMAINES_COMPTES = nombreDans("comptabilite.suivi_simple", "delai", /sous (\d+) semaines/);
export const JOURS_PAIE = nombreDans("salaires.par_collaborateur", "delai", /sous (\d+) jours ouvrables/);
export const HEURES_REVISEUR = nombreDans("comptabilite.suivi_simple", "inclus", /jusqu'à (\d+) heures par an/);

/* Conditions de dépassement d'un forfait : le texte publié de tarifs.json (traductions : src/data/tarifs-i18n), seule
   formulation des suppléments sur la grille, la FAQ de la prestation, l'Offer JSON-LD, /llms.txt et le calculateur
   (notation du 25.12 : trois formulations des mêmes montants). */
export function depassementTarif(locale: Locale, id: string): string {
  const errors: string[] = [];
  const texte = resoudre(`{{tarif:${id}.depassement}}`, locale, errors);
  if (errors.length) throw new Error(errors.join(", "));
  return typo(locale, texte);
}

/* Restrictions et exclusions d'un forfait, mêmes textes sur la grille des tarifs, l'Offer JSON-LD et /llms.txt
   (revues du 24.12 : elles disparaissaient des représentations courtes). Clés littérales (check-i18n). */
/* avecDepassement : faux pour la cellule de la grille, qui publie les conditions de dépassement juste dessous, repliées. */
export function restrictionsTarif(locale: Locale, id: string, avecDepassement = true): string | undefined {
  const t = getT(locale);
  switch (id) {
    case "comptabilite.suivi_simple": {
      const base = remplir(t("ui:tarifs.r_comptabilite"), { mois: MOIS_DERNIERES_PIECES, semaines: SEMAINES_COMPTES, heures: HEURES_REVISEUR });
      return avecDepassement ? `${base} ${depassementTarif(locale, id)}` : base;
    }
    case "salaires.par_collaborateur": return remplir(t("ui:tarifs.r_salaires"), { variables: VARIABLES_FICHE, jours: JOURS_PAIE });
    /* Même phrase que la carte prix des salaires (ui:offer.sourceCanton). */
    case "salaires.impot_source": return t("ui:offer.sourceCanton");
    case "tva.decomptes": return t("ui:tarifs.r_tva");
    case "domiciliation.siege": return remplir(t("ui:tarifs.r_domiciliation"), { envois: String(ENVOIS_MOIS) });
    default: return undefined;
  }
}

/* Forfait qui porte le prix d'appel d'une page de prestation soumise à restrictions. */
export const TARIF_RESTREINT: Readonly<Record<string, string>> = {
  "service-comptabilite": "comptabilite.suivi_simple", "service-odoo": "comptabilite.suivi_simple", "service-independants": "comptabilite.suivi_simple",
  "service-salaires": "salaires.par_collaborateur", "service-tva": "tva.decomptes", "service-domiciliation": "domiciliation.siege",
};

/* Description d'une offre : condition de la carte prix, puis restrictions du forfait. */
export function descriptionOffre(locale: Locale, serviceId: string, condition?: string): string | undefined {
  const id = TARIF_RESTREINT[serviceId];
  const r = id ? restrictionsTarif(locale, id) : undefined;
  return [condition, r].filter((x): x is string => !!x).join(" ") || undefined;
}

export type OffreLd = { min: number; dès: boolean; unite: string; condition?: string; nom?: string };

/* Plusieurs offres nommées possibles (passe 10, défaut U : création d'une Sàrl et d'une SA, chacune avec ses
   conditions). Une seule offre : objet unique, comme avant. */
export function serviceLd(item: ContentItem, name: string, offre?: OffreLd | OffreLd[]) {
  const liste = offre === undefined ? [] : Array.isArray(offre) ? offre : [offre];
  const page = abs(item.path);
  /* Prix publiés (grille des tarifs), HT ; « dès » = prix plancher. Jamais l'ouverture de dossier (DECISIONS, 23.12). */
  const offres = liste.map((o) => {
    const description = descriptionOffre(item.locale, item.id, o.condition);
    const prix = { "@type": "UnitPriceSpecification", priceCurrency: "CHF", unitText: o.unite, valueAddedTaxIncluded: false, ...(o.dès ? { minPrice: o.min } : { price: o.min }) };
    return { "@type": "Offer", ...(o.nom ? { name: o.nom } : {}), priceCurrency: "CHF", ...(o.dès ? {} : { price: o.min }), priceSpecification: prix, url: abs(item.path), ...(description ? { description } : {}),
      /* Forfait de création : siège à Genève ; ailleurs, prix dans l'offre (tarifs.json). */
      ...(item.id === "service-creation-entreprise" || item.id === "service-startups" ? { areaServed: CANTON("Genève") } : {}) };
  });
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${abs(item.path)}#service`,
    name,
    description: item.description,
    url: page,
    /* Langue portée par la page, pas par le Service (inLanguage hors des types de Service : revues du 24.12). */
    mainEntityOfPage: { "@type": "WebPage", "@id": `${page}#webpage`, url: page, inLanguage: HREFLANG[item.locale], isPartOf: { "@id": WEBSITE_ID } },
    provider: { "@id": ORG_ID },
    areaServed: item.id === "service-domiciliation" ? [CANTON("Genève")] : [CANTON("Genève"), CANTON("Vaud")],
    ...(offres.length === 1 ? { offers: offres[0] } : offres.length > 1 ? { offers: offres } : {}),
  };
}

export function articleLd(item: ContentItem) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${abs(item.path)}#article`,
    headline: item.h1,
    description: item.description,
    url: abs(item.path),
    mainEntityOfPage: abs(item.path),
    inLanguage: HREFLANG[item.locale],
    datePublished: item.datePublished,
    dateModified: item.dateModified,
    author: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": WEBSITE_ID },
  };
}

export function faqLd(faq: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function webApplicationLd(item: ContentItem) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "@id": `${abs(item.path)}#app`,
    name: item.h1,
    description: item.description,
    url: abs(item.path),
    inLanguage: HREFLANG[item.locale],
    applicationCategory: "FinanceApplication",
    operatingSystem: "Any",
    browserRequirements: "JavaScript",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "CHF" },
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": WEBSITE_ID },
  };
}

export function collectionLd(item: ContentItem, entries: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${abs(item.path)}#collection`,
    name: item.h1,
    description: item.description,
    url: abs(item.path),
    inLanguage: HREFLANG[item.locale],
    isPartOf: { "@id": WEBSITE_ID },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: entries.length,
      itemListElement: entries.map((e, i) => ({ "@type": "ListItem", position: i + 1, name: e.name, url: abs(e.path) })),
    },
  };
}
