/* Calendrier des échéances (bloc « Deadlines », components/site/blocks.tsx) calculé depuis le registre de faits publié
   (src/data/facts.json) : aucune date ni aucun article tapé à la main dans les textes traduits (audit des leçons n° 40).
   - Période fiscale affichée : la dernière dont l'échéance la plus tardive (sociétés genevoises, 30 avril) n'est pas
     passée à la date du build ; les échéances déjà passées sont retirées.
   - TVA : fin du 4e trimestre + délai du fait tva.delai_decompte (jours). Autres : jour et mois de la règle générale,
     dont la concordance avec le texte du fait est contrôlée par tests/unit/echeances.test.mts.
   - Fin de validité : si toutes les échéances sont passées (build tardif), la liste est vide et le test échoue. */
import facts from "../data/facts.json" with { type: "json" };
import de from "../data/facts-i18n/de.json" with { type: "json" };
import en from "../data/facts-i18n/en.json" with { type: "json" };
import es from "../data/facts-i18n/es.json" with { type: "json" };
import pt from "../data/facts-i18n/pt.json" with { type: "json" };
import type { Locale } from "./site.ts";

type Fait = { id: string; value: string; law_ref?: string; source_url?: string; status: string };
const FAITS = (facts as { faits: Fait[] }).faits;
export function fait(id: string): Fait {
  const f = FAITS.find((x) => x.id === id);
  if (!f || !["VERIFIED", "DISCREPANCY"].includes(f.status)) throw new Error(`échéance : fait ${id} absent ou non vérifié`);
  return f;
}

export type Echeance = { cle: "tva" | "vd" | "gePp" | "gePm"; d: string; annee: number; url: string; ref: string };

/* Règle générale (jour, mois) de chaque échéance annuelle, rattachée à son fait. */
export const REGLES = {
  vd: { fait: "vd.pp_delai_depot", jour: 15, mois: 3 },
  gePp: { fait: "ge.pp_delai_depot", jour: 31, mois: 3 },
  gePm: { fait: "ge.pm_declaration_delai", jour: 30, mois: 4 },
} as const;

const iso = (a: number, m: number, j: number) => new Date(Date.UTC(a, m - 1, j)).toISOString().slice(0, 10);

export function echeances(aujourdhui: string = new Date().toISOString().slice(0, 10)): Echeance[] {
  const an = Number(aujourdhui.slice(0, 4));
  const pm = REGLES.gePm;
  /* Période fiscale P : échéances en P + 1. */
  const p = aujourdhui <= iso(an, pm.mois, pm.jour) ? an - 1 : an;
  const tva = fait("tva.delai_decompte");
  const jours = Number(tva.value);
  if (!Number.isInteger(jours) || jours <= 0) throw new Error("échéance : délai TVA invalide");
  const finT4 = Date.UTC(p, 11, 31);
  const lignes: Echeance[] = [
    { cle: "tva", d: new Date(finT4 + jours * 86_400_000).toISOString().slice(0, 10), annee: p, url: tva.source_url ?? "", ref: tva.law_ref ?? "" },
    ...(["vd", "gePp", "gePm"] as const).map((cle) => {
      const r = REGLES[cle], f = fait(r.fait);
      return { cle, d: iso(p + 1, r.mois, r.jour), annee: p, url: f.source_url ?? "", ref: f.law_ref ?? "" };
    }),
  ];
  return lignes.filter((l) => l.d >= aujourdhui).sort((a, b) => a.d.localeCompare(b.d));
}

export function dateLongue(locale: Locale, d: string): string {
  const x = new Date(`${d}T12:00:00Z`);
  const s = new Intl.DateTimeFormat(`${locale}-CH`, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(x);
  return locale === "fr" && x.getUTCDate() === 1 ? s.replace(/^1 /, "1er ") : s;
}

/* Référence légale dans la langue de la page (src/data/facts-i18n, comme les jetons {{fact:<id>|ref}}) ; une
   traduction absente fait échouer le build plutôt que de mêler du français. */
const I18N = { de, en, es, pt } as unknown as Partial<Record<Locale, Record<string, { ref?: string } | undefined>>>;
export function refLocale(e: Echeance, locale: Locale, id = "tva.delai_decompte"): string {
  if (locale === "fr") return e.ref;
  const r = I18N[locale]?.[id]?.ref;
  if (!r) throw new Error(`échéance : référence ${id} non traduite en ${locale}`);
  return r;
}
