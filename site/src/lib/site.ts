/* Réglages du site. Aucune dépendance (importable par les tests Node et les scripts). */

/* Seul interrupteur de l'indexation : à false, toutes les pages portent noindex, le plan du site est vide et
   robots.txt bloque l'exploration (modèle guide-assurance). */
export const INDEXABLE = true;

export const SITE_URL = "https://justeo.ch";
export const SITE_NAME = "Justeo";

/* Langues (docs/DECISIONS.md : identiques à l'existant) ; fr = langue par défaut et x-default. */
export const LOCALES = ["fr", "en", "de", "es", "pt"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";
export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (LOCALES as readonly string[]).includes(v);

/* Codes hreflang par langue. */
export const HREFLANG: Record<Locale, string> = { fr: "fr-CH", en: "en", de: "de-CH", es: "es", pt: "pt" };
/* og:locale au format langue_TERRITOIRE du protocole Open Graph (revue du 23.12). */
export const OG_LOCALE: Record<Locale, string> = { fr: "fr_CH", en: "en_GB", de: "de_CH", es: "es_ES", pt: "pt_PT" };

/* Nom de chaque langue dans cette langue (sélecteur de langue) : identique quelle que soit la page. */
export const LANGUAGE_NAMES: Record<Locale, string> = { fr: "Français", en: "English", de: "Deutsch", es: "Español", pt: "Português" };

export const abs = (path: string) => `${SITE_URL}${path}`;
