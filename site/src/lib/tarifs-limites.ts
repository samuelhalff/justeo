/* Limites et suppléments publiés dans un texte de tarifs.json (aucun champ numérique) : extraits du texte, le build
   échoue si le texte change sans la limite. Module léger, importable par le code client (estimateur) comme par les
   surfaces lisibles par machine (lib/jsonld-pages.ts) : une seule lecture, mêmes chiffres partout. */
import { tarif } from "./tarifs.ts";

export function nombreDans(id: string, champ: "inclus" | "prealables" | "delai" | "depassement", motif: RegExp): string {
  const v = tarif(id)[champ] as string | readonly string[] | undefined;
  const m = (typeof v === "string" ? [v] : v ?? []).map((x) => motif.exec(x)).find((x) => x !== null);
  if (!m?.[1]) throw new Error(`tarifs.json : ${id}.${champ} sans la limite attendue ${motif}`);
  return m[1];
}

/* Suppléments de la comptabilité au-delà du volume convenu (comptabilite.suivi_simple.depassement), hors TVA. */
export const TRANCHE_ECRITURES = nombreDans("comptabilite.suivi_simple", "depassement", /chaque tranche de ([\d’']+) écritures/);
export const PRIX_TRANCHE = nombreDans("comptabilite.suivi_simple", "depassement", /écritures en plus coûte CHF (\d+)/);
export const PRIX_COMPTE = nombreDans("comptabilite.suivi_simple", "depassement", /compte bancaire ou carte en plus CHF (\d+) par an/);
const nombre = (s: string) => Number(s.replace(/[’']/g, ""));
export const TRANCHE_ECRITURES_N = nombre(TRANCHE_ECRITURES);
export const PRIX_TRANCHE_N = nombre(PRIX_TRANCHE);
export const PRIX_COMPTE_N = nombre(PRIX_COMPTE);
