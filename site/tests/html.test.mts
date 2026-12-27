// node tests/html.test.mts : contrôles SEO bloquants sur le HTML généré (site/out), à lancer après `npm run build`.
// Repris de guide-assurance.ch (site/tests/html.test.mts), adapté aux 5 langues préfixées de Justeo.
// Aucune dépendance : expressions régulières bornées au <head> ou au <body> du HTML de Next.
//  1. canonical : un seul, dans <head>, absolu https://justeo.ch, auto-référent (forme avec barre finale).
//     Une page indexable en a un ; une page noindex peut ne pas en avoir, mais si elle en a un, il est auto-référent.
//     Exception : / est une redirection (meta refresh vers /fr/, canonical /fr/), hors plan du site.
//  2. hreflang : dans <head>, chaque valeur une fois, codes connus, x-default présent et = URL FR, la page figure
//     dans son propre jeu sous le code de sa langue, chaque cible existe, est indexable et renvoie le même jeu
//     (réciprocité). Une page noindex n'en émet pas.
//  3. JSON-LD : parsable ; un même @id défini une fois par page (ou à l'identique), références résolues, même @type
//     partout ; chaque page indexable déclare l'Organization « Justeo », seule Organization de tout le site, sans
//     raison sociale, société liée ni adresse postale (docs/DECISIONS.md, identité révisée du 22.12.2026).
//  4. FAQPage : chaque question/réponse est le texte exact d'un titre visible (h2/h3) et des paragraphes qui suivent.
//  5. sitemap.xml sans <priority> ni <changefreq>, <lastmod> AAAA-MM-JJ, chaque <loc> existe, est indexable et
//     auto-canonique, sans doublon ; il correspond exactement aux contenus indexables de content/ (lastmod =
//     dateModified, hreflang = traductions indexables) ; chaque page indexable y figure ; robots.txt pointe le plan ;
//     llms.txt n'a que des liens absolus et aucun gabarit non interpolé.
//  6. pages : un seul <h1>, un seul <title> non vide de 60 caractères au plus, meta description de 130 à 155
//     caractères (obligatoire si indexable), <html lang> = langue de l'URL, lien vers les mentions légales dans le pied de page ;
//     noindex = meta robots/googlebot/bingbot « noindex » ou « none » ; chaque contenu indexable (content/) est publié
//     sans noindex, chaque contenu non indexable porte noindex ; 404.html existe et porte noindex.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { chf, chfExact, exempleAccueil } from "../src/lib/prix.ts";
import { TARIFS, montant, ECRITURES_REFERENCE_AN, ENVOIS_MOIS, FONDATEURS_MAX, TVA } from "../src/lib/tarifs.ts";
import { resoudre } from '../src/lib/jetons.ts';
import { getT, loadNamespace } from '../src/lib/i18n.ts';
import { typo } from '../src/lib/typo.ts';
import { loadAll } from '../src/lib/content.ts';
import { DEFAULT_LOCALE, HREFLANG, isLocale, LOCALES, OG_LOCALE, SITE_NAME, type Locale } from '../src/lib/site.ts';
import { GUIDE_IDS, hasLocale, hrefFor, MODELE_IDS, SERVICE_IDS } from '../src/lib/routes.ts';
import { restrictionsTarif, TARIF_RESTREINT } from '../src/lib/jsonld-pages.ts';

const t0 = performance.now();
const SITE = 'https://justeo.ch';
const OUT = process.env.HTML_OUT ?? join(import.meta.dirname, '..', 'out');
if (!existsSync(join(OUT, 'index.html'))) { console.log(`ÉCHEC : ${OUT}/index.html absent, lancer npm run build d'abord`); process.exit(1); }

const echecs = new Map<string, string[]>();
const ko = (regle: string, page: string, msg: string) => { if (!echecs.has(regle)) echecs.set(regle, []); echecs.get(regle)!.push(`${page} : ${msg}`); };
const R7 = '7. fil d’Ariane, JSON-LD par type, navigation, mentions interdites';
const R1 = '1. canonical', R2 = '2. hreflang', R3 = '3. JSON-LD', R4 = '4. FAQPage visible', R5 = '5. sitemap / robots / llms.txt', R6 = '6. pages (h1, title, description, lang, noindex)';
const REDIRECT = '/', CIBLE = `/${DEFAULT_LOCALE}/`;

/* ---------- Lecture des pages ---------- */
function* fichiers(dir: string): Generator<string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== '_next') yield* fichiers(p); }
    else if (e.name.endsWith('.html')) yield p;
  }
}
// out/index.html → /, out/foo/index.html → /foo/, out/404.html → /404.html
const urlDe = (f: string) => { const r = relative(OUT, f).split('\\').join('/'); return '/' + (r === 'index.html' ? '' : r.endsWith('/index.html') ? r.slice(0, -10) : r); };

type Lien = Record<string, string>;
type Page = { url: string; html: string; head: string; body: string; noindex: boolean; lang: string; liens: Lien[]; liensApres: Lien[]; metas: Lien[]; ld: unknown[] };
const attrs = (tag: string): Lien => { const a: Lien = {}; for (const m of tag.matchAll(/([\w:-]+)="([^"]*)"/g)) a[m[1]!.toLowerCase()] = decode(m[2]!); return a; };
const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
function decode(s: string) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) =>
    e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e.toLowerCase()] ?? m);
}
const norm = (s: string) => s.replace(/[\u00a0\u202f\u2009\s]+/g, ' ').trim();
const texte = (html: string) => norm(decode(html.replace(/<!--[\s\S]*?-->/g, '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')));
const nbCar = (s: string) => [...s].length;

const pages = new Map<string, Page>();
for (const f of fichiers(OUT)) {
  const html = readFileSync(f, 'utf8');
  const url = urlDe(f);
  if (!/<head[\s>]/.test(html)) continue; // fichier de vérification (google….html), pas une page
  const iH = html.search(/<head[\s>]/), fH = html.indexOf('</head>');
  const head = html.slice(iH, fH), apres = html.slice(fH);
  const iB = apres.search(/<body[\s>]/);
  const body = apres.slice(iB).replace(/<(script|style|template|noscript)\b[\s\S]*?<\/\1>/gi, '');
  const metas = [...head.matchAll(/<meta\b[^>]*>/gi)].map((m) => attrs(m[0]));
  const ld: unknown[] = [];
  for (const m of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { ld.push(JSON.parse(m[1]!)); } catch (e) { ko(R3, url, `JSON-LD non parsable (${(e as Error).message})`); }
  }
  pages.set(url, {
    url, html, head, body, ld, metas,
    noindex: metas.some((m) => /^(?:robots|googlebot|bingbot)$/i.test(m.name ?? '') && /\b(?:noindex|none)\b/i.test(m.content ?? '')),
    lang: /<html\b[^>]*\blang="([^"]+)"/.exec(html)?.[1] ?? '',
    liens: [...head.matchAll(/<link\b[^>]*>/gi)].map((m) => attrs(m[0])),
    liensApres: [...apres.matchAll(/<link\b[^>]*>/gi)].map((m) => attrs(m[0])),
  });
}
for (const requise of [REDIRECT, '/404.html']) if (!pages.has(requise)) ko(R6, requise, 'page absente ou sans <head> dans out/');
const langueDe = (url: string) => { const s = url.split('/')[1]; return isLocale(s) ? s : undefined; };

/* ---------- 1. canonical ---------- */
for (const p of pages.values()) {
  const can = p.liens.filter((l) => l.rel === 'canonical');
  const canApres = p.liensApres.filter((l) => l.rel === 'canonical');
  if (canApres.length) ko(R1, p.url, `${canApres.length} canonical après </head>`);
  if (can.length > 1) ko(R1, p.url, `${can.length} canonical dans <head> (${can.map((l) => l.href).join(', ')})`);
  if (p.url === REDIRECT) {
    const refresh = p.metas.find((m) => m['http-equiv']?.toLowerCase() === 'refresh')?.content ?? '';
    if (!new RegExp(`^0;\\s*url=(?:${SITE})?${CIBLE}$`).test(refresh)) ko(R1, p.url, `meta refresh attendu vers ${CIBLE}, trouvé « ${refresh} »`);
    if (can[0]?.href !== SITE + CIBLE) ko(R1, p.url, `canonical de la redirection attendu ${SITE + CIBLE}, trouvé ${can[0]?.href}`);
    continue;
  }
  if (!can.length) { if (!p.noindex) ko(R1, p.url, 'page indexable sans canonical'); continue; }
  const href = can[0]!.href ?? '';
  if (!href.startsWith(SITE + '/')) ko(R1, p.url, `canonical non absolu ou hors domaine : ${href}`);
  else if (href !== SITE + p.url) ko(R1, p.url, `canonical ${href} ≠ URL de la page ${SITE + p.url}`);
}

/* ---------- 2. hreflang ---------- */
const CODES = new Set([...Object.values(HREFLANG), 'x-default']);
const CODE_FR = HREFLANG[DEFAULT_LOCALE];
const alternates = (p: Page) => p.liens.filter((l) => l.rel === 'alternate' && l.hreflang);
const jeuDe = (p: Page) => Object.fromEntries(alternates(p).map((l) => [l.hreflang!, l.href ?? '']));
for (const p of pages.values()) {
  const alt = alternates(p);
  const altApres = p.liensApres.filter((l) => l.rel === 'alternate' && l.hreflang);
  if (altApres.length) ko(R2, p.url, `${altApres.length} hreflang après </head>`);
  if (!alt.length) { if (!p.noindex && p.url !== REDIRECT) ko(R2, p.url, 'page indexable sans hreflang'); continue; }
  if (p.noindex) ko(R2, p.url, 'page noindex qui émet des hreflang');
  if (p.url === REDIRECT) { ko(R2, p.url, 'la redirection / ne doit pas émettre de hreflang'); continue; }
  const valeurs = alt.map((l) => l.hreflang!);
  const doublons = valeurs.filter((v, i) => valeurs.indexOf(v) !== i);
  if (doublons.length) ko(R2, p.url, `hreflang en double : ${[...new Set(doublons)].join(', ')}`);
  for (const v of valeurs) if (!CODES.has(v)) ko(R2, p.url, `code hreflang inconnu : ${v}`);
  const j = jeuDe(p);
  if (!j['x-default']) ko(R2, p.url, 'x-default absent');
  if (!j[CODE_FR]) ko(R2, p.url, `${CODE_FR} absent (version de référence)`);
  if (j['x-default'] !== j[CODE_FR]) ko(R2, p.url, `x-default ${j['x-default']} ≠ URL FR ${j[CODE_FR]}`);
  const l = langueDe(p.url);
  if (!l) { ko(R2, p.url, 'hreflang sur une URL sans préfixe de langue'); continue; }
  if (j[HREFLANG[l]] !== SITE + p.url) ko(R2, p.url, `hreflang ${HREFLANG[l]} = ${j[HREFLANG[l]]}, pas l'URL de la page`);
  const vus = new Set<string>();
  for (const [v, href] of Object.entries(j)) {
    if (!href.startsWith(SITE + '/')) { ko(R2, p.url, `hreflang ${v} non absolu : ${href}`); continue; }
    if (vus.has(href)) continue; vus.add(href);
    const cible = pages.get(href.slice(SITE.length));
    if (!cible) { ko(R2, p.url, `hreflang ${v} → ${href} : page absente de out/`); continue; }
    if (cible === p) continue;
    if (cible.noindex) ko(R2, p.url, `hreflang ${v} → ${href} : cible noindex`);
    const jc = jeuDe(cible);
    if (JSON.stringify(Object.entries(jc).sort()) !== JSON.stringify(Object.entries(j).sort()))
      ko(R2, p.url, `pas de réciprocité avec ${href} (son jeu : ${JSON.stringify(jc)})`);
  }
}

/* ---------- 3. JSON-LD ---------- */
type Noeud = Record<string, unknown>;
const stable = (v: unknown): string => Array.isArray(v) ? `[${v.map(stable).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable((v as Noeud)[k])).join(',')}}` : JSON.stringify(v);
function parcourir(v: unknown, f: (n: Noeud) => void) {
  if (Array.isArray(v)) v.forEach((x) => parcourir(x, f));
  else if (v && typeof v === 'object') { f(v as Noeud); Object.values(v).forEach((x) => parcourir(x, f)); }
}
const typesParId = new Map<string, Map<string, Set<string>>>();
const definisSite = new Set<string>();
const refsSite: [string, string][] = [];
for (const p of pages.values()) {
  const defs = new Map<string, string>(), refs: string[] = [];
  const noeuds = new Map<string, Noeud>();
  parcourir(p.ld, (n) => {
    const id = n['@id'];
    if (typeof id !== 'string') return;
    if (Object.keys(n).length === 1) { refs.push(id); return; }
    const s = stable(n);
    if (defs.has(id) && defs.get(id) !== s) ko(R3, p.url, `@id ${id} défini deux fois avec un contenu différent`);
    defs.set(id, s); definisSite.add(id); noeuds.set(id, n);
    if (n['@type'] !== undefined) {
      const t = [n['@type']].flat().map(String).sort().join('+');
      if (!typesParId.has(id)) typesParId.set(id, new Map());
      const m = typesParId.get(id)!; if (!m.has(t)) m.set(t, new Set()); m.get(t)!.add(p.url);
    }
  });
  for (const r of refs) {
    const absolu = r.startsWith('#') ? SITE + p.url + r : r;
    if (absolu.startsWith(SITE + p.url + '#')) { if (!defs.has(r) && !defs.has(absolu)) ko(R3, p.url, `référence {"@id": "${r}"} non résolue dans la page`); }
    else if (absolu.startsWith(SITE + '/') && absolu.includes('#')) refsSite.push([p.url, absolu]);
  }
  if (!p.noindex && p.url !== REDIRECT && ![...noeuds.values()].some((n) => n['@type'] === 'Organization' && n.name === SITE_NAME))
    ko(R3, p.url, `Organization « ${SITE_NAME} » absente`);
  // Identité (docs/DECISIONS.md, 22.12.2026) : sur toute page, y compris noindex, la seule Organization est « Justeo »,
  // sans raison sociale, société liée ni adresse postale.
  for (const n of noeuds.values()) {
    if (n['@type'] === 'Organization' && n.name !== SITE_NAME) ko(R3, p.url, `Organization autre que « ${SITE_NAME} » : « ${String(n.name)} »`);
    for (const k of ['legalName', 'parentOrganization', 'subOrganization', 'address', 'identifier', 'taxID', 'vatID', 'founder', 'member', 'memberOf'])
      if (n['@type'] === 'Organization' && k in n) ko(R3, p.url, `Organization « ${String(n.name)} » : propriété « ${k} » interdite`);
  }
  if (/PostalAddress/.test(JSON.stringify(p.ld))) ko(R3, p.url, 'adresse postale (PostalAddress) dans le JSON-LD');
}
for (const [page, id] of refsSite) if (!definisSite.has(id)) ko(R3, page, `référence {"@id": "${id}"} définie nulle part sur le site`);
for (const [id, m] of typesParId) if (m.size > 1)
  ko(R3, id, `@type incohérent selon les pages : ${[...m].map(([t, ps]) => `${t} (${[...ps].slice(0, 3).join(', ')})`).join(' / ')}`);

/* ---------- 4. FAQPage : texte visible exact ---------- */
type Bloc = { q: string; a: string };
function blocsFaq(body: string): Bloc[] {
  const blocs: Bloc[] = [];
  for (const m of body.matchAll(/<h([23])\b[^>]*>([\s\S]*?)<\/h\1>/gi)) {
    const suite = body.slice(m.index! + m[0].length);
    const fin = suite.search(/<h[1-6]\b|<\/section>|<section\b/i);
    const zone = fin < 0 ? suite : suite.slice(0, fin);
    const ps = [...zone.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi)].filter((x) => !/class="[^"]*\bsrc\b/.test(x[1]!)).map((x) => texte(x[2]!));
    blocs.push({ q: texte(m[2]!), a: ps.join(' ') });
  }
  return blocs;
}
let nbQuestions = 0;
for (const p of pages.values()) {
  const faqs: Noeud[] = [];
  parcourir(p.ld, (n) => { if ([n['@type']].flat().includes('FAQPage')) faqs.push(n); });
  if (!faqs.length) continue;
  const blocs = blocsFaq(p.body);
  for (const faq of faqs) for (const q of [faq.mainEntity].flat() as Noeud[]) {
    nbQuestions++;
    const nom = norm(String(q?.name ?? '')), rep = norm(String((q?.acceptedAnswer as Noeud)?.text ?? ''));
    const b = blocs.filter((x) => x.q === nom);
    if (!b.length) { ko(R4, p.url, `question absente des titres visibles : « ${nom} »`); continue; }
    if (!b.some((x) => x.a === rep)) ko(R4, p.url, `réponse JSON-LD différente du texte visible pour « ${nom.slice(0, 60)} »`);
  }
}

/* ---------- 5. sitemap, robots, llms.txt ---------- */
const sitemap = readFileSync(join(OUT, 'sitemap.xml'), 'utf8');
for (const tag of ['priority', 'changefreq']) { const n = sitemap.split(`<${tag}>`).length - 1; if (n) ko(R5, '/sitemap.xml', `${n} balises <${tag}> (<loc>, <lastmod> et hreflang seulement)`); }
const blocsUrl = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]!);
const locs: string[] = [];
for (const b of blocsUrl) {
  const loc = decode(/<loc>([^<]*)<\/loc>/.exec(b)?.[1] ?? '');
  locs.push(loc);
  const lastmod = /<lastmod>([^<]*)<\/lastmod>/.exec(b)?.[1];
  if (!lastmod || !/^\d{4}-\d{2}-\d{2}(?:T[\d:.]+(?:Z|[+-]\d{2}:\d{2}))?$/.test(lastmod)) ko(R5, '/sitemap.xml', `<lastmod> absent ou invalide pour ${loc}`);
  const p = loc.startsWith(SITE + '/') ? pages.get(loc.slice(SITE.length)) : undefined;
  if (!p) { ko(R5, '/sitemap.xml', `<loc> ${loc} absent de out/`); continue; }
  if (p.noindex) ko(R5, '/sitemap.xml', `<loc> ${loc} est noindex`);
  if (p.url === REDIRECT) ko(R5, '/sitemap.xml', 'la redirection / figure dans le plan du site');
  const can = p.liens.find((l) => l.rel === 'canonical')?.href;
  if (can !== loc) ko(R5, '/sitemap.xml', `<loc> ${loc} n'est pas auto-canonique (canonical ${can})`);
}
const doublonsLoc = locs.filter((l, i) => locs.indexOf(l) !== i);
if (doublonsLoc.length) ko(R5, '/sitemap.xml', `<loc> en double : ${[...new Set(doublonsLoc)].join(', ')}`);
/* Plan attendu, recalculé depuis content/ : chaque contenu indexable, sa date de fond et ses traductions. */
const contenus = loadAll();
/* Pages légales (mentions légales, confidentialité, cookies) : seules à nommer la société éditrice ; noindex, hors
   plan du site et hors llms.txt (docs/DECISIONS.md, identité révisée du 22.12.2026). */
const PAGES_LEGALES = new Set(['mentions-legales', 'confidentialite', 'cookies']);
const cheminsLegaux = new Set(contenus.filter((c) => PAGES_LEGALES.has(c.id)).map((c) => c.path));
for (const c of contenus) if (PAGES_LEGALES.has(c.id) && c.indexable) ko(R6, c.path, 'page légale indexable (attendu indexable: false)');
for (const item of contenus.filter((i) => i.indexable)) {
  const loc = SITE + item.path;
  const b = blocsUrl.find((x) => decode(/<loc>([^<]*)<\/loc>/.exec(x)?.[1] ?? '') === loc);
  if (!b) { ko(R5, '/sitemap.xml', `contenu indexable absent : ${loc}`); continue; }
  const lastmod = /<lastmod>([^<]*)<\/lastmod>/.exec(b)?.[1] ?? '';
  if (lastmod.slice(0, 10) !== item.dateModified) ko(R5, '/sitemap.xml', `${loc} : lastmod ${lastmod} ≠ dateModified du contenu ${item.dateModified}`);
  const xhtml = Object.fromEntries([...b.matchAll(/<xhtml:link\b[^>]*>/g)].map((m) => attrs(m[0])).map((a) => [a.hreflang ?? '', a.href ?? '']));
  const attendu: Record<string, string> = {};
  for (const o of contenus) if (o.id === item.id && o.indexable) attendu[HREFLANG[o.locale]] = SITE + o.path;
  if (attendu[CODE_FR]) attendu['x-default'] = attendu[CODE_FR]!;
  if (JSON.stringify(Object.entries(xhtml).sort()) !== JSON.stringify(Object.entries(attendu).sort()))
    ko(R5, '/sitemap.xml', `${loc} : hreflang du plan ${JSON.stringify(xhtml)} ≠ attendu ${JSON.stringify(attendu)}`);
  const page = pages.get(item.path);
  if (page && JSON.stringify(Object.entries(jeuDe(page)).sort()) !== JSON.stringify(Object.entries(attendu).sort()))
    ko(R2, item.path, `hreflang de la page ≠ traductions indexables attendues ${JSON.stringify(attendu)}`);
}
const dansSitemap = new Set(locs);
for (const p of pages.values()) if (!p.noindex && p.url !== REDIRECT && !dansSitemap.has(SITE + p.url)) ko(R5, p.url, 'page indexable absente du sitemap');
const robotsTxt = existsSync(join(OUT, 'robots.txt')) ? readFileSync(join(OUT, 'robots.txt'), 'utf8') : '';
if (!robotsTxt) ko(R5, '/robots.txt', 'absent');
else {
  if (!robotsTxt.includes(`Sitemap: ${SITE}/sitemap.xml`)) ko(R5, '/robots.txt', 'ligne Sitemap absente');
  if (locs.length && /^Disallow:\s*\/\s*$/m.test(robotsTxt)) ko(R5, '/robots.txt', 'Disallow: / alors que des pages sont indexables');
  if (/^Disallow:\s*\/_next/m.test(robotsTxt)) ko(R5, '/robots.txt', '/_next/ bloqué');
  for (const c of cheminsLegaux) if (!new RegExp(`^Disallow: ${c}index\\.txt$`, 'm').test(robotsTxt)) ko(R5, '/robots.txt', `charge RSC de la page légale ${c}index.txt non bloquée`);
}
const llms = join(OUT, 'llms.txt');
if (!existsSync(llms)) ko(R5, '/llms.txt', 'absent');
else {
  const s = readFileSync(llms, 'utf8');
  for (const m of s.matchAll(/\]\(([^)\s]*)\)/g)) if (!/^https:\/\//.test(m[1]!)) ko(R5, '/llms.txt', `lien relatif : ${m[1]}`);
  for (const m of s.matchAll(/\$\{[^}]*\}/g)) ko(R5, '/llms.txt', `gabarit non interpolé « ${m[0]} »`);
  if (/en préparation|placeholder|lorem/i.test(s)) ko(R5, '/llms.txt', 'texte provisoire');
  if (!s.includes('info@justeo.ch')) ko(R5, '/llms.txt', 'contact info@justeo.ch absent');
  for (const item of contenus) if (PAGES_LEGALES.has(item.id) && s.includes(`(${SITE}${item.path})`)) ko(R5, '/llms.txt', `page légale listée : ${item.path}`);
  for (const item of contenus) if (item.indexable && !s.includes(`(${SITE}${item.path})`)) ko(R5, '/llms.txt', `page indexable absente : ${item.path}`);
  /* Passe 11 : grille publiée avec HT et restrictions des forfaits, dans chaque langue. */
  for (const l of LOCALES) {
    /* Passe 13 : conditions de l'impôt à la source aussi (un canton par employeur, même phrase que la carte prix). */
    for (const id of ['comptabilite.suivi_simple', 'salaires.par_collaborateur', 'salaires.impot_source', 'tva.decomptes'])
      if (!norm(s).includes(norm(typo(l, restrictionsTarif(l, id)!)))) ko(R5, '/llms.txt', `${l} : restrictions ${id} absentes`);
    /* Domiciliation : le libellé de la grille porte déjà les envois et les activités exclues. */
    const domi = norm(typo(l, (loadNamespace(l, 'ui') as { tarifs: Record<string, string> }).tarifs.t_domi_i!.replace('{envois}', String(ENVOIS_MOIS))));
    if (!norm(s).includes(domi)) ko(R5, '/llms.txt', `${l} : conditions de la domiciliation absentes`);
  }
  for (const x of s.split('\n').filter((x) => /^- [^[].*CHF/.test(x)))
    if (!/\b(HT|excl\. VAT|exkl\. MWST|IVA no incluido|sem IVA)\b/.test(x)) ko(R5, '/llms.txt', `ligne de prix sans mention hors TVA : ${x.slice(0, 80)}`);
}
/* Leçons GEO-09, SC-79, LEG-68 : profil factuel (ai-profile) et « Méthode et sources » avec #corrections, indexables en
   fr/en/de, listés dans llms.txt (contrôle ci-dessus) ; la méthode est liée depuis le pied de page de chaque page. */
for (const l of ['fr', 'en', 'de'] as const) {
  for (const id of ['ai-profile', 'methode-sources']) {
    const item = contenus.find((i) => i.id === id && i.locale === l);
    if (!item || !item.indexable) { ko(R5, `/${l}/`, `page « ${id} » absente ou non indexable`); continue; }
    const f = join(OUT, item.path, 'index.html');
    if (!existsSync(f)) { ko(R5, item.path, 'HTML absent'); continue; }
    const html = readFileSync(f, 'utf8');
    if (/<meta[^>]+name="robots"[^>]+noindex/i.test(html)) ko(R5, item.path, 'noindex');
    if (id === 'methode-sources' && !/<h2 id="corrections"/.test(html)) ko(R5, item.path, 'ancre #corrections absente');
  }
  const methode = contenus.find((i) => i.id === 'methode-sources' && i.locale === l)?.path;
  const accueil = join(OUT, l, 'index.html');
  const pied = existsSync(accueil) ? (readFileSync(accueil, 'utf8').match(/<footer\b[\s\S]*?<\/footer>/i)?.[0] ?? '') : '';
  if (methode && !pied.includes(`href="${methode}"`)) ko(R5, `/${l}/`, 'lien de pied de page vers « Méthode et sources » absent');
}
/* Calculateur de charges : âges des allocations rendus depuis les faits (formation dès 15 ans, LAFam art. 3). */
{
  const { SOCIAL_2026 } = await import('../src/data/facts/social-2026.ts');
  const f = join(OUT, 'fr', 'outils', 'charges-sociales', 'index.html');
  const af = SOCIAL_2026.af;
  if (existsSync(f) && !readFileSync(f, 'utf8').includes(`(${af.ageFormationMin.value} à ${af.ageFormationMax.value} ans)`)) ko(R5, '/fr/outils/charges-sociales/', 'libellé des enfants en formation sans les âges du registre');
}

/* ---------- 6. pages ---------- */
for (const p of pages.values()) {
  if (p.url !== REDIRECT && !/<div class="brand"><a class="wm" [^>]*aria-label="Justeo[^"]*"><svg\b.*?<\/svg><\/a><span class="tagline">[^<]+<\/span>/is.test(p.body))
    ko(R6, p.url, 'signature absente ou incluse dans le lien du logo');
  const h1 = (p.body.match(/<h1[\s>]/gi) ?? []).length;
  if (h1 !== 1) ko(R6, p.url, `${h1} <h1> (attendu 1)`);
  const titres = [...p.head.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)].map((m) => texte(m[1]!));
  if (titres.length !== 1) ko(R6, p.url, `${titres.length} <title> (attendu 1)`);
  else if (!titres[0] || nbCar(titres[0]) > 60) ko(R6, p.url, `title de ${nbCar(titres[0] ?? '')} caractères (1 à 60) : « ${titres[0]} »`);
  const descs = p.metas.filter((m) => m.name === 'description');
  if (descs.length > 1) ko(R6, p.url, `${descs.length} meta description`);
  for (const d of descs) { const n = nbCar(norm(d.content ?? '')); if (n < 130 || n > 155) ko(R6, p.url, `description de ${n} caractères (130 à 155)`); }
  if (!descs.length && !p.noindex && p.url !== REDIRECT) ko(R6, p.url, 'page indexable sans meta description');
  if (langueDe(p.url)) {
    const pied = /<footer\b[\s\S]*?<\/footer>/i.exec(p.body)?.[0] ?? '';
    const ml = contenus.find((c) => c.id === 'mentions-legales' && c.locale === langueDe(p.url));
    if (ml && !pied.includes(`href="${ml.path}"`)) ko(R6, p.url, `lien vers les mentions légales (${ml.path}) absent du pied de page`);
  }
  const l = langueDe(p.url);
  if (l && p.lang !== l) ko(R6, p.url, `<html lang="${p.lang}"> ≠ langue de l'URL (${l})`);
}
for (const item of contenus) {
  const p = pages.get(item.path);
  if (!p) { ko(R6, item.path, `contenu ${item.locale}/${item.id} non publié dans out/`); continue; }
  if (item.indexable && p.noindex) ko(R6, item.path, `contenu indexable publié en noindex`);
  if (!item.indexable && !p.noindex) ko(R6, item.path, `contenu non indexable publié sans noindex`);
}
/* Revues du 22.12 : aucune section vide (bande de fond sans contenu avant le pied de page). */
for (const p of pages.values()) {
  for (const m of p.body.matchAll(/<section\b[^>]*>([\s\S]*?)<\/section>/gi)) {
    if (/<section\b/i.test(m[1]!)) continue;
    if (!texte(m[1]!).trim() && !/<(?:img|svg|form|input|table)\b/i.test(m[1]!)) ko(R6, p.url, 'section vide');
  }
}
const p404 = pages.get('/404.html');
if (!p404) ko(R6, '/404.html', 'absente (nginx doit pouvoir la servir avec le statut 404)');
else if (!p404.noindex) ko(R6, '/404.html', 'sans noindex');
/* Critique design 2026-12-22 : la 404 est dans le cadre du site (en-tête, pied de page) et mène à Tarifs, Services et
   Contact dans chaque langue. */
if (p404) {
  if (!/<header\b[^>]*class="head"/.test(p404.body) || !/<footer\b[^>]*class="foot"/.test(p404.body)) ko(R6, '/404.html', 'sans en-tête ou pied de page du site');
  for (const l of LOCALES) for (const id of ['tarifs', 'services', 'contact'] as const) {
    if (!hasLocale(id, l)) continue;
    if (!p404.body.includes(`href="${hrefFor(id, l)}"`)) ko(R6, '/404.html', `lien ${id} (${l}) absent`);
  }
}
/* Nombres (DESIGN.md §3, critique design 2026-12-22) : dans le texte visible, un montant n'est jamais coupé par une
   espace ordinaire (« CHF 20 000 » → « CHF 20’000 ») ni séparé de « CHF » par une espace sécable ; plus de « )) » de
   citation « (art. … (RS …)) ». */
for (const p of pages.values()) {
  const visible = decode(p.body.replace(/<svg\b[\s\S]*?<\/svg>/gi, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' '));
  const coupe = /(?<![\d’'.,])\d{1,3}(?:[   ]\d{3})+(?!\d)/.exec(visible);
  if (coupe) ko(R6, p.url, `nombre avec espace comme séparateur de milliers : « ${coupe[0]} »`);
  const chf = /CHF [\d-]/.exec(visible);
  if (chf) ko(R6, p.url, `« CHF » séparé du montant par une espace sécable : « ${visible.slice(chf.index, chf.index + 16)} »`);
  if (/\d %/.test(visible)) ko(R6, p.url, 'pourcentage séparé de son nombre par une espace sécable');
  if (/\(RS [\d.]+\)\)/.test(visible)) ko(R6, p.url, 'citation « (RS …)) » : référence RS entre parenthèses imbriquées');
  if (p.lang === 'fr') { const ap = /[A-Za-zÀ-ÿ]'[A-Za-zÀ-ÿ]/.exec(visible.replace(/https?:\/\/\S+/g, '')); if (ap) ko(R6, p.url, `apostrophe droite dans le texte français : « ${visible.slice(Math.max(0, ap.index - 12), ap.index + 12)} »`); }
}


/* ---------- 7. fil d'Ariane, JSON-LD par type, navigation, mentions interdites ---------- */
// 7a. Fil d'Ariane visible (nav.crumb) ⇔ BreadcrumbList : mêmes noms dans le même ordre, positions 1..n, URL absolues,
//     dernier élément = la page elle-même.
for (const p of pages.values()) {
  const nav = /<nav\b[^>]*class="crumb"[^>]*>([\s\S]*?)<\/nav>/i.exec(p.body)?.[1];
  const bls: Noeud[] = [];
  parcourir(p.ld, (n) => { if (n['@type'] === 'BreadcrumbList') bls.push(n); });
  if (!nav) { if (bls.length) ko(R7, p.url, 'BreadcrumbList sans fil d’Ariane visible'); continue; }
  if (bls.length !== 1) { ko(R7, p.url, `${bls.length} BreadcrumbList (attendu 1)`); continue; }
  const visibles = [...nav.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => texte(m[1]!));
  const items = [bls[0]!.itemListElement].flat() as Noeud[];
  if (items.map((i) => norm(String(i.name))).join(' | ') !== visibles.join(' | ')) ko(R7, p.url, `BreadcrumbList ${JSON.stringify(items.map((i) => i.name))} ≠ fil visible ${JSON.stringify(visibles)}`);
  items.forEach((i, k) => {
    if (i.position !== k + 1) ko(R7, p.url, `position ${String(i.position)} au rang ${k + 1}`);
    const u = String(i.item ?? '');
    if (!u.startsWith(SITE + '/')) ko(R7, p.url, `élément de fil non absolu : ${u}`);
    else if (!pages.has(u.slice(SITE.length))) ko(R7, p.url, `élément de fil vers une page absente : ${u}`);
  });
  if (String(items.at(-1)?.item) !== SITE + p.url) ko(R7, p.url, `dernier élément du fil ≠ URL de la page`);
  if (!/aria-current="page"/.test(nav)) ko(R7, p.url, 'dernier élément du fil sans aria-current="page"');
}
// 7b. Types JSON-LD : jamais AccountingService, avis ni note ; Service avec provider = Organization Justeo ;
//     Article (guides) avec dateModified = dateModified du contenu.
const ORG = `${SITE}/#organization`;
for (const p of pages.values()) {
  const s = JSON.stringify(p.ld);
  for (const interdit of ['AccountingService', 'aggregateRating', 'AggregateRating', '"Review"', 'reviewRating'])
    if (s.includes(interdit)) ko(R7, p.url, `JSON-LD interdit : ${interdit}`);
  parcourir(p.ld, (n) => {
    if (n['@type'] === 'Service' && (n.provider as Noeud | undefined)?.['@id'] !== ORG) ko(R7, p.url, 'Service sans provider = Organization Justeo');
  });
}
for (const item of contenus) {
  const p = pages.get(item.path);
  if (!p) continue;
  if (item.id.startsWith('service-')) { let n = 0; parcourir(p.ld, (x) => { if (x['@type'] === 'Service') n++; }); if (n !== 1) ko(R7, item.path, `${n} Service JSON-LD (attendu 1)`); }
  if (item.id.startsWith('guide-')) {
    const arts: Noeud[] = []; parcourir(p.ld, (x) => { if (x['@type'] === 'Article') arts.push(x); });
    if (arts.length !== 1) ko(R7, item.path, `${arts.length} Article JSON-LD (attendu 1)`);
    else if (arts[0]!.dateModified !== item.dateModified) ko(R7, item.path, `Article.dateModified ${String(arts[0]!.dateModified)} ≠ ${item.dateModified}`);
  }
  /* SEO-45 (revue Codex n° 28) : WebApplication sur chaque calculateur ; CollectionPage + ItemList sur l'index, dont
     les entrées sont exactement les liens visibles de la liste des calculateurs, dans le même ordre. */
  if (item.id.startsWith('outil-')) {
    const apps: Noeud[] = []; parcourir(p.ld, (x) => { if (x['@type'] === 'WebApplication') apps.push(x); });
    if (apps.length !== 1) ko(R7, item.path, `${apps.length} WebApplication JSON-LD (attendu 1)`);
    else if (apps[0]!.url !== SITE + item.path) ko(R7, item.path, `WebApplication.url ${String(apps[0]!.url)} ≠ page`);
  }
  if (item.id === 'outils') {
    const cols: Noeud[] = []; parcourir(p.ld, (x) => { if (x['@type'] === 'CollectionPage') cols.push(x); });
    const liste = /<ul class="tools">([\s\S]*?)<\/ul>/.exec(p.body)?.[1] ?? '';
    const visibles = [...liste.matchAll(/href="([^"]+)"/g)].map((m) => SITE + m[1]!);
    const items = cols.length === 1 ? ([(cols[0]!.mainEntity as Noeud | undefined)?.itemListElement].flat().filter(Boolean) as Noeud[]) : [];
    if (cols.length !== 1) ko(R7, item.path, `${cols.length} CollectionPage JSON-LD (attendu 1)`);
    else if (!visibles.length || items.map((i) => String(i.url)).join(' ') !== visibles.join(' ')) ko(R7, item.path, `ItemList ${JSON.stringify(items.map((i) => i.url))} ≠ liste visible ${JSON.stringify(visibles)}`);
  }
}
/* Revue Codex n° 24 : aucun lien de navigation (en-tête, menu, pied) ne mène en silence à une autre langue. */
for (const p of pages.values()) {
  if (p.noindex || !/^\/(?:es|pt)\//.test(p.url)) continue;
  const nav = [...p.body.matchAll(/<(?:nav|footer)\b[\s\S]*?<\/(?:nav|footer)>/gi)].map((m) => m[0]).join('');
  for (const m of nav.matchAll(/<a\b(?![^>]*\bdata-lang=)[^>]*href="(\/(?:fr|en|de)\/[^"]*)"/gi)) ko(R7, p.url, `lien de navigation vers une autre langue : ${m[1]}`);
}
// 7b'. Liens de langue en HTML statique (sans JavaScript) : chaque lien data-lang mène à la traduction annoncée par le
// hreflang de la page ; sans traduction indexable, une page existante de la langue (équivalent noindex ou accueil).
for (const p of pages.values()) {
  if (p.url === REDIRECT || !/^\/[a-z]{2}\//.test(p.url)) continue;
  const alt = jeuDe(p);
  const langs = [...p.body.matchAll(/<a\b[^>]*\bdata-lang="([a-z]{2})"[^>]*>/gi)];
  for (const l of LOCALES) if (langs.filter((m) => m[1] === l).length !== 2) ko(R7, p.url, `lien de langue ${l} : ${langs.filter((m) => m[1] === l).length} (attendu 2 : en-tête et menu)`);
  for (const m of langs) {
    const a = attrs(m[0]); const l = m[1] as Locale;
    const h = decode(a.href ?? '');
    const trad = alt[HREFLANG[l]]?.slice(SITE.length);
    if (trad ? h !== trad : !(h.startsWith(`/${l}/`) && pages.has(h))) ko(R7, p.url, `lien de langue ${l} → ${h}, attendu ${trad ?? `une page /${l}/ existante`}`);
  }
}
// Présentation des tarifs, état initial de l’estimateur et navigation des services.
// Correspondances indépendantes des fonctions d'affichage de labels.ts.
const libelles: Record<string, string> = {
  'comptabilite.suivi_simple': 't_compta', 'tva.decomptes': 't_tva', 'fiscalite.declaration_societe': 't_fisc',
  'salaires.par_collaborateur': 't_sal', 'salaires.impot_source': 't_is', 'salaires.entree': 't_entree', 'salaires.sortie': 't_sortie',
  'creation.sarl': 't_creation_sarl', 'creation.sa': 't_creation_sa', 'domiciliation.siege': 't_domi', 'ouverture.dossier': 't_kyc',
  'taux.associe': 't_h_associe', 'taux.comptable_senior': 't_h_senior', 'taux.comptable': 't_h_comptable', 'taux.support_admin': 't_h_admin',
};
const unites: Record<string, string> = {
  mois: 'perMonth', an: 'perYear', heure: 'perHour', société: 'perCompany', dossier: 'perCase',
  collaborateur: 'perEmployee', 'collaborateur et mois': 'perEmployeeMonth',
};
for (const l of LOCALES) {
  const main = (url: string) => (pages.get(url)?.body.split('<main')[1]?.split('</main>')[0] ?? '').replace(/<!--.*?-->/g, '');
  const tarifs = hrefFor('tarifs', l), grille = main(tarifs);
  for (const id of ['comment-ca-marche', 'service-independants'] as const) {
    const url = hrefFor(id, l);
    const head = pages.get(url)?.head ?? '';
    /* Feuilles liées ou CSS intégrée dans <head> (inlineCss, passe 10 : LCP mobile). */
    const styles = [...head.matchAll(/<link\b[^>]*href="(\/_next\/static\/css\/[^"]+\.css)"[^>]*>/g)].map(([, file]) => readFileSync(join(OUT, file!), 'utf8'))
      .concat([...head.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(([, css]) => css!));
    const display = styles.some((css) => [...css.matchAll(/@font-face\s*\{[^}]+\}/g)].some(([rule]) =>
      rule.includes('/fonts/newsreader-var.woff2') && /font-display:\s*swap/.test(rule)));
    if (!display || !/<link\b(?=[^>]*rel="preload")(?=[^>]*as="font")(?=[^>]*crossorigin)[^>]*newsreader-var\.woff2/.test(head))
      ko(R7, url, 'Newsreader sans préchargement ou permutation tardive');
  }
  const home = main('/' + l + '/');
  if ((home.match(/CHF\s*\d/g) ?? []).length !== 1) ko(R7, '/' + l + '/', 'une seule accroche de prix attendue');
  /* Sam, 25.12 : plus de ligne de réassurance sous les actions (trop lourde) ; l'accord préalable reste dans la grille
     (#accord). Les autres faits gardent leur destination (grille dans l'étape de l'offre écrite, Odoo Ready sous les prestations). */
  if (/class="trust"/.test(home)) ko(R7, '/' + l + '/', 'ligne de réassurance retirée du bandeau (Sam, 25.12)');
  if (!/id="accord"/.test(grille)) ko(R7, tarifs, 'ancre #accord (accord préalable) absente de la grille');
  for (const [section, href] of [['mandat', hrefFor('tarifs', l)], ['prestations', hrefFor('service-odoo', l)]] as const) {
    const bloc = home.match(new RegExp(`<section[^>]*id="${section}"[\\s\\S]*?</section>`))?.[0] ?? '';
    if (!bloc.includes('href="' + href + '"')) ko(R7, '/' + l + '/', `fait sans lien vers ${href} dans #${section}`);
  }
  if (!home.includes(String(ECRITURES_REFERENCE_AN))) ko(R7, '/' + l + '/', 'prix d\'appel sans la limite des écritures par an');
  /* Pages de prestation (Sam, 23.12 : intertitres propres à chaque page) : le découpage reste actif sur les 11 pages
     (étapes et « À voir aussi » à la suite), périmètre en deux colonnes sur toutes sauf startups. */
  let colonnes = 0;
  for (const id of SERVICE_IDS) {
    const m = main(hrefFor(id, l));
    if (!m.includes('class="service-next"')) ko(R7, hrefFor(id, l), 'étapes et renvois non découpés (service-next absent)');
    if (m.includes('class="scope-pair"')) colonnes++;
  }
  if (colonnes !== SERVICE_IDS.length - 1) ko(R7, '/' + l + '/', `périmètre en colonnes sur ${colonnes} prestations (attendu ${SERVICE_IDS.length - 1})`);
  /* Lignes d'index sans flèche décorative ; un seul retour au sommaire, après l'article, jamais avant un intertitre. */
  for (const [url, pg] of pages) {
    if (!url.startsWith('/' + l + '/')) continue;
    const m = main(url);
    if (/class="go"/.test(m)) ko(R7, url, 'flèche décorative dans une liste');
    const retours = (m.match(/class="gtoc-back"/g) ?? []).length;
    if (retours !== (m.includes('id="sommaire-m"') ? 1 : 0)) ko(R7, url, `${retours} retour(s) au sommaire`);
    if (/class="gtoc-back"[^]*?<\/p>\s*<h2/.test(m)) ko(R7, url, 'retour au sommaire avant un intertitre');
    /* Passe 11 (LCP mobile) : scripts de Next chargés après le premier rendu, par le seul chargeur de scripts/differer-js.mjs. */
    if (/<script src="\/_next\/static\/chunks\/(?!polyfills-)[^"]+"[^>]*async/.test(pg.html) || (pg.html.match(/id="justeo-differer-js"/g) ?? []).length !== 1)
      ko(R7, url, 'scripts de Next chargés avant le premier rendu (postbuild differer-js absent)');
  }
  const budget = grille.split('id="estimer"')[1] ?? '';
  const r = exempleAccueil();
  const an = r.mensuel!.min * 12 + r.annuel!.min;
  if (![an, an + r.unique!.min].every(n => budget.includes("CHF\u00a0" + chf(n))) ||
      budget.indexOf('class="acts"') < budget.indexOf('</dl>')) ko(R7, tarifs, 'budget ou position des actions incorrects');
  if (!grille.split('id="grille"')[0]!.includes(hrefFor('outil-estimation-honoraires', l))) ko(R7, tarifs, 'estimateur absent en tête');
  const opening = 'CHF\u00a0' + chf(montant('ouverture.dossier'));
  const visible = (s: string) => decode(s.replace(/<[^>]*>/g, ''));
  /* Conditions de dépassement repliées (tranche de écritures à CHF 500) : autre prix, hors du décompte (revue du 23.12). */
  const grilleSansDepassement = grille.replace(/<details class="t-cond">[\s\S]*?<\/details>/g, '');
  const ligneCompta = /<tr data-tarif="comptabilite\.suivi_simple">[\s\S]*?<\/tr>/.exec(grille)?.[0] ?? '';
  const erreursDep: string[] = [];
  const depAttendu = norm(typo(l, resoudre('{{tarif:comptabilite.suivi_simple.depassement}}', l, erreursDep)));
  const depVu = norm(decode(/<details class="t-cond">[\s\S]*?<p>([\s\S]*?)<\/p>/.exec(ligneCompta)?.[1]?.replace(/<[^>]+>/g, '') ?? ''));
  if ((grille.match(/<details class="t-cond">/g) ?? []).length !== 1 || erreursDep.length || !depAttendu || depVu !== depAttendu)
    ko(R7, tarifs, 'conditions de dépassement : un seul bloc, sous la comptabilité, égal au texte tarifaire');
  /* Supplément par tranche de la comptabilité (CHF 500, même montant que l'ouverture) repris dans les restrictions : autre prix, hors du décompte (passe 12). */
  const tranche = typo(l, restrictionsTarif(l, 'comptabilite.suivi_simple')!);
  const mot = /^\s*(\S+)/u.exec(tranche.slice(tranche.indexOf(opening) + opening.length))![1]!;
  const sansTranche = (v: string) => v.replace(new RegExp(opening + '[\\s\u00a0\u202f]+' + mot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gu'), mot);
  if (sansTranche(visible(grilleSansDepassement)).split(opening).length !== 2 || !grille.includes('id="g-ouverture-dossier"')) ko(R7, tarifs, 'ouverture absente de la grille ou répétée');
  const rows = [...grille.matchAll(/<td class="amt">([\s\S]*?)<\/td>/g)];
  if (rows.length !== TARIFS.length || rows.some((x) => !visible(x[1]!).includes('CHF\u00a0'))) ko(R7, tarifs, 'tarif absent ou sans CHF');
  for (const t of TARIFS) if (t.montant_ttc !== undefined && !grille.includes('class="ttc">CHF\u00a0' + chfExact(t.montant_ttc))) ko(R7, tarifs, 'prix TTC sans CHF ou montant incorrect');
  const ui = loadNamespace(l, 'ui') as Record<'tarifs' | 'price', Record<string, string>>;
  const note = texte(grille.match(/<p class="small muted tarif-note">.*?<\/p>/s)?.[0] ?? '');
  if (!note.includes(ui.price.ttc!) || !note.includes('%') || !texte(grille).includes(norm(typo(l, ui.price.vatHourly!))))
    ko(R7, tarifs, 'note d’arrondi sans le libellé TTC ou règle HT absente');
  const lignes = [...grille.matchAll(/<tr data-tarif="([^"]+)">([\s\S]*?)<\/tr>/g)];
  if (lignes.length !== TARIFS.length) ko(R7, tarifs, 'nombre de lignes identifiées incorrect');
  for (const t of TARIFS) {
    const ligne = lignes.find((m) => m[1] === t.id)?.[2] ?? '';
    const label = ui.tarifs[libelles[t.id]!], unite = ui.price[unites[t.unite]!];
    const cellule = ligne.match(/<td class="amt">((?:<span class="cur">[^<]+<\/span>|[^<])+)<span>([^<]+)<\/span>(?:<span class="ttc">([^<]+)<\/span>)?<\/td>/);
    const prix = t.type === 'fourchette_indicative' ? chf(t.montant_min) + '–' + chf(t.montant_max) : chf(t.montant);
    const prefixe = t.type === 'prix_plancher' ? ui.price.from + '\u00a0' : '';
    const entete = ligne.match(/<th scope="row">(.*?)<\/th>/)?.[1] ?? '';
    if (!label || visible(entete.replace(/<[^>]+>/g, '')) !== typo(l, label))
      ko(R7, tarifs, t.id + ' : ligne absente ou libellé incorrect');
    if (!unite || visible(cellule?.[2] ?? '') !== unite || visible(cellule?.[1] ?? '') !== prefixe + 'CHF\u00a0' + prix)
      ko(R7, tarifs, t.id + ' : montant ou unité incorrects');
    const ttc = [...ligne.matchAll(/<span class="ttc">([^<]*)<\/span>/g)];
    if (t.montant_ttc === undefined ? ttc.length : ttc.length !== 1 || cellule?.[3] !== ttc[0]![1] || visible(ttc[0]![1]!) !== 'CHF\u00a0' + chfExact(t.montant_ttc) + ' ' + ui.price.ttc)
      ko(R7, tarifs, t.id + ' : TTC absent, inattendu ou incorrect');
    if (t.id === 'creation.sa') {
      const conditions = texte(ligne.match(/<td class="w">([^<]+)/)?.[1] ?? '');
      for (const token of ['{{fact:co.sa_capital_min}}', '{{fact:co.sa_liberation_montant}}']) {
        if (!conditions.includes(norm(typo(l, resoudre(token, l, []))))) ko(R7, tarifs, 'capital SA absent ' + token);
      }
    }
    const limite = t.id.startsWith('creation.') ? FONDATEURS_MAX : t.id === 'domiciliation.siege' ? ENVOIS_MOIS :
      t.id === 'comptabilite.suivi_simple' ? ECRITURES_REFERENCE_AN : undefined;
    if (limite && !visible(ligne.match(/<td class="w">([^<]+)/)?.[1] ?? '').split(/\D+/).includes(String(limite)))
      ko(R7, tarifs, t.id + ' : limite du forfait incorrecte');
  }
  const t = getT(l), ht = t("outils:commun.ht");
  const cout = hrefFor('outil-cout-creation-societe', l);
  for (const bloc of [main(cout).match(/<a class="outil-mini".*?<\/a>/s)?.[0], main(cout).match(/<table>.*?<\/table>/s)?.[0]]) {
    if (texte(bloc ?? '').split(ht).length !== 2) ko(R7, cout, 'mention HT absente ou répétée');
  }
  for (const p of pages.values()) {
    if (!p.url.startsWith('/' + l + '/')) continue;
    const dock = texte(p.body.match(/<a class="dock dock-service".*?<\/a>/s)?.[0] ?? '');
    if (dock.includes('CHF') && dock.split(ht).length !== 2) ko(R7, p.url, 'mention HT de la barre mobile');
  }
  const charges = hrefFor('outil-charges-sociales', l);
  const masse = [...main(charges).matchAll(/<fieldset\b[^>]*>.*?<\/fieldset>/gs)].find(([s]) => s.includes('-masse"'))?.[0] ?? '';
  const aide = masse.match(/^<fieldset [^>]*aria-describedby="([^"]+)"/)?.[1];
  if (!aide || !masse.includes('id="' + aide + '"') || !texte(masse).includes(norm(t("outils:charges.masseGeAide"))))
    ko(R7, charges, 'aide sur la masse salariale non associée au groupe');
  /* Coût d'un premier employé 2027 (fr/en/de) : tableau d'exemples calculé au build, lisible sans JavaScript (6 lignes,
     montants en CHF), message sans JavaScript, aucune iframe ; lié depuis les guides du premier employé et des montants 2027. */
  if (hasLocale('outil-cout-employeur', l)) {
    const ce = hrefFor('outil-cout-employeur', l), h = main(ce);
    const ex = h.match(/<table[^>]*>\s*<caption id="exemples-2027">.*?<\/table>/s)?.[0] ?? '';
    const lignesEx = [...ex.matchAll(/<tbody>(.*?)<\/tbody>/gs)].flatMap((m) => [...m[1]!.matchAll(/<tr>/g)]);
    if (lignesEx.length !== 6 || (texte(ex).match(/CHF/g) ?? []).length < 24) ko(R7, ce, 'tableau d’exemples 2027 absent ou incomplet');
    if (!(pages.get(ce)?.html ?? '').includes('<noscript><p class="nojs">' + typo(l, t("outils:cout.nojs")).split(' ')[0])) ko(R7, ce, 'message sans JavaScript absent');
    if (/<iframe\b/i.test(pages.get(ce)?.body ?? '')) ko(R7, ce, 'iframe dans la page');
    for (const g of ['guide-premier-employe', 'guide-montants-2027'] as const)
      if (!main(hrefFor(g, l)).includes(`href="${ce}`)) ko(R7, hrefFor(g, l), 'lien vers le coût du premier employé absent');
  }
  /* Indice des formes juridiques (fr/en/de) : phrase citable, série trimestrielle, tableau par canton, lien CSV, code
     d'intégration de l'image SVG (pas d'iframe) et JSON-LD Dataset. */
  if (hasLocale('guide-formes-juridiques', l)) {
    const fj = hrefFor('guide-formes-juridiques', l), h = main(fj), html = pages.get(fj)?.html ?? '';
    for (const x of ['id="g-formes-trimestres"', 'id="g-formes-cantons"', 'class="etude-encadre formes-citation"', 'href="/donnees/formes-juridiques-nouvelles-entreprises.csv"'])
      if (!h.includes(x)) ko(R7, fj, `bloc de l’indice absent : ${x}`);
    if (!html.includes(`https://justeo.ch/donnees/formes-juridiques-${l}.svg`) || /<iframe\b/i.test(html)) ko(R7, fj, 'code d’intégration de l’image absent ou iframe');
    if (!/"@type":"Dataset"/.test(html)) ko(R7, fj, 'JSON-LD Dataset absent');
  }
  if (!grille.includes('id="estimer"') || grille.includes('sec--sheet cta')) ko(R7, tarifs, 'bande finale absente ou en double');
  const outil = hrefFor('outil-estimation-honoraires', l), estimate = main(outil);
  for (const url of [outil, cout, charges]) {
    const html = main(url);
    const annonces = [...html.matchAll(/<(?!button\b)[^>]+(?:aria-live="(?:polite|assertive)"|role="(?:status|alert)")[^>]*>/g)];
    const statut = texte(html.match(/<span class="vh" role="status" aria-atomic="true">.*?<\/span>/s)?.[0] ?? '');
    /* Texte du résultat compact (libellé et montant), sans le libellé fixe de destination « Voir… » (revue du 23.12). */
    const compact = texte((html.match(/<span class="outil-mini-lib">.*?<\/a>/s)?.[0] ?? '').replace(/<span class="outil-mini-voir">[^<]*<\/span>/, ''));
    if (annonces.length !== 1 || !statut || statut !== compact) ko(R7, url, 'annonce du résultat absente, en double ou différente du résumé');
  }
  if (/<textarea\b|contenteditable="true"/i.test(estimate)) ko(R7, outil, 'texte libre dans le résumé transférable');
  /* Barre mobile sur deux lignes (constat 7) : période, HT et montant ; la sélection est dite dans le résultat. */
  const mini = visible(estimate.match(/<a class="outil-mini".*?<\/a>/s)?.[0] ?? '');
  const premiere = chf(montant('comptabilite.suivi_simple') * 12 + montant('ouverture.dossier'));
  if (![t("outils:honoraires.premiereAnnee"), 'CHF\u00a0' + premiere].every(x => mini.includes(x)) || mini.split(ht).length !== 2)
    ko(R7, outil, 'montant initial mobile absent ou sans période');
  const boxes = [...estimate.matchAll(/<input[^>]+type="checkbox"[^>]*>/g)].filter((x) => x[0].includes('checked'));
  if (boxes.length !== 1 || !boxes[0]![0].includes('value="comptabilite"')) ko(R7, outil, 'sélection initiale autre que la comptabilité seule');
  const resultat = estimate.match(/<section class="outil-resultat"[^>]*>.*?<\/section>/s)?.[0] ?? '';
  const total = visible(resultat.match(/<div class="outil-total">.*?<\/div>/s)?.[0] ?? '');
  if (![t("outils:honoraires.entites.sarl"), t("outils:honoraires.servicesListe.comptabilite")].every(x => total.includes(x)))
    ko(R7, outil, 'sélection absente du résultat principal');
  if (!total.includes(t("outils:honoraires.premiereAnnee")) || !total.includes('CHF\u00a0' + premiere) || total.split(ht).length !== 2)
    ko(R7, outil, 'première année incorrecte ou mention HT absente ou répétée dans le résultat principal');
  const creation = hrefFor('service-creation-entreprise', l);
  /* Lien vers le calculateur avec la prestation d'origine (revue codex du 24.12 : origine omise). */
  if (!main(creation).includes(`class="btn" href="${hrefFor('outil-cout-creation-societe', l)}?prestation=creation-entreprise"`)) ko(R7, creation, 'calculateur de création absent');
  const contact = hrefFor('contact', l), form = main(contact);
  if (form.indexOf('id="f-message-hint"') < 0 || form.indexOf('id="f-message-hint"') > form.indexOf('id="f-message"')) ko(R7, contact, 'aide après le champ message');
  const fields = [...form.matchAll(/id="f-(name|email|need|message|company|phone)"/g)].map((m) => m[1]);
  if (fields.join() !== 'name,email,need,message,company,phone') ko(R7, contact, 'ordre des champs de contact');
  if (!/class="hp" aria-hidden="true"[\s\S]*?id="f-hp"[^>]*tabindex="-1"/i.test(form)) ko(R7, contact, 'champ anti-spam visible ou accessible au clavier');
}
// 7c. Navigation : toute page indexable est atteignable en suivant les liens <a href> depuis /fr/ (aucune page orpheline).
const vu = new Set<string>(['/fr/']), file: string[] = ['/fr/'];
while (file.length) {
  const u = file.shift()!;
  const p = pages.get(u); if (!p) continue;
  for (const m of p.body.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)) {
    let h = decode(m[1]!);
    if (h.startsWith(SITE)) h = h.slice(SITE.length);
    if (!h.startsWith('/') || h.startsWith('//')) continue;
    h = h.split('#')[0]!.split('?')[0]!;
    if (pages.has(h) && !vu.has(h)) { vu.add(h); file.push(h); }
  }
}
for (const p of pages.values()) if (!p.noindex && p.url !== REDIRECT && !vu.has(p.url)) ko(R7, p.url, 'page orpheline : aucun lien depuis la navigation (/fr/ et suivantes)');
// 7d. Mentions interdites (motifs de FORBIDDEN_PATTERNS ou ../.env.forbidden, une expression par ligne) et jetons bruts.
const fichierMotifs = join(import.meta.dirname, '..', '..', '.env.forbidden');
// Un motif préfixé « legal: » (raison sociale de l'éditrice) est admis dans le texte des seules pages légales
// (mentions légales, confidentialité, cookies), jamais dans leur <head> (title, description, OG) ni leur JSON-LD ;
// partout ailleurs il est interdit comme les autres (même règle que scripts/check-forbidden.sh).
const motifs = (process.env.FORBIDDEN_PATTERNS ?? (existsSync(fichierMotifs) ? readFileSync(fichierMotifs, 'utf8') : ''))
  .split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
  .map((l) => (l.startsWith('legal:') ? { re: l.slice(6), legal: true } : { re: l, legal: false }));
// Ancienne identité (fiduciaire « partenaire », éditrice précédente) : interdite sur toutes les pages, dans toutes les langues.
const ANCIENNE_IDENTITE = /fiduciaires? partenaires?|partner (?:fiduciary|firm|trust company)|Partner-?Treuhand|fiduciarias? asociadas?|fiduci[aá]rias? parceiras?|West ?Bay|CHE-107\.892\.984/i;
for (const p of pages.values()) {
  const legale = cheminsLegaux.has(p.url);
  for (const m of motifs) {
    let re: RegExp; try { re = new RegExp(m.re, 'i'); } catch { continue; }
    const cible = m.legal && legale ? p.head + JSON.stringify(p.ld) : p.html;
    if (re.test(cible)) ko(R7, p.url, m.legal && legale ? 'mention réservée aux pages légales dans <head> ou JSON-LD' : 'mention interdite (motif confidentiel)');
  }
  if (ANCIENNE_IDENTITE.test(p.html)) ko(R7, p.url, `ancienne identité : « ${ANCIENNE_IDENTITE.exec(p.html)![0]} »`);
  if (/\{\{(?:tarif|fact):/.test(p.html)) ko(R7, p.url, 'jeton {{…}} non résolu dans le HTML');
}
/* Revues du 22.12 : identifiant interne du registre (fait ou tarif) visible dans le texte d'une page
   (« voir is.tou_delai_non_resident »). Contrôlé sur le texte visible du <body>, sans scripts ni attributs. */
{
  const reg = JSON.parse(readFileSync(join(import.meta.dirname, '../src/data/facts.json'), 'utf8')) as { faits: { id: string }[] };
  const tar = JSON.parse(readFileSync(join(import.meta.dirname, '../src/data/tarifs.json'), 'utf8')) as { tarifs?: { id: string }[] };
  const ids = [...reg.faits.map((f) => f.id), ...(tar.tarifs ?? []).map((t) => t.id)].filter((i) => /[._]/.test(i) && /_/.test(i));
  const echap = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const reId = new RegExp(`(?<![\\w/.-])(?:${ids.map(echap).join('|')})(?![\\w-])`);
  for (const p of pages.values()) {
    const vis = p.body.replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ');
    const m = reId.exec(vis);
    if (m) ko(R7, p.url, `identifiant interne du registre visible : « ${m[0]} »`);
  }
}

/* Parcours de demande et accessibilité (revue du 23.12) : l'action d'en-tête garde la prestation d'une page de
   prestation, renvoie au formulaire sur la page de contact ; les tableaux de contenu ont des en-têtes de ligne et une
   région nommée ; le JSON-LD Service nomme des cantons, jamais seulement le pays. */
for (const p of pages.values()) {
  const cta = /<a\b[^>]*class="btn btn--sm head-cta"[^>]*href="([^"]*)"/.exec(p.body)?.[1];
  type Ld = { '@type'?: string; '@graph'?: Ld[]; areaServed?: { '@type'?: string } | { '@type'?: string }[] };
  const service = (p.ld as Ld[]).flatMap((x) => x?.['@graph'] ?? [x]).find((x) => x?.['@type'] === 'Service');
  if (service) {
    if (!cta || !/\?prestation=[a-z-]+$/.test(cta)) ko(R7, p.url, `action d'en-tête sans prestation : ${cta}`);
    const zones = [service.areaServed].flat().filter((z): z is { '@type'?: string } => !!z);
    if (!zones.length || zones.some((z) => z['@type'] !== 'AdministrativeArea')) ko(R7, p.url, 'JSON-LD Service : areaServed doit nommer des cantons');
    /* Prix réservés aux clients (TVA, domiciliation) : la condition accompagne l'offre (revue du 23.12). */
    const offres = (service as { offers?: { description?: string; name?: string; price?: number } | { description?: string; name?: string; price?: number }[] }).offers;
    const offre = Array.isArray(offres) ? undefined : offres;
    /* Création (passe 10, défaut U) : deux offres nommées, Sàrl et SA, chacune avec son prix et sa condition. */
    if (LOCALES.some((l) => (['service-creation-entreprise', 'service-startups'] as const).some((id) => hasLocale(id, l) && hrefFor(id, l) === p.url))) {
      const prix = Array.isArray(offres) ? offres.map((o) => o.price) : [];
      if (!Array.isArray(offres) || offres.length !== 2 || offres.some((o) => !o.name || !o.description)
        || prix[0] !== montant('creation.sarl') || prix[1] !== montant('creation.sa'))
        ko(R7, p.url, `JSON-LD création : deux offres nommées Sàrl et SA attendues (${JSON.stringify(offres)?.slice(0, 120)})`);
    }
    for (const l of LOCALES) {
      const ui = loadNamespace(l, 'ui') as { price: Record<string, string> };
      /* Passe 11 : la condition de la carte prix, puis les restrictions du forfait (mêmes textes que la grille). */
      for (const [id, cle] of [['service-tva', 'cond_tva'], ['service-domiciliation', 'cond_domiciliation']] as const)
        if (hasLocale(id, l) && hrefFor(id, l) === p.url && offre?.description !== ui.price[cle] + ' ' + restrictionsTarif(l, TARIF_RESTREINT[id]!))
          ko(R7, p.url, `JSON-LD Offer : condition du prix ou restrictions absentes ou différentes de la carte prix (${offre?.description})`);
      for (const [id, tarifId] of Object.entries(TARIF_RESTREINT))
        if (hasLocale(id as (typeof SERVICE_IDS)[number], l) && hrefFor(id as (typeof SERVICE_IDS)[number], l) === p.url && !offre?.description?.endsWith(restrictionsTarif(l, tarifId)!))
          ko(R7, p.url, `JSON-LD Offer : restrictions du forfait ${tarifId} absentes (${offre?.description})`);
    }
    /* Revues du 24.12 : inLanguage hors des types de Service, porté par la WebPage liée. */
    const page = (service as { mainEntityOfPage?: { '@type'?: string; inLanguage?: string } }).mainEntityOfPage;
    if ('inLanguage' in service) ko(R7, p.url, 'JSON-LD Service : inLanguage sur le Service');
    if (page?.['@type'] !== 'WebPage' || page.inLanguage !== HREFLANG[langueDe(p.url)!]) ko(R7, p.url, 'JSON-LD Service : WebPage sans inLanguage de la page');

  }
  /* Guides : og:type article (passe 10, défaut V) ; les autres pages restent « website ». */
  const ogType = p.metas.find((m) => (m as Record<string, string>).property === 'og:type') as Record<string, string> | undefined;
  const guide = LOCALES.some((l) => GUIDE_IDS.some((id) => hasLocale(id, l) && hrefFor(id, l) === p.url));
  if (ogType && ogType.content !== (guide ? 'article' : 'website')) ko(R7, p.url, `og:type ${ogType.content}, attendu ${guide ? 'article' : 'website'}`);
  if (/id="formulaire"/.test(p.body) && cta !== '#formulaire') ko(R7, p.url, `action d'en-tête de la page de contact : ${cta}, attendu #formulaire`);
  /* Revue Codex rev21 : tout tableau du contenu principal porte un nom accessible (grille des tarifs comprise). */
  /* Écrans fictifs (figure.shot dont le contenu est une image nommée ou masqué) : tableaux hors de l'arbre d'accessibilité. */
  const horsImages = (p.body.split('<main')[1] ?? '').replace(/<figure class="shot[^"]*">[\s\S]*?<\/figure>/g, (f) => (/role="img"|aria-hidden="true"/.test(f) ? '' : f));
  for (const tb of horsImages.matchAll(/<table\b([^>]*)>([\s\S]*?)<\/table>/g))
    if (!/aria-label="[^"]+"|aria-labelledby="[^"]+"/.test(tb[1]!) && !/^\s*<caption\b/.test(tb[2]!)) ko(R7, p.url, 'tableau sans nom accessible (hors contenu Markdown)');
  for (const t of p.body.matchAll(/<div class="table-scroll"([^>]*)>([\s\S]*?)<\/table>/g)) {
    if (!/aria-label="[^"]+"/.test(t[1]!)) ko(R7, p.url, 'tableau : région sans nom');
    /* Revue Codex de la passe 10 : le tableau lui-même porte un nom accessible, pas seulement sa région. */
    if (!/^\s*<table\b[^>]*aria-label="[^"]+"/.test(t[2]!)) ko(R7, p.url, 'tableau sans nom accessible');
    const corps = /<tbody>([\s\S]*?)<\/tbody>/.exec(t[2]!)?.[1] ?? '';
    if (/<tr>\s*<td/.test(corps)) ko(R7, p.url, 'tableau : ligne sans en-tête de ligne (th scope="row")');
  }
}

/* Grille : chaque groupe de prestation mène à sa page (titre de groupe ou libellé de ligne unique, revue du 23.12). */
for (const l of LOCALES) {
  const tarifs = pages.get(hrefFor('tarifs', l));
  if (!tarifs) continue;
  /* Passe 11 : un titre de groupe par famille, même à une ligne ; chaque ligne sous le groupe de sa famille
     (domiciliation et ouverture de dossier ne sont jamais sous la création d'entreprise). */
  const uiT = (loadNamespace(l, 'ui') as { tarifs: Record<string, string> }).tarifs;
  const groupes = [...tarifs.body.matchAll(/<tbody id="g-([a-z-]+)">([\s\S]*?)<\/tbody>/g)];
  if (groupes.length !== new Set(TARIFS.map((x) => x.service)).size) ko(R7, hrefFor('tarifs', l), `grille : ${groupes.length} groupes`);
  for (const g of groupes) {
    const titres = [...g[2]!.matchAll(/<tr class="grp"><th scope="rowgroup" colSpan="3">([\s\S]*?)<\/th><\/tr>/gi)];
    if (titres.length !== 1 || norm(decode(titres[0]![1]!.replace(/<[^>]+>/g, ''))) !== norm(uiT[`caption-${g[1]}`] ?? '\u0000'))
      ko(R7, hrefFor('tarifs', l), `groupe ${g[1]} : titre de groupe absent, multiple ou incorrect`);
    if (titres[0] && !/^<span role="heading" aria-level="2">/.test(titres[0][1]!)) ko(R7, hrefFor('tarifs', l), `groupe ${g[1]} : titre non navigable (rôle heading)`);
    if (!/^\s*<tr class="grp">/.test(g[2]!)) ko(R7, hrefFor('tarifs', l), `groupe ${g[1]} : ligne avant le titre`);
    for (const r of g[2]!.matchAll(/<tr data-tarif="([^"]+)">/g))
      if (TARIFS.find((x) => x.id === r[1])?.service !== g[1]) ko(R7, hrefFor('tarifs', l), `${r[1]} rangé sous le groupe ${g[1]}`);
  }
  const creation = groupes.find((g) => g[1] === 'creation-entreprise')?.[2] ?? '';
  if (/data-tarif="(?:domiciliation|ouverture)\./.test(creation)) ko(R7, hrefFor('tarifs', l), 'domiciliation ou ouverture sous la création d’entreprise');
  /* Passe 13 : la cellule porte les restrictions sans les conditions de dépassement, publiées une seule fois dessous,
     repliées (contrôle « conditions de dépassement » plus haut) ; impôt à la source compris. */
  for (const id of ['comptabilite.suivi_simple', 'salaires.par_collaborateur', 'salaires.impot_source', 'tva.decomptes']) {
    const ligne = new RegExp(`<tr data-tarif="${id.replace('.', '\\.')}">([\\s\\S]*?)<\\/tr>`).exec(tarifs.body)?.[1] ?? '';
    if (!norm(decode(ligne.replace(/<[^>]+>/g, ''))).includes(norm(typo(l, restrictionsTarif(l, id, false)!))))
      ko(R7, hrefFor('tarifs', l), `${id} : restrictions du forfait absentes de la grille`);
  }
  for (const g of tarifs.body.matchAll(/<tbody id="g-([a-z-]+)">([\s\S]*?)<\/tbody>/g)) {
    const id = `service-${g[1]}`;
    if (!(SERVICE_IDS as readonly string[]).includes(id) || !hasLocale(id as (typeof SERVICE_IDS)[number], l)) continue;
    if (!g[2]!.includes(`href="${hrefFor(id as (typeof SERVICE_IDS)[number], l)}"`)) ko(R7, hrefFor('tarifs', l), `groupe ${g[1]} sans lien vers sa prestation`);
  }
}

/* Open Graph : toute page de langue (noindex compris) porte og:url (absolu, égal à son URL) et og:locale (revue du 23.12 : calculateurs). */
for (const p of pages.values()) {
  if (p.url === REDIRECT || !langueDe(p.url)) continue;
  const og = (k: string) => p.metas.find((m) => m.property === k)?.content;
  if (og('og:url') !== SITE + p.url) ko(R7, p.url, `og:url absent ou faux : ${og('og:url')}`);
  if (og('og:locale') !== OG_LOCALE[langueDe(p.url)!]) ko(R7, p.url, `og:locale ${og('og:locale')}, attendu ${OG_LOCALE[langueDe(p.url)!]}`);
  if (!/\/og\/og-[a-z]{2}\.png$/.test(og('og:image') ?? '')) ko(R7, p.url, 'og:image absente');
}

/* Ouverture de dossier (DECISIONS 23.12) : ni sur une carte prix ni dans aucun JSON-LD, libellé localisé ou montant
   (revue du 23.12 : le contrôle ne portait que sur Service.offers, avec une liste de mots incomplète). */
{
  const montantOuverture = 'CHF\u00a0' + chf(montant('ouverture.dossier'));
  for (const p of pages.values()) {
    const l = langueDe(p.url);
    if (!l) continue;
    const ui = loadNamespace(l, 'ui') as { tarifs: Record<string, string> };
    const libelle = typo(l, ui.tarifs[libelles['ouverture.dossier']!]!);
    const nu = (x: string) => norm(decode(x.replace(/<[^>]+>/g, ' ')));
    for (const carte of p.body.matchAll(/<aside class="price-block"[\s\S]*?<\/aside>/g))
      if (nu(carte[0]).includes(norm(libelle)) || nu(carte[0]).includes(norm(montantOuverture))) ko(R7, p.url, 'carte prix : ouverture de dossier');
    /* Parcours récursif, libellés sans casse ni accents, et tout prix égal au montant de l'ouverture
       (revue du 23.12 : un addOn « Frais d'ouverture de dossier » à 500 passait). */
    const plat = (x: string) => norm(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, "'").toLowerCase();
    const cle = plat(ui.tarifs[libelles['ouverture.dossier']!]!);
    const prixOuverture = montant('ouverture.dossier');
    const fuite = (v: unknown): boolean => {
      if (typeof v === 'string') return plat(v).includes(cle);
      if (Array.isArray(v)) return v.some(fuite);
      if (v && typeof v === 'object') return Object.entries(v).some(([k, x]) =>
        ((k === 'price' || k === 'minPrice' || k === 'maxPrice') && Number(x) === prixOuverture) || fuite(x));
      return false;
    };
    if (fuite(p.ld)) ko(R7, p.url, 'JSON-LD : ouverture de dossier');
    /* Témoins négatifs : le contrôle doit attraper une fuite déguisée (casse, imbrication, prix seul). */
    if (!fuite({ offers: [{ addOn: { name: 'Frais : ' + ui.tarifs[libelles['ouverture.dossier']!]!.toUpperCase() } }] }) || !fuite({ a: [{ price: String(prixOuverture) }] }))
      ko(R7, p.url, 'contrôle JSON-LD de l’ouverture inopérant');
  }
}

/* Ouverture de dossier hors de /llms.txt (DECISIONS 23.12 ; revue codex du 24.12 : la grille machine la publiait). */
if (existsSync(llms)) {
  const s = norm(readFileSync(llms, 'utf8')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const ouv = 'chf ' + chf(montant('ouverture.dossier')).replaceAll('\u00a0', ' ');
  for (const l of LOCALES) {
    const ui = loadNamespace(l, 'ui') as { tarifs: Record<string, string> };
    const cle = norm(ui.tarifs[libelles['ouverture.dossier']!]!).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (s.includes(cle)) ko(R5, '/llms.txt', `ouverture de dossier publiée (${l})`);
  }
  /* Montant seul, pas un nombre plus long qui commence pareil (seuil de « CHF 500 000 » du guide comptable). */
  /* Supplément par tranche des restrictions de la comptabilité (même montant, autre prix) retiré avant le contrôle (passe 12). */
  const sansTranche = LOCALES.reduce((x, l) => x.split(norm(typo(l, restrictionsTarif(l, 'comptabilite.suivi_simple')!)).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()).join(''), s);
  if (new RegExp(ouv.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "(?![\\d'’]| \\d)").test(sansTranche.replace(/[\u00a0\u202f]/g, ' '))) ko(R5, '/llms.txt', 'montant de l’ouverture de dossier publié');
}

/* Guide Sàrl : intertitres reformulés (Sam, 23.12), anciens identifiants conservés pour les liens entrants et favoris. */
for (const [l, ids] of [
  ['fr', ['preparation-des-statuts', 'liberation-du-capital-et-apports-en-nature', 'acte-authentique-devant-notaire', 'inscription-au-registre-du-commerce-de-geneve']],
  ['en', ['preparation-of-the-articles', 'payment-of-capital-and-contributions-in-kind', 'public-deed-before-a-notary', 'registration-in-the-geneva-commercial-register']],
  ['de', ['ausarbeitung-der-statuten', 'liberierung-des-kapitals-und-sacheinlagen', 'offentliche-urkunde-vor-dem-notar', 'eintragung-ins-handelsregister-genf']],
] as const) {
  const url = hrefFor('guide-creer-sarl-geneve', l), body = pages.get(url)?.body ?? '';
  for (const id of ids) if (!body.includes(`<h2 id="${id}">`)) ko(R7, url, `ancre #${id} perdue`);
}

/* Passe 13 (revue Codex n° 29) : sans JavaScript, sous 1100 px, le sélecteur de langue est masqué ; la navigation de
   secours porte un lien par langue. */
for (const [url, p] of [...pages].filter(([u]) => langueDe(u))) {
  const ns = [...p.html.slice(p.html.search(/<body[\s>]/)).matchAll(/<noscript>([\s\S]*?)<\/noscript>/g)].map((m) => m[1]).join(' ');
  for (const l of LOCALES) {
    const a = new RegExp(`<a [^>]*hreflang="${HREFLANG[l]}"[^>]*>([\\s\\S]*?)<\\/a>`, 'i').exec(ns);
    if (!a) { ko(R7, url, `navigation sans JavaScript : langue ${l} absente`); continue; }
    /* Revue Codex n° 30 : un lien vers l'accueil d'une langue (page non traduite) le dit, comme le sélecteur de bureau. */
    const href = /href="([^"]*)"/.exec(a[0])?.[1];
    if (l !== langueDe(url) && href === `/${l}/` && !url.match(/^\/[a-z]{2}\/$/) && !/class="lang-acc"/.test(a[1]!)) ko(R7, url, `navigation sans JavaScript : renvoi à l'accueil ${l} non signalé`);
  }
}

/* Passe 13 : un seul libellé pour l'estimateur sur les boutons et liens d'action (classes btn et more) de toutes les
   pages, son nom ; le bouton de la carte prix des salaires présélectionne les salaires. */
for (const l of LOCALES) {
  const outil = hrefFor('outil-estimation-honoraires', l);
  const nom = norm(typo(l, (loadNamespace(l, 'ui') as { tools: Record<string, string> }).tools['outil-estimation-honoraires']!));
  for (const p of pages.values()) {
    if (langueDe(p.url) !== l || p.url === outil) continue;
    for (const m of p.body.matchAll(/<a class="(?:btn|more)[^"]*" href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g))
      if (m[1]!.split(/[?#]/)[0] === outil && texte(m[2]!) !== nom) ko(R7, p.url, `lien vers l’estimateur libellé « ${texte(m[2]!)} » au lieu de « ${nom} »`);
  }
  if (hasLocale('service-salaires', l)) {
    const url = hrefFor('service-salaires', l), bloc = pages.get(url)?.body.split('class="price-block"')[1]?.split('</aside>')[0] ?? '';
    if (!bloc.includes(`href="${outil}?prestation=salaires"`)) ko(R7, url, 'carte prix : estimateur sans présélection des salaires');
  }
}

/* Offres des guides (notation du 25.12) : dans le guide Sàrl, un seul bloc d'offre, juste après le tableau des frais
   officiels (dans la même section, après son tableau), au prix publié de la Sàrl, avec le bouton vers le formulaire et
   la prestation choisie ; le sommaire des guides se termine par un bloc de demande. */
for (const l of LOCALES) {
  if (hasLocale('guide-creer-sarl-geneve', l)) {
    const url = hrefFor('guide-creer-sarl-geneve', l), body = pages.get(url)?.body ?? '';
    const blocs = body.split('class="offre-guide"');
    if (blocs.length !== 2) ko(R7, url, `${blocs.length - 1} bloc(s) d’offre au lieu de 1`);
    else {
      const avant = blocs[0]!, offre = blocs[1]!.split('</aside>')[0]!;
      const section = avant.slice(avant.lastIndexOf('<h2'));
      if (!section.includes('<table')) ko(R7, url, 'bloc d’offre hors de la section du tableau des frais');
      if (!texte(offre).includes(`CHF ${chf(montant('creation.sarl'))}`)) ko(R7, url, 'bloc d’offre sans le prix publié de la Sàrl');
      if (!offre.includes(`href="${hrefFor('contact', l)}?prestation=creation-entreprise"`)) ko(R7, url, 'bloc d’offre sans bouton vers le formulaire');
    }
  }
  if (hasLocale('guides', l)) {
    const url = hrefFor('guides', l), body = pages.get(url)?.body ?? '';
    if (!new RegExp(`<section class="[^"]*\\bcta\\b[^"]*">[\\s\\S]*?href="${hrefFor('contact', l)}"`).test(body)) ko(R7, url, 'sommaire des guides sans bloc de demande');
  }
}

/* Factures fictives de l'espace client (notation du 25.12 : comptes annuels facturés à part alors que le forfait les
   comprend, montants hors grille). Chaque ligne porte le libellé d'un tarif de la grille, son montant vaut un multiple
   entier de ce tarif, TVA au taux normal comprise et arrondie à 5 centimes ; le solde ouvert affiché est la somme des
   factures ouvertes. */
{
  const ttc = (ht: number) => Math.round(ht * (1 + TVA.taux_normal / 100) * (100 / TVA.arrondi_centimes)) / (100 / TVA.arrondi_centimes);
  const nombre = (s: string) => Number(s.replace(/[’'\s ]/g, ''));
  for (const l of LOCALES) {
    if (!hasLocale('espace-client', l)) continue;
    const url = hrefFor('espace-client', l), body = pages.get(url)?.body ?? '';
    const bloc = body.split('id="factures"')[1]?.split('</article>')[0] ?? '';
    const lignes = [...(bloc.split('<tbody>')[1]?.split('</tbody>')[0] ?? '').matchAll(/<tr\b[\s\S]*?<\/tr>/g)].map((m) => [...m[0].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((c) => c[1]!));
    if (lignes.length < 3) { ko(R7, url, `factures fictives introuvables (${lignes.length} ligne(s))`); continue; }
    const ui = (loadNamespace(l, 'ui') as { tarifs: Record<string, string> }).tarifs;
    let ouvert = 0;
    for (const [lib = '', total = '', reste = ''] of lignes) {
      if (!/class="bdg/.test(reste)) ouvert += nombre(texte(reste));
      const libelle = texte(lib.split('<span')[0]!).split(' · ').slice(1).join(' · ');
      const id = Object.keys(libelles).filter((k) => libelle.startsWith(norm(typo(l, ui[libelles[k]!]!)))).sort((a, b) => ui[libelles[b]!]!.length - ui[libelles[a]!]!.length)[0];
      if (!id) { ko(R7, url, `facture fictive hors grille : « ${libelle} »`); continue; }
      const m = nombre(texte(total));
      if (!Array.from({ length: 20 }, (_, k) => ttc((k + 1) * montant(id))).some((x) => Math.abs(x - m) < 0.001)) ko(R7, url, `facture « ${libelle} » : ${m} n’est pas un multiple du tarif ${id} TVA comprise`);
    }
    const kpi = /<div class="kpi">[\s\S]*?<b>([\s\S]*?)<\/b>/.exec(bloc)?.[1];
    if (!kpi || Math.abs(nombre(texte(kpi).replace(/^CHF/, '')) - ouvert) > 0.001) ko(R7, url, `solde ouvert « ${kpi && texte(kpi)} » différent de la somme des factures ouvertes (${ouvert.toFixed(2)})`);
  }
}

/* ---------- Modèles gratuits : hub, mention, téléchargement présent, base légale Fedlex ---------- */
{
  const AVIS: Record<string, string> = { fr: 'Modèle à adapter, ne constitue pas un conseil.', en: 'Template to adapt; not legal advice.', de: 'Vorlage zum Anpassen, keine Rechtsberatung.' };
  for (const l of ['fr', 'en', 'de'] as const) {
    const hub = pages.get(hrefFor('modeles', l))?.body ?? '';
    if (!hub) { ko(R7, hrefFor('modeles', l), 'sommaire des modèles absent'); continue; }
    for (const id of MODELE_IDS) {
      const url = hrefFor(id, l), body = pages.get(url)?.body ?? '';
      if (!body) { ko(R7, url, 'page de modèle absente'); continue; }
      if (!hub.includes(`href="${url}"`)) ko(R7, url, 'absent du sommaire des modèles');
      if (!texte(body).includes(AVIS[l]!)) ko(R7, url, 'mention « à adapter, pas un conseil » absente');
      const dl = new RegExp(`href="(/modeles/${l}/[a-z0-9-]+\\.docx)"`).exec(body)?.[1];
      if (!dl) ko(R7, url, 'lien de téléchargement .docx absent');
      else if (!existsSync(join(OUT, dl))) ko(R7, url, `fichier ${dl} absent de la sortie`);
      if (!/href="https:\/\/www\.fedlex\.admin\.ch\/eli\/cc\/[^"]+#art_[0-9a-z_]+"/.test(body)) ko(R7, url, 'aucun article lié à Fedlex');
      if (!body.includes(`href="${hrefFor('modeles', l)}"`)) ko(R7, url, 'fil d’Ariane sans le sommaire des modèles');
    }
  }
}

/* ---------- Bilan ---------- */
const ms = Math.round(performance.now() - t0);
const total = [...echecs.values()].reduce((a, l) => a + l.length, 0);
for (const r of [R1, R2, R3, R4, R5, R6, R7]) {
  const l = echecs.get(r) ?? [];
  console.log(`${l.length ? 'ÉCHEC' : 'OK   '} ${r}${l.length ? ` (${l.length})` : ''}`);
  for (const m of l) console.log('  - ' + m);
}
console.log(`${pages.size} pages, ${nbQuestions} questions FAQ, ${locs.length} URL du sitemap contrôlées en ${ms} ms : ${total ? `${total} échec(s)` : 'tout est conforme'}`);
process.exit(total ? 1 : 0);
