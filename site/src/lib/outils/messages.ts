/* Textes des outils : espace de noms src/i18n/<langue>/outils.json, passé tel quel aux composants client (qui ne
   peuvent pas lire les fichiers). Le type vient de la version française : une clé absente en français est une erreur
   TypeScript, et check-i18n garantit que les autres langues ont exactement les mêmes clés. */
import type fr from "../../i18n/fr/outils.json";

export type OutilsMessages = typeof fr;

/* Remplace {nom} par la valeur correspondante ; un gabarit non résolu lève une erreur (jamais de « {x} » affiché). */
export function remplir(gabarit: string, valeurs: Record<string, string>): string {
  return gabarit.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = valeurs[k];
    if (v === undefined) throw new Error(`gabarit : valeur {${k}} absente`);
    return v;
  });
}
