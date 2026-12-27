import type { Metadata } from "next";
import { buildAlternates } from "./paths.ts";
import { indexableVersions, type ContentItem } from "./content.ts";

/* Métadonnées d'une page de contenu : titre exact (aucun gabarit de marque dans la mise en page, la marque une
   seule fois), description, canonical et hreflang depuis les versions indexables. Page non indexable : noindex,
   ni canonical ni hreflang. */
export function contentMetadata(item: ContentItem): Metadata {
  const base: Metadata = { title: { absolute: item.title }, description: item.description };
  if (!item.indexable) return { ...base, robots: { index: false, follow: true } };
  const alt = buildAlternates(indexableVersions(item.id), item.locale);
  return { ...base, alternates: { canonical: alt.canonical, languages: alt.languages } };
}
