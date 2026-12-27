/* Métadonnées d'une page de contenu : contentMetadata (titre, description, canonical, hreflang) + Open Graph localisé
   (image OG de la langue, public/og/og-<langue>.png, 1200×630). */
import type { Metadata } from "next";
import type { ContentItem } from "./content.ts";
import { contentMetadata } from "./metadata.ts";
import { ROUTES } from "./routes.ts";
import { abs, OG_LOCALE } from "./site.ts";

export function pageMetadata(item: ContentItem): Metadata {
  const m = contentMetadata(item);
  const commun = { title: item.title, description: item.description, url: abs(item.path), locale: OG_LOCALE[item.locale], siteName: "Justeo",
    images: [{ url: `/og/og-${item.locale}.png`, width: 1200, height: 630 }] };
  /* Guides : og:type article, avec les dates du contenu (passe 10, défaut V). */
  const guide = (ROUTES as Record<string, { type: string }>)[item.id]?.type === "guide";
  return {
    ...m,
    openGraph: guide
      ? { ...commun, type: "article", publishedTime: item.datePublished, modifiedTime: item.dateModified }
      : { ...commun, type: "website" },
  };
}
