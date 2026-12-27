/* Années disponibles du calculateur de charges sociales : une table complète et vérifiée par année
   (src/data/facts/social-<année>.ts). Une année n'est proposée que si toutes ses valeurs officielles sont publiées. */
import { SOCIAL_2026, type Fact } from "./social-2026.ts";
import { SOCIAL_2027, type Social } from "./social-2027.ts";

export const SOCIAL_PAR_ANNEE: Record<number, Social> = { 2026: SOCIAL_2026, 2027: SOCIAL_2027 };
export const ANNEES_SOCIAL = Object.keys(SOCIAL_PAR_ANNEE).map(Number).sort((a, b) => a - b);

export function social(annee: number): Social {
  const s = SOCIAL_PAR_ANNEE[annee];
  if (!s) throw new Error(`charges sociales : pas de taux publiés pour ${annee}`);
  return s;
}

/* Année par défaut à une date (AAAA-MM-JJ) : l'année civile si elle est disponible, sinon la plus proche disponible
   (la plus récente après la dernière année publiée). */
export function anneeSocialePour(date: string): number {
  const a = Number(date.slice(0, 4));
  if (SOCIAL_PAR_ANNEE[a]) return a;
  const avant = ANNEES_SOCIAL.filter((x) => x < a);
  return avant.length ? avant[avant.length - 1]! : ANNEES_SOCIAL[0]!;
}

export function faitsSociaux(s: Social): Fact[] {
  const out: Fact[] = [];
  const walk = (o: unknown) => {
    if (o && typeof o === "object") {
      if ("value" in o && "source" in o) out.push(o as Fact);
      else for (const v of Object.values(o)) walk(v);
    }
  };
  walk(s);
  return out;
}

/* Faits de toutes les années, sans doublon (même valeur, base légale et source) : sources affichées sous l'outil. */
export function faitsSociauxTousAns(): Fact[] {
  const vus = new Map<string, Fact>();
  for (const a of ANNEES_SOCIAL) for (const f of faitsSociaux(social(a))) vus.set(`${f.value}|${f.ref}|${f.source}`, f);
  return [...vus.values()];
}
