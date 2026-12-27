import { loadAll } from "./content.ts";
import { buildAlternates } from "./paths.ts";
import { abs, type Locale } from "./site.ts";

/* Entrées du plan du site : pages indexables seulement, <loc>, <lastmod> et paires de langues ; ni priority ni
   changefreq. lastmod = dateModified du fichier de contenu, JAMAIS la date du build (fausse fraîcheur). */
export type SitemapEntry = { url: string; lastModified: string; alternates: { languages: Record<string, string> } };

export function sitemapEntries(): SitemapEntry[] {
  const items = loadAll().filter((i) => i.indexable);
  return items.map((i) => {
    const versions: Partial<Record<Locale, string>> = {};
    for (const o of items) if (o.id === i.id) versions[o.locale] = o.path;
    return { url: abs(i.path), lastModified: i.dateModified, alternates: { languages: buildAlternates(versions, i.locale).languages } };
  });
}
