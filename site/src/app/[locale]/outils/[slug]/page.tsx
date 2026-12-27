import "@/components/outils/outils.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CoutCreation } from "@/components/outils/cout-creation";
import { ChargesSociales } from "@/components/outils/charges-sociales";
import { CoutEmployeur } from "@/components/outils/cout-employeur";
import { ANNEE_COUT, EXEMPLE_AGE, exemples } from "@/lib/outils/cout-employeur";
import { bornesAge, LPP_PART_MIN } from "@/lib/outils/charges-sociales";
import { formatChf } from "@/lib/outils/format";
import { pct } from "@/components/outils/saisie";
import { remplir } from "@/lib/outils/messages";
import { abs } from "@/lib/site";
import { EstimationHonoraires } from "@/components/outils/estimation-honoraires";
import { restrictionsTarif } from "@/lib/jsonld-pages";
import { Sources } from "@/components/outils/sources";
import { creationFacts, CREATION_REFERENCES } from "@/data/facts/creation-2026";
import { anneeSocialePour, faitsSociaux, faitsSociauxTousAns, social } from "@/data/facts/social";
import { dateDeReference } from "@/lib/periodes";
import { loadAll, type ContentItem } from "@/lib/content";
import { loadNamespace } from "@/lib/i18n";
import { pageMetadata } from "@/lib/page-meta";
import type { OutilsMessages } from "@/lib/outils/messages";
import { isLocale, type Locale } from "@/lib/site";
import { JsonLd } from "@/components/json-ld";
import { webApplicationLd } from "@/lib/jsonld-pages";
import { capitalCreation } from "@/components/site/labels";
import { Breadcrumb } from "@/components/site/blocks";
import { Shell } from "@/components/site/shell";
import { getT } from "@/lib/i18n";
import { hrefFor, type RouteId } from "@/lib/routes";
import { typo } from "@/lib/typo";

/* Outils interactifs : /<langue>/outils/<slug>/. Chaque outil = un contenu content/<langue>/<id>.md (texte d'introduction,
   métadonnées, slug « outils/<slug> ») + un composant client. Un contenu outil dont le slug ne commence pas par
   « outils/ » ou dont l'id n'a pas de composant fait échouer le build. */
const OUTILS = ["outil-estimation-honoraires", "outil-charges-sociales", "outil-cout-employeur", "outil-cout-creation-societe"] as const;
type OutilContenu = (typeof OUTILS)[number];
const PREFIXE = "outils/";

export const dynamicParams = false;

function outilsDe(locale: Locale): ContentItem[] {
  const items = loadAll().filter((i) => i.locale === locale && (OUTILS as readonly string[]).includes(i.id));
  for (const i of items) if (!i.slug.startsWith(PREFIXE) || i.slug.split("/").length !== 2) throw new Error(`${i.file} : slug d'outil attendu « ${PREFIXE}<slug> »`);
  return items;
}

export function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return [];
  return outilsDe(params.locale).map((i) => ({ slug: i.slug.slice(PREFIXE.length) }));
}

type Props = { params: Promise<{ locale: string; slug: string }> };

async function itemFor(params: Props["params"]) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const item = outilsDe(locale).find((i) => i.slug === `${PREFIXE}${slug}`);
  if (!item) notFound();
  return item;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  /* Open Graph complet (url, locale, image) comme les autres pages (revue du 23.12). */
  return pageMetadata(await itemFor(params));
}

export default async function OutilPage({ params }: Props) {
  const item = await itemFor(params);
  const locale = item.locale;
  /* Textes des outils passés par la même typographie que le reste du site (nombres, espaces fines) avant d'être
     transmis aux composants client (critique design 2026-12-22). */
  const ty = (v: unknown): unknown => (typeof v === "string" ? typo(locale, v) : Array.isArray(v) ? v.map(ty) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ty(x)])) : v);
  const m = ty(loadNamespace(locale, "outils")) as OutilsMessages;
  const capital = ["sarl", "sa"] as const;
  const conditions = capital.map((forme) => typo(locale, capitalCreation(locale, forme))).join(" ");
  m.honoraires.hypothesesListe.creation = m.honoraires.hypothesesListe.creation.replace("{capital}", conditions);
  m.creation.forfaitNote = m.creation.forfaitNote.replace("{capital}", conditions);
  const contact = loadAll().find((i) => i.locale === locale && i.id === "contact")?.path ?? null;
  const id = item.id as OutilContenu;
  const t = getT(locale);
  /* Gabarit commun : cadre (Shell), fil d'Ariane, en-tête de page, contenu dans .wrap. */
  return (
    <Shell locale={locale} route={id as RouteId}>
      <main id="contenu">
        <JsonLd data={webApplicationLd(item)} />
        <Breadcrumb locale={locale} crumbs={[{ name: t("ui:home"), path: `/${locale}/` }, { name: t("ui:nav.outils"), path: hrefFor("outils", locale) }, { name: typo(locale, item.h1) }]} path={item.path} />
        <section className="phead phead--short" data-dock-sentinel>
          <div className="wrap grid"><div className="c-1-8"><h1 className="d-1">{typo(locale, item.h1)}</h1><p className="lede">{typo(locale, item.description)}</p>
            {/* Sans JavaScript, les champs restent modifiables mais les montants ne changent pas (revue du 23.12). */}
            <noscript><p className="nojs"><a href={hrefFor("tarifs", locale)}>{typo(locale, t("ui:nojsTool"))}</a></p></noscript></div></div>
        </section>
        <section className="sec sec--sm">
          <div className="wrap outil-wrap ph-no-capture">
            {id === "outil-estimation-honoraires" && <EstimationHonoraires reviewLabel={t("ui:reviewSummary")} locale={locale} m={{ commun: m.commun, honoraires: m.honoraires }} contact={contact} tarifs={hrefFor("tarifs", locale)}
              restrictions={["comptabilite.suivi_simple", "salaires.par_collaborateur", "tva.decomptes", "domiciliation.siege"].map((x) => restrictionsTarif(locale, x)!)} />}
            {id === "outil-charges-sociales" && (
              <>
                <ChargesSociales locale={locale} m={{ commun: m.commun, charges: m.charges }} contact={contact} anneeInitiale={anneeSocialePour(dateDeReference())} />
                <Sources faits={faitsSociauxTousAns()} locale={locale} titre={m.commun.sources} verifieLe={m.commun.verifieLe} />
              </>
            )}
            {id === "outil-cout-employeur" && (
              <>
                <CoutEmployeur locale={locale} m={{ commun: m.commun, charges: m.charges, cout: m.cout }} canonique={abs(item.path)} />
                <noscript><p className="nojs">{m.cout.nojs}</p></noscript>
                <ExemplesCout locale={locale} m={m} />
                <Sources faits={faitsSociaux(social(ANNEE_COUT))} locale={locale} titre={m.commun.sources} verifieLe={m.commun.verifieLe} />
              </>
            )}
            {id === "outil-cout-creation-societe" && (
              <>
                <CoutCreation locale={locale} m={{ commun: m.commun, creation: m.creation, honoraires: m.honoraires }} contact={contact} tarifs={hrefFor("tarifs", locale)} />
                <Sources faits={[...creationFacts(), ...CREATION_REFERENCES]} locale={locale} titre={m.commun.sources} verifieLe={m.commun.verifieLe} />
              </>
            )}
          </div>
        </section>
        {/* Outil d'abord (premier champ au premier écran sur mobile), explications ensuite (critique design 2026-12-22). */}
        {item.html.trim() && (
          <section className="sec sec--sm outil-texte">
            <div className="wrap read"><div className="prose" dangerouslySetInnerHTML={{ __html: typo(locale, item.html) }} /></div>
          </section>
        )}
      </main>
    </Shell>
  );
}

/* Tableau d'exemples du coût d'un premier salarié, calculé au build (aucun montant saisi) et lisible sans JavaScript :
   la partie citable de la page (ancre #exemples-2027). */
function ExemplesCout({ locale, m }: { locale: Locale; m: OutilsMessages }) {
  const c = m.charges, o = m.cout;
  const b = bornesAge(EXEMPLE_AGE, ANNEE_COUT);
  const age = remplir(c.ages[EXEMPLE_AGE], { min: String(b.min), max: b.max === null ? "" : String(b.max) });
  return (
    <div className="outil-table outil-exemples" role="region" tabIndex={0} aria-labelledby="exemples-2027">
      <table className="cotisations">
        <caption id="exemples-2027">{typo(locale, remplir(o.exemplesTitre, { annee: String(ANNEE_COUT) }))}</caption>
        <thead>
          <tr><th scope="col">{o.colCanton}</th><th scope="col">{o.colSalaire}</th><th scope="col">{o.colCharges}</th><th scope="col">{o.colPart}</th><th scope="col">{o.colCout}</th><th scope="col">{o.colMois}</th></tr>
        </thead>
        <tbody>
          {exemples().map((e) => (
            <tr key={`${e.canton}-${e.salaire}`}>
              <th scope="row">{c.cantons[e.canton]}</th>
              <td>{formatChf(locale, e.salaire)}</td>
              <td>{formatChf(locale, e.charges, 2)}</td>
              <td>{pct(locale, e.partPct)}</td>
              <td>{formatChf(locale, e.cout, 2)}</td>
              <td>{formatChf(locale, e.parMois, 2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="outil-aide">{typo(locale, remplir(o.exemplesNote, { age, lpp: pct(locale, LPP_PART_MIN) }))}</p>
    </div>
  );
}
