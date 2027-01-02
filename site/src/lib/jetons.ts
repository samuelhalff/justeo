/* Jetons du contenu Markdown, résolus au build dans la langue de la page :
   - {{fact:<id>}}         → affichage du fait (src/data/facts.json, FR) ou sa version localisée
                              (src/data/facts-i18n/<langue>.json : { "<id>": { "display", "ref" } }) ;
   - {{fact:<id>|ref}}     → référence légale (law_ref), localisée de même ;
   - {{fact:<id>|source}}  → URL de la source officielle (identique dans toutes les langues) ;
   - {{page:date_modified}} → date de modification finale de la page (dateModified, dates d'effet des faits comprises) ;
   - {{tableau:<id>}}      → tableau de données citable (src/lib/tableaux.ts), seul sur sa ligne : remplacé par du Markdown
                              dans la langue de la page avant la résolution des faits ;
   - {{fact:<id>@AAAA}}    → valeur de l'année AAAA, pour un texte qui traite de cette année précise (modes |ref, |source admis) ;
   Fait daté : le build affiche le fait en vigueur à la date de référence (src/lib/periodes.ts : date du build à Zurich ou
   JUSTEO_BUILD_DATE), en suivant ses successeurs « suivant » ; un fait expiré sans successeur fait échouer le build.
   - {{tarif:<id>.<champ>}} → src/data/tarifs.json (textes delai/depassement hors français : src/data/tarifs-i18n) ; « affichage » et « affichage_ttc » sont recomposés dans la langue de la
                              page à partir du type, du montant et de l'unité (jamais de fragment français hors /fr/).
   Liens Markdown vers une page d'une autre langue (/fr/…) : réécrits vers la version de la langue courante si elle
   existe, sinon vers la version anglaise avec la mention « (en inglés) », etc.
   Règle : hors français, un fait sans version localisée fait échouer le build (aucune phrase mêlée de français).
   Seuls les faits VERIFIED, DISCREPANCY, META et DECISION_INTERNE sont publiables. */
import factsData from "../data/facts.json" with { type: "json" };
import tarifsData from "../data/tarifs.json" with { type: "json" };
import en from "../data/facts-i18n/en.json" with { type: "json" };
import de from "../data/facts-i18n/de.json" with { type: "json" };
import es from "../data/facts-i18n/es.json" with { type: "json" };
import pt from "../data/facts-i18n/pt.json" with { type: "json" };
import tarifsEn from "../data/tarifs-i18n/en.json" with { type: "json" };
import tarifsDe from "../data/tarifs-i18n/de.json" with { type: "json" };
import tarifsEs from "../data/tarifs-i18n/es.json" with { type: "json" };
import tarifsPt from "../data/tarifs-i18n/pt.json" with { type: "json" };
import type { Locale } from "./site.ts";
import { ROUTES, slugFor, type RouteId } from "./routes.ts";
import { pathFor } from "./paths.ts";
import { A_CONFIRMER, dateDeReference, dateEpinglee, enVigueur } from "./periodes.ts";
import { lienSources, tableauMarkdown } from "./tableaux.ts";

type Fait = { id: string; date_checked?: string; value?: unknown; unit?: string; display?: string; law_ref?: string; source_url?: string; status?: string; valid_from?: string; valid_until?: string; suivant?: string };
type Loc = Record<string, { display?: string; ref?: string }>;
const FAITS = new Map((factsData as { faits: Fait[] }).faits.map((f) => [f.id, f]));
const LOCALISES: Record<Exclude<Locale, "fr">, Loc> = { en, de, es, pt };
/* A_CONFIRMER : période dont la valeur officielle n'est pas publiée ; seul son affichage neutre (sans chiffre) est rendu. */
const PREDECESSEUR = new Map([...FAITS.values()].filter((f) => f.suivant).map((f) => [f.suivant!, f]));
const PUBLIABLES = new Set(["VERIFIED", "DISCREPANCY", "META", "DECISION_INTERNE", A_CONFIRMER]);
/* Date de référence du build (une seule pour tout le build). */
export const DATE_REFERENCE = dateDeReference();

/* Fait en vigueur à la date de référence (ou à la date donnée) et sa traduction. */
export const faitFr = (id: string, date = DATE_REFERENCE) => enVigueur(FAITS, id, date).fait;
export function faitLocalise(id: string, locale: Locale, date = DATE_REFERENCE) {
  if (locale === "fr") return undefined;
  const f = enVigueur(FAITS, id, date).fait;
  if (!f) return undefined;
  const propre = LOCALISES[locale][f.id];
  /* Successeur à même base légale : la référence traduite d'un prédécesseur reste exacte. */
  let ref = propre?.ref;
  for (let p = PREDECESSEUR.get(f.id); !ref && p; p = PREDECESSEUR.get(p.id)) if (p.law_ref === f.law_ref) ref = LOCALISES[locale][p.id]?.ref;
  return propre || ref ? { ...propre, ref } : undefined;
}

/* Effets des faits qui ont changé de période (successeur en vigueur) sur une page : dates d'effet (la page a changé ce
   jour-là, sa dateModified en tient compte) et sources remplacées (source du fait d'origine → source du successeur). */
export type Effets = { dates: Set<string>; sources: Map<string, { url: string; verifieLe?: string }> };
export const nouveauxEffets = (): Effets => ({ dates: new Set(), sources: new Map() });

function fait(id: string, mode: string, locale: Locale, errors: string[], dateVerification?: string, annee?: string, effets?: Effets): string | undefined {
  if (id === "page.date_verification" && mode === "display" && dateVerification) return dateLongue(dateVerification, locale);
  const r = enVigueur(FAITS, id, annee ? dateEpinglee(annee) : DATE_REFERENCE, Boolean(annee));
  if (r.erreur || !r.fait) { errors.push(r.erreur ?? `fait inconnu : ${id}`); return; }
  const f = r.fait;
  if (!PUBLIABLES.has(f.status ?? "")) { errors.push(`fait ${f.id} non publiable (statut ${f.status})`); return; }
  if (!annee && r.chaine.length > 1 && f.valid_from && f.valid_from <= DATE_REFERENCE && effets) {
    effets.dates.add(f.valid_from);
    for (const p of r.chaine.slice(0, -1)) {
      const src = FAITS.get(p)?.source_url;
      if (src && f.source_url && src !== f.source_url) effets.sources.set(src, { url: f.source_url, verifieLe: f.date_checked });
    }
  }
  if (mode === "source") {
    if (!f.source_url || !/^https:\/\//.test(f.source_url)) { errors.push(`fait ${id} sans source_url https`); return; }
    return f.source_url;
  }
  if (mode !== "display" && mode !== "ref") { errors.push(`fait ${id} : mode « ${mode} » inconnu`); return; }
  if (f.status === A_CONFIRMER && mode === "display") {
    const neutre = locale === "fr" ? f.display : LOCALISES[locale][f.id]?.display;
    if (!neutre?.trim() || /\d/.test(neutre)) { errors.push(`fait ${f.id} à confirmer : affichage neutre sans chiffre absent (${locale})`); return; }
    return neutre.trim();
  }
  if (locale !== "fr") {
    const v = faitLocalise(id, locale, annee ? dateEpinglee(annee) : DATE_REFERENCE)?.[mode];
    if (v?.trim()) return v.trim();
    errors.push(`fait ${f.id}|${mode} sans version ${locale} (src/data/facts-i18n/${locale}.json)`);
    return;
  }
  const v = mode === "ref" ? f.law_ref : (f.display || [f.value, f.unit === "texte" ? "" : f.unit].filter(Boolean).join(" "));
  if (!v || !String(v).trim()) { errors.push(`fait ${id} : ${mode} vide`); return; }
  return String(v).trim();
}

const MOIS: Record<Locale, string[]> = {
  fr: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  de: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
  es: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
  pt: ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"],
};
export function dateLongue(iso: string, locale: Locale): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const mo = MOIS[locale][m - 1];
  if (locale === "de") return `${d}. ${mo} ${y}`;
  if (locale === "en") return `${d} ${mo} ${y}`;
  if (locale === "es" || locale === "pt") return `${d} de ${mo} de ${y}`;
  return `${d === 1 ? "1er" : d} ${mo} ${y}`;
}

/* ---------- Tarifs ---------- */
type T = { id: string; type: string; montant?: number; montant_min?: number; montant_max?: number; unite: string; affichage?: string; affichage_ttc?: string; montant_ttc?: number };
const TARIFS = (tarifsData as { tarifs: T[] }).tarifs;
type TexteTraduit = { fr: string; texte: string };
const TARIFS_I18N: Partial<Record<Locale, Record<string, Record<string, TexteTraduit>>>> = { en: tarifsEn, de: tarifsDe, es: tarifsEs, pt: tarifsPt };
const n = (x: number) => (Number.isInteger(x) ? String(x).replace(/\B(?=(\d{3})+(?!\d))/g, "’") : x.toFixed(2));
const MOTS: Record<Exclude<Locale, "fr">, { des: string; ht: string; ttc: string; unites: Record<string, string> }> = {
  en: { des: "from ", ht: "excl. VAT", ttc: "incl. VAT", unites: { mois: "per month", an: "per year", "collaborateur et mois": "per employee per month", collaborateur: "per employee", "société": "per company", heure: "per hour" } },
  de: { des: "ab ", ht: "exkl. MWST", ttc: "inkl. MWST", unites: { mois: "pro Monat", an: "pro Jahr", "collaborateur et mois": "pro Mitarbeitenden und Monat", collaborateur: "pro Mitarbeitenden", "société": "pro Gesellschaft", heure: "pro Stunde" } },
  es: { des: "desde ", ht: "IVA no incluido", ttc: "IVA incluido", unites: { mois: "al mes", an: "al año", "collaborateur et mois": "por empleado y mes", collaborateur: "por empleado", "société": "por sociedad", heure: "por hora" } },
  pt: { des: "a partir de ", ht: "sem IVA", ttc: "com IVA", unites: { mois: "por mês", an: "por ano", "collaborateur et mois": "por colaborador e por mês", collaborateur: "por colaborador", "société": "por sociedade", heure: "por hora" } },
};
function tarif(id: string, champ: string, locale: Locale, errors: string[]): string | undefined {
  const t = TARIFS.find((x) => x.id === id);
  if (!t) { errors.push(`tarif inconnu : ${id}`); return; }
  /* « prix » : l'affichage sans la mention HT ni le TTC, pour une liste dont le bloc porte déjà « Prix HT ». */
  if (champ === "prix") {
    if (locale === "fr") return String(t.affichage).replace(/ HT\b/, "").replace(/ \(CHF [^)]*TTC\)/, "");
    const m = MOTS[locale], u = m.unites[t.unite];
    if (!u) { errors.push(`tarif ${id} : unité « ${t.unite} » sans traduction ${locale}`); return; }
    const p = t.type === "fourchette_indicative" ? `CHF ${n(t.montant_min!)}–${n(t.montant_max!)}` : `${t.type === "prix_plancher" ? m.des : ""}CHF ${n(t.montant!)}`;
    return `${p} ${u}`;
  }
  if (locale === "fr" || (champ !== "affichage" && champ !== "affichage_ttc")) {
    const v = (t as Record<string, unknown>)[champ];
    if (typeof v === "number") return String(v);
    if (typeof v !== "string") { errors.push(`tarif ${id} : champ ${champ} absent`); return; }
    if (locale === "fr") return v;
    /* Texte hors français : traduction de src/data/tarifs-i18n/<langue>.json, valable seulement si sa source
       française est identique au texte actuel de tarifs.json (sinon traduction périmée → erreur de build). */
    const tr = TARIFS_I18N[locale]?.[id]?.[champ];
    if (!tr) { errors.push(`tarif ${id} : champ texte ${champ} sans traduction ${locale} (src/data/tarifs-i18n/${locale}.json)`); return; }
    if (tr.fr !== v) { errors.push(`tarif ${id} : traduction ${locale} de ${champ} périmée (texte français modifié)`); return; }
    if (!tr.texte.trim() || tr.texte.trim() === v.trim()) { errors.push(`tarif ${id} : traduction ${locale} de ${champ} vide ou identique au français`); return; }
    return tr.texte;
  }
  const m = MOTS[locale], u = m.unites[t.unite];
  if (!u) { errors.push(`tarif ${id} : unité « ${t.unite} » sans traduction ${locale}`); return; }
  if (champ === "affichage_ttc") {
    if (typeof t.montant_ttc !== "number") { errors.push(`tarif ${id} : pas de montant TTC`); return; }
    return `CHF\u00a0${n(t.montant_ttc)} ${u} (${m.ttc})`;
  }
  const prix = t.type === "fourchette_indicative" ? `CHF\u00a0${n(t.montant_min!)}–${n(t.montant_max!)}` : `${t.type === "prix_plancher" ? m.des : ""}CHF\u00a0${n(t.montant!)}`;
  return `${prix} ${u}, ${m.ht}` + (typeof t.montant_ttc === "number" ? ` (CHF\u00a0${n(t.montant_ttc)} ${m.ttc})` : "");
}

/* ---------- Liens vers une autre langue ---------- */
const SUFFIXE: Partial<Record<Locale, string>> = { es: " (en inglés)", pt: " (em inglês)", de: " (auf Englisch)", fr: " (en anglais)" };
const PAR_CHEMIN = new Map<string, RouteId>();
for (const id of Object.keys(ROUTES) as RouteId[])
  for (const [l, s] of Object.entries(ROUTES[id].slugs as Record<string, string>)) PAR_CHEMIN.set(pathFor(l as Locale, s), id);

function lien(texte: string, href: string, locale: Locale, errors: string[]): string {
  const [chemin, hash = ""] = href.split("#") as [string, string?];
  const id = PAR_CHEMIN.get(chemin);
  if (!id || chemin.startsWith(`/${locale}/`)) return `[${texte}](${href})`;
  const h = hash ? `#${hash}` : "";
  const ici = slugFor(id, locale);
  if (ici !== undefined) return `[${texte}](${pathFor(locale, ici)}${h})`;
  const enSlug = slugFor(id, "en");
  if (locale !== "en" && enSlug !== undefined) return `[${texte}](${pathFor("en", enSlug)}${h})${SUFFIXE[locale] ?? ""}`;
  const frSlug = slugFor(id, "fr");
  if (frSlug !== undefined) return `[${texte}](${pathFor("fr", frSlug)}${h})`;
  errors.push(`lien ${href} sans version publiée`);
  return `[${texte}](${href})`;
}

/* Résout tous les jetons d'un texte Markdown ; tout jeton {{…}} restant est une erreur. */
export const MARQUE_DATE_MODIFIEE = "JUSTEO7DATE7MODIFIEE7";
export const MARQUE_BLOC = "JUSTEO7BLOC7";
export function resoudre(md: string, locale: Locale, errors: string[], dateVerification?: string, effets?: Effets): string {
  /* Une « dernière mise à jour » doit suivre la date de modification de la page, jamais la date de vérification des
     sources (revue Codex n° 23) : {{page:date_modified}}, remplacé par content.ts une fois la date finale connue. */
  if (/(mise à jour|last updated|letzte aktualisierung|última actualización|última atualização)\s*:?\s*\{\{fact:page\.date_verification/i.test(md))
    errors.push("« dernière mise à jour » avec {{fact:page.date_verification}} : utiliser {{page:date_modified}}");
  md = md.replace(/\{\{page:date_modified\}\}/g, MARQUE_DATE_MODIFIEE);
  /* Tableaux de données : Markdown produit depuis le jeu de données, avec ses propres jetons {{fact:…}}. */
  md = md.replace(/^\{\{tableau:([a-z0-9-]+)\}\}[ \t]*$/gm, (m, id: string) => tableauMarkdown(id, locale, errors) ?? m);
  let out = md.replace(/\{\{fact:([a-z0-9_.-]+)(?:@(\d{4}))?(?:\|([a-z]+))?\}\}/gi, (m, id: string, annee?: string, mode?: string) => fait(id, mode ?? "display", locale, errors, dateVerification, annee, effets) ?? m);
  out = lienSources(out);
  out = out.replace(/\{\{tarif:([a-z0-9_-]+\.[a-z0-9_-]+)\.([a-z0-9_]+)\}\}/gi, (m, id: string, champ: string) => tarif(id, champ, locale, errors) ?? m);
  out = out.replace(/\[([^\]\n]+)\]\((\/[a-z]{2}\/[^)\s]*)\)/g, (_m, t: string, h: string) => lien(t, h, locale, errors));
  /* Emplacements de graphiques, d'encadrés et d'offres ({{graphique:<id>}}, {{encadre:debut|fin}}, {{offre:<id>}}) :
     marqueurs remplacés au rendu (src/components/site/etude/graphiques.tsx) ; un identifiant inconnu y fait échouer le build. */
  out = out.replace(/\{\{(graphique|encadre|offre):([a-z0-9-]+)\}\}/g, (_m, k: string, id: string) => `${MARQUE_BLOC}${k.toUpperCase()}7${id}7`);
  for (const m of out.matchAll(/\{\{[^}]*\}\}/g)) errors.push(`jeton non résolu ${m[0]}`);
  return out;
}
