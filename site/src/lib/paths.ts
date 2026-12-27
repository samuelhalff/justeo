import { abs, DEFAULT_LOCALE, HREFLANG, LOCALES, type Locale } from "./site.ts";

/* Chemin canonique d'un contenu : /<langue>/<slug>/ (barre finale), /<langue>/ pour l'accueil (slug vide).
   Seule fonction qui fabrique les URL de contenu : plan du site, canonical, hreflang et JSON-LD passent par elle. */
export const pathFor = (locale: Locale, slug: string) => `/${locale}/${slug ? `${slug}/` : ""}`;

export type Alternates = { canonical: string; languages: Record<string, string> };

/* canonical + hreflang d'une page à partir de ses versions indexables (langue → chemin).
   - canonical : URL absolue de la version courante ;
   - languages : un code hreflang par version, plus x-default = version française (obligatoire). */
export function buildAlternates(versions: Partial<Record<Locale, string>>, current: Locale): Alternates {
  const self = versions[current];
  if (!self) throw new Error(`buildAlternates : pas de version ${current} dans ${JSON.stringify(versions)}`);
  const fr = versions[DEFAULT_LOCALE];
  if (!fr) throw new Error(`buildAlternates : version ${DEFAULT_LOCALE} absente (x-default impossible)`);
  const languages: Record<string, string> = {};
  for (const l of LOCALES) {
    const p = versions[l];
    if (p) languages[HREFLANG[l]] = abs(p);
  }
  languages["x-default"] = abs(fr);
  return { canonical: abs(self), languages };
}
