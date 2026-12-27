import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";
import yaml from "js-yaml";
import { Marked, type Tokens } from "marked";
import { DEFAULT_LOCALE, INDEXABLE, LOCALES, type Locale } from "./site.ts";
import { isValidSlug, isValidSlugPath } from "./slug.ts";
import { pathFor } from "./paths.ts";
import { dateLongue, MARQUE_DATE_MODIFIEE, nouveauxEffets, resoudre } from "./jetons.ts";
import TITRES_SOURCES from "../data/facts/sources-titres.json" with { type: "json" };

/* Modèle de contenu : UN FICHIER PAR CONTENU ET PAR LANGUE, content/<langue>/<id>.md (Markdown + en-tête YAML).
   - id : nom du fichier, identique dans toutes les langues (relie les traductions), ASCII minuscule ;
   - slug : segment(s) d'URL propre(s) à la langue, ASCII minuscule, « / » entre segments (ex. outils/charges-sociales ;
     "" réservé à l'accueil) ;
   - title (≤ 60), description (130–155), h1, datePublished, dateModified (AAAA-MM-JJ) ;
   - indexable (facultatif, vrai par défaut) : faux → noindex, hors plan du site et hors hreflang.
   La version française est la référence : tout contenu doit exister en français.
   Toute anomalie lève une erreur : le build échoue plutôt que de publier une page douteuse. */

export const CONTENT_DIR = join(process.cwd(), "content");
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export type ContentItem = {
  id: string;
  locale: Locale;
  slug: string;
  path: string;
  title: string;
  description: string;
  h1: string;
  datePublished: string;
  dateModified: string;
  indexable: boolean;
  html: string;
  /* Partie du corps placée après le marqueur « <!-- formulaire --> » (page contact), "" sinon. */
  htmlAfter: string;
  /* Questions fréquentes de l'en-tête (faq: [{ q, a }]) : rendues visibles par le gabarit, JSON-LD FAQPage seulement alors. */
  faq: { q: string; a: string }[];
  /* Sources officielles de l'en-tête (sources: [{ titre, url, consulte_le }]). */
  sources: { titre: string; url: string; consulteLe?: string }[];
  dateVerification?: string;
  file: string;
};

/* Jetons {{fact:…}}, {{tarif:…}} et liens vers une autre langue : src/lib/jetons.ts (résolus dans la langue de la page). */
const FORM_MARK = /^<!--\s*formulaire\s*-->\s*$/m;

/* Date calendaire stricte (2026-02-31 refusé) : la date relue doit être identique. */
const asDate = (v: unknown): string | undefined => {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString().slice(0, 10);
  if (typeof v !== "string" || !DATE_RE.test(v)) return undefined;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v ? v : undefined;
};

/* En-tête YAML seulement : gray-matter sait évaluer un en-tête « ---js » (eval) ; ces moteurs sont neutralisés et
   tout autre format est refusé. */
const refuse = (lang: string) => () => { throw new Error(`en-tête ${lang} refusé (YAML seulement)`); };
/* Schéma YAML « core » : aucune conversion de date (2027-02-31 resterait sinon le 3 mars) ; la date reste le texte
   écrit, validé ensuite strictement par asDate, quelle que soit la syntaxe (bloc, { … }, ancre, clé explicite).
   Une étiquette !!timestamp est refusée (contre-revues Codex n° 22). */
/* Clé de fusion « << » : non interprétée par le schéma core (elle deviendrait une clé ordinaire et ferait perdre, par
   exemple, indexable: false) ; refusée partout (contre-revue Codex n° 7). */
function sansFusion(v: unknown): unknown {
  if (Array.isArray(v)) v.forEach(sansFusion);
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { if (k === "<<") throw new Error("clé de fusion YAML « << » refusée"); sansFusion(x); }
  return v;
}
const MATTER_OPTIONS = { engines: { yaml: (s: string) => (sansFusion(yaml.load(s, { schema: yaml.CORE_SCHEMA })) ?? {}) as Record<string, unknown>, js: refuse("js"), javascript: refuse("javascript"), coffee: refuse("coffee"), coffeescript: refuse("coffeescript"), toml: refuse("toml") } };

/* Markdown → HTML sans HTML brut ni lien à protocole douteux : le HTML produit est injecté tel quel dans la page,
   donc tout ce qui pourrait y glisser du script est refusé au chargement (le build échoue). */
const LIEN_OK = /^(?:https:\/\/|\/(?!\/)|#|mailto:|tel:)/i;
/* Tableaux du Markdown : enveloppe défilante (mobile, première colonne fixe), région nommée par l'en-tête de la 1re colonne, atteignable au
   clavier ; aucun débordement horizontal de la page quelle que soit la largeur des cellules. */
function tableaux(html: string): string {
  return html.replace(/<table>([\s\S]*?)<\/table>/g, (m, corps: string, pos: number) => {
    const nom = (/<th[^>]*>([\s\S]*?)<\/th>/.exec(corps)?.[1] ?? "").replace(/<[^>]+>/g, "").replace(/"/g, "&quot;").trim();
    /* Deux colonnes (libellé / valeur) : classe kv, empilées sous 640 px (audit mobile 22.12 n° 7). */
    const cols = (/<tr>([\s\S]*?)<\/tr>/.exec(corps)?.[1]?.match(/<t[hd][\s>]/g) ?? []).length;
    /* Trois colonnes et plus : chaque cellule porte le libellé de sa colonne (data-label) ; sous 768 px, chaque ligne
       devient une fiche empilée (1re cellule en titre, puis « libellé : valeur ») — aucune colonne coupée (revues du 22.12). */
    const heads = [...(/<thead>([\s\S]*?)<\/thead>/.exec(corps)?.[1] ?? "").matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((x) => x[1]!.replace(/<[^>]+>/g, "").replace(/&#39;|'/g, "’").replace(/"/g, "&quot;").trim());
    const etiq = (h: string) => h.replace(/<tr>([\s\S]*?)<\/tr>/g, (_r, cells: string) => {
      let i = 0;
      return `<tr>${cells.replace(/<td([^>]*)>/g, (_c, a: string) => { const l = heads[i++] ?? ""; return l ? `<td${a} data-label="${l}">` : `<td${a}>`; })}</tr>`;
    });
    // Comparaisons courtes : garder les colonnes de nombres côte à côte.
    const rows = [...corps.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].slice(1);
    const numeric = (cols === 2 || cols === 3) && rows.length > 0 && heads.every((h) => h.length <= 52) &&
      rows.every((row) => {
        const cells = [...row[1]!.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)];
        return cells.length === cols && cells.slice(1).every((cell) =>
          /^(?:CHF\s*)?[\d.,’'\s]+%?$/.test(cell[1]!.replace(/<[^>]+>/g, "").trim()) && cell[1]!.length <= 20);
      });
    const t = numeric ? m.replace("<table>", '<table class="numeric">')
      : cols === 2 ? m.replace("<table>", '<table class="kv">')
      : heads.length >= 3 ? m.replace("<table>", '<table class="stk">').replace(/<tbody>([\s\S]*?)<\/tbody>/, (_b, tb: string) => `<tbody>${etiq(tb)}</tbody>`) : m;
    /* Première cellule de chaque ligne du corps : en-tête de ligne (revue du 23.12, accessibilité des comparaisons). */
    const t2 = t.replace(/<tbody>([\s\S]*?)<\/tbody>/, (_b, tb: string) => `<tbody>${tb.replace(/<tr>(\s*)<td([^>]*)>([\s\S]*?)<\/td>/g, '<tr>$1<th scope="row"$2>$3</th>')}</tbody>`);
    /* Région nommée par le titre qui précède le tableau, à défaut par l'en-tête de sa 1re colonne (revue du 23.12 :
       région sans nom quand cette cellule est vide). */
    const titre = ([...html.slice(0, pos).matchAll(/<h[2-4][^>]*>([\s\S]*?)<\/h[2-4]>/g)].at(-1)?.[1] ?? "").replace(/<[^>]+>/g, "").replace(/"/g, "&quot;").trim();
    /* Sans intertitre avant le tableau (passe 10, défaut J) : la phrase courte qui l'annonce, sinon la 1re colonne. */
    const annonce = titre ? "" : (html.slice(0, pos).match(/<p>((?:(?!<\/?p>)[\s\S]){1,90})<\/p>\s*$/)?.[1] ?? "").replace(/<[^>]+>/g, "").replace(/[.:\s]+$/, "").replace(/"/g, "&quot;").trim();
    const region = titre || annonce || nom;
    /* Le tableau porte aussi ce nom (revue Codex de la passe 10 : seule la région était nommée). */
    const t3 = region ? t2.replace(/^<table/, `<table aria-label="${region}"`) : t2;
    return `<div class="table-scroll" role="region" tabindex="0"${region ? ` aria-label="${region}"` : ""}>${t3}</div>`;
  });
}
const md = new Marked({
  async: false,
  walkTokens(token) {
    if (token.type === "html") throw new Error(`HTML brut interdit dans le Markdown : ${(token as Tokens.HTML).raw.trim().slice(0, 60)}`);
    if ((token.type === "link" || token.type === "image") && !LIEN_OK.test((token as Tokens.Link).href))
      throw new Error(`lien refusé (https, chemin absolu, #, mailto: ou tel: seulement) : ${(token as Tokens.Link).href}`);
  },
  /* Ancre explicite d'un titre : « ## Titre {#ancre} » → <h2 id="ancre">Titre</h2> (ancre ASCII minuscule). */
  renderer: {
    heading({ tokens, depth }) {
      const last = tokens.at(-1);
      const m = last?.type === "text" ? /\s*\{#([a-z0-9-]+)\}\s*$/.exec(last.raw) : null;
      if (!m || !last) return false;
      const rest = [...tokens.slice(0, -1), { ...last, raw: last.raw.slice(0, m.index), text: (last as Tokens.Text).text.replace(/\s*\{#[a-z0-9-]+\}\s*$/, "") }];
      return `<h${depth} id="${m[1]}">${this.parser.parseInline(rest)}</h${depth}>\n`;
    },
  },
});

export function parseItem(file: string, locale: Locale, source: string): ContentItem {
  if (!/^---\r?\n/.test(source)) throw new Error(`contenu ${file} : en-tête YAML « --- » attendu en première ligne`);
  const errors: string[] = [];
  let data: Record<string, unknown> = {}, content = "", html = "";
  try { ({ data, content } = matter(source, MATTER_OPTIONS)); } catch (e) { throw new Error(`contenu ${file} : ${(e as Error).message}`); }
  let htmlAfter = "";
  /* Alias snake_case (date_published, date_modified, date_verification) acceptés, comme dans content-staging/. */
  data.datePublished ??= data.date_published;
  data.dateModified ??= data.date_modified;
  data.dateVerification ??= data.date_verification;
  const dv = asDate(data.dateVerification);
  /* Dates d'effet des faits passés à leur période suivante (src/lib/periodes.ts) : la page a changé ce jour-là. */
  const effets = nouveauxEffets();
  const remplacerJetons = (texte: string, errs: string[]) => resoudre(texte, locale, errs, dv, effets);
  const [avant, apres] = content.split(FORM_MARK);
  try {
    html = tableaux(md.parse(remplacerJetons(avant ?? "", errors)) as string);
    if (apres !== undefined) htmlAfter = tableaux(md.parse(remplacerJetons(apres, errors)) as string);
  } catch (e) { errors.push((e as Error).message); }
  const faq: { q: string; a: string }[] = [];
  if (data.faq !== undefined) {
    if (!Array.isArray(data.faq)) errors.push("faq doit être une liste de { q, a }");
    else for (const f of data.faq as Record<string, unknown>[]) {
      if (typeof f?.q !== "string" || typeof f?.a !== "string" || !f.q.trim() || !f.a.trim()) errors.push("faq : chaque entrée a un q et un a textuels");
      else faq.push({ q: remplacerJetons(f.q.trim(), errors), a: remplacerJetons(f.a.trim(), errors) });
    }
  }
  const sources: { titre: string; url: string; consulteLe?: string }[] = [];
  if (data.sources !== undefined) {
    if (!Array.isArray(data.sources)) errors.push("sources doit être une liste de { titre, url }");
    else for (const x of data.sources as Record<string, unknown>[]) {
      if (typeof x?.titre !== "string" || typeof x?.url !== "string" || !/^https:\/\//.test(x.url)) errors.push("sources : titre et url https attendus");
      else sources.push({ titre: x.titre, url: x.url, consulteLe: asDate(x.consulte_le) });
    }
  }
  /* Source d'un fait passé à sa période suivante : la source du successeur suit celle de la page (titre traduit dans
     src/data/facts/sources-titres.json, absence = build bloqué). L'ancienne reste listée (jetons épinglés). */
  const cle = (u: string) => u.replace(/#.*$/, "").replace(/\/(fr|de|en|it)$/, "").replace(/\.(f|d|e|i)$/, "");
  for (const [ancienne, nouvelle] of effets.sources) {
    const i = sources.findIndex((x) => cle(x.url) === cle(ancienne));
    if (i < 0 || sources.some((x) => x.url === nouvelle.url)) continue;
    const titre = (TITRES_SOURCES as Record<string, Record<string, string>>)[nouvelle.url]?.[locale];
    if (!titre) { errors.push(`source ${nouvelle.url} : titre ${locale} absent de src/data/facts/sources-titres.json`); continue; }
    sources.splice(i + 1, 0, { titre, url: nouvelle.url, consulteLe: nouvelle.verifieLe });
  }
  const id = file.replace(/^.*[\\/]/, "").replace(/\.md$/, "");
  if (!isValidSlug(id)) errors.push(`id (nom de fichier) « ${id} » non ASCII minuscule`);
  const slug = data.slug;
  if (typeof slug !== "string") errors.push("slug absent (\"\" pour l'accueil)");
  else if (slug !== "" && !isValidSlugPath(slug)) errors.push(`slug « ${slug} » non ASCII minuscule (a-z, 0-9, tirets ; segments séparés par /)`);
  for (const k of ["title", "description", "h1"] as const)
    if (typeof data[k] !== "string" || !(data[k] as string).trim()) errors.push(`${k} absent`);
  const datePublished = asDate(data.datePublished);
  const dm = asDate(data.dateModified);
  const dateModified = dm && [...effets.dates].reduce((a, d) => (d > a ? d : a), dm);
  if (!datePublished) errors.push("datePublished absente ou invalide (AAAA-MM-JJ)");
  if (!dateModified) errors.push("dateModified absente ou invalide (AAAA-MM-JJ)");
  if (datePublished && dateModified && dateModified < datePublished) errors.push("dateModified antérieure à datePublished");
  if (data.indexable !== undefined && typeof data.indexable !== "boolean") errors.push("indexable doit être true ou false");
  /* {{page:date_modified}} (revue Codex n° 23) : remplacé ici, une fois la date de modification finale connue (dates
     d'effet des faits comprises). */
  if (dateModified) {
    const d = dateLongue(dateModified, locale);
    html = html.replaceAll(MARQUE_DATE_MODIFIEE, d);
    htmlAfter = htmlAfter.replaceAll(MARQUE_DATE_MODIFIEE, d);
  } else if (html.includes(MARQUE_DATE_MODIFIEE) || htmlAfter.includes(MARQUE_DATE_MODIFIEE)) errors.push("{{page:date_modified}} sans dateModified valide");
  const description = typeof data.description === "string" ? texteSeul(remplacerJetons(data.description.trim(), errors)) : "";
  if (errors.length) throw new Error(`contenu ${file} :\n  - ${errors.join("\n  - ")}`);
  return {
    id, locale, slug: slug as string, path: pathFor(locale, slug as string),
    title: (data.title as string).trim(), description, h1: (data.h1 as string).trim(),
    datePublished: datePublished!, dateModified: dateModified!,
    indexable: INDEXABLE && data.indexable !== false,
    html,
    htmlAfter,
    faq,
    sources,
    dateVerification: asDate(data.dateVerification),
    file,
  };
}

const cache = new Map<string, ContentItem[]>();

export function loadAll(dir = CONTENT_DIR): ContentItem[] {
  const hit = cache.get(dir);
  if (hit) return hit;
  const items: ContentItem[] = [];
  const errors: string[] = [];
  for (const locale of LOCALES) {
    const d = join(dir, locale);
    if (!existsSync(d)) continue;
    const seen = new Map<string, string>();
    for (const f of readdirSync(d).filter((x) => x.endsWith(".md")).sort()) {
      const file = join(d, f);
      try {
        const item = parseItem(file, locale, readFileSync(file, "utf8"));
        const other = seen.get(item.slug);
        if (other !== undefined) errors.push(`${locale} : slug « ${item.slug} » utilisé par ${other} et ${item.id}`);
        seen.set(item.slug, item.id);
        items.push(item);
      } catch (e) { errors.push((e as Error).message); }
    }
  }
  const frIds = new Set(items.filter((i) => i.locale === DEFAULT_LOCALE).map((i) => i.id));
  for (const i of items) if (!frIds.has(i.id)) errors.push(`${i.file} : pas de version ${DEFAULT_LOCALE} (content/${DEFAULT_LOCALE}/${i.id}.md)`);
  if (errors.length) throw new Error(`Contenus invalides :\n${errors.join("\n")}`);
  cache.set(dir, items);
  return items;
}

export const getItem = (locale: Locale, id: string, dir = CONTENT_DIR) => {
  const item = loadAll(dir).find((i) => i.locale === locale && i.id === id);
  if (!item) throw new Error(`contenu absent : content/${locale}/${id}.md`);
  return item;
};

/* Versions indexables d'un contenu (langue → chemin) : base du hreflang. */
export function indexableVersions(id: string, dir = CONTENT_DIR): Partial<Record<Locale, string>> {
  const out: Partial<Record<Locale, string>> = {};
  for (const i of loadAll(dir)) if (i.id === id && i.indexable) out[i.locale] = i.path;
  return out;
}

/* Description (meta, liste des guides) : jetons {{fact}}/{{tarif}} résolus comme dans le corps, puis texte seul
   (aucune balise ni entité HTML ; revue Codex du 22.12 : chiffres de description hors registre). */
function texteSeul(s: string): string {
  return s.replace(/<[^>]+>/g, "").replace(/&nbsp;|&#160;/g, "\u00a0").replace(/&amp;/g, "&").replace(/&#39;/g, "’").replace(/&quot;/g, "\"").replace(/\s+/g, " ").trim();
}
