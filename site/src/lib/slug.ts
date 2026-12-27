/* Slugs d'URL : ASCII minuscule seulement (leçon : un slug accentué a donné des 404 dans 5 langues).
   Mots séparés par un seul tiret, sans tiret en tête ni en fin. La chaîne vide est réservée à l'accueil. */
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const isValidSlug = (s: string) => SLUG_RE.test(s);

/* Slug de contenu : un ou plusieurs segments valides séparés par « / » (ex. « outils/charges-sociales »),
   sans barre en tête, en fin ni double. Chaque segment suit la règle ASCII ci-dessus. */
export const isValidSlugPath = (s: string) => s !== "" && s.split("/").every(isValidSlug);
