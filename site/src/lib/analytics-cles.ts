/* Mesure : nom de l'événement et identité technique seulement (revue codex rev26, I8). Aucune saisie ni sélection du
   visiteur ne part vers GA4 ou PostHog : ni canton, ni âge, ni période, ni forme juridique, ni prestation, ni langue
   choisie. Liste fermée, appliquée au dernier moment par track(), phCapture() et mesurer(). */
export const CLES_MESURE = ["tool_name", "tool_action", "form_id"] as const;

export function sansSaisies(p: Record<string, string | number | boolean> = {}): Record<string, string | number | boolean> {
  return Object.fromEntries(Object.entries(p).filter(([k]) => (CLES_MESURE as readonly string[]).includes(k)));
}
