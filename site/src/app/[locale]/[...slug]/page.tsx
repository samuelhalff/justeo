import { Fragment } from "react";
import { EspaceClientPage, EspaceClientSommaire } from "@/components/site/espace-client";
import { MaquetteService } from "@/components/site/espace-client/maquettes";
import { ProseGraphiques } from "@/components/site/etude/graphiques";
import { datasetLd, datasetLdFormes, ETUDE_ID } from "@/lib/jsonld-etude";
import { FORMES_ID } from "@/lib/formes-juridiques";
import { Shell } from "@/components/site/shell";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { Breadcrumb, BudgetExample, condition, consigneOffre, Cta, Deadlines, delaiService, Faq, formatDate, Index, OffreGuide, PriceBlock, PRESTATION_GUIDE, Sources, TarifTables, Toc } from "@/components/site/blocks";
import { ContactForm } from "@/components/site/contact-form";
import { serviceName, toolName, uniteLabel } from "@/components/site/labels";
import { chf, prixService } from "@/lib/prix";
import { FONDATEURS_MAX, montant } from "@/lib/tarifs";
import { remplir } from "@/lib/outils/messages";
import { loadAll, type ContentItem } from "@/lib/content";
import { getT } from "@/lib/i18n";
import { articleLd, serviceLd, type Crumb } from "@/lib/jsonld-pages";
import { datasetLdCitable, GLOSSAIRE_ID, glossaireLd, PAGES_DONNEES } from "@/lib/jsonld-citables";
import { pageMetadata } from "@/lib/page-meta";
import { GUIDE_IDS, hrefFor, MODELE_IDS, isRouteId, ROUTES, SERVICE_IDS, slugFor, type PageType, type RouteId } from "@/lib/routes";
import { isLocale, type Locale } from "@/lib/site";
import { articleHtml, chiffresCles, guideHtml, typo } from "@/lib/typo";
import { createHash } from "node:crypto";

/* Version du texte de consentement accepté avec chaque demande (revue Codex M5) : langue, date de modification de la
   politique de confidentialité de cette langue et empreinte des textes de consentement affichés (case, lien vers la
   politique, mention d'information). Change dès que l'un d'eux change (contre-revue Codex M5). */
function versionConsentement(locale: Locale, libelle: string): string {
  const politique = loadAll().find((x) => x.locale === locale && x.id === "confidentialite");
  if (!politique) throw new Error(`politique de confidentialité absente (${locale}) : version du consentement impossible`);
  return `${locale}-${politique.dateModified}-${createHash("sha256").update(libelle).digest("hex").slice(0, 8)}`;
}

/* Toutes les pages de contenu hors accueil et outils : /<langue>/<slug…>/, slug et gabarit donnés par la carte de
   routage (src/lib/routes.ts). Un contenu sans entrée dans la carte, ou dont le slug diffère de la carte, fait échouer
   le build. Les outils (/<langue>/outils/…) ont leurs propres routes (app/[locale]/outils/). */
export const dynamicParams = false;

const EXCLUS: PageType[] = ["accueil", "outil", "hub-outils"];

function pagesDe(locale: Locale): (ContentItem & { rid: RouteId })[] {
  const out: (ContentItem & { rid: RouteId })[] = [];
  for (const i of loadAll().filter((x) => x.locale === locale)) {
    if (!isRouteId(i.id)) throw new Error(`${i.file} : id « ${i.id} » absent de la carte de routage (src/lib/routes.ts)`);
    const attendu = slugFor(i.id, locale);
    if (attendu === undefined) throw new Error(`${i.file} : langue ${locale} non prévue pour « ${i.id} » dans src/lib/routes.ts`);
    if (attendu !== i.slug) throw new Error(`${i.file} : slug « ${i.slug} » ≠ carte de routage « ${attendu} »`);
    if (!EXCLUS.includes(ROUTES[i.id].type)) out.push({ ...i, rid: i.id });
  }
  return out;
}

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return [];
  return pagesDe(params.locale).map((i) => ({ slug: i.slug.split("/") }));
}

type Props = { params: Promise<{ locale: string; slug: string[] }> };

async function itemFor(params: Props["params"]) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const item = pagesDe(locale).find((i) => i.slug === slug.join("/"));
  if (!item) notFound();
  return item;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return pageMetadata(await itemFor(params));
}

function crumbsFor(item: ContentItem & { rid: RouteId }, locale: Locale): Crumb[] {
  const t = getT(locale);
  const c: Crumb[] = [{ name: t("ui:home"), path: `/${locale}/` }];
  const type = ROUTES[item.rid].type;
  if (type === "service") c.push({ name: t("ui:nav.services"), path: hrefFor("services", locale) });
  if (type === "guide") c.push({ name: t("ui:nav.guides"), path: hrefFor("guides", locale) });
  if (type === "modele") c.push({ name: t("ui:nav.modeles"), path: hrefFor("modeles", locale) });
  c.push({ name: type === "service" ? serviceName(locale, item.rid) : typo(locale, item.h1) });
  return c;
}

const Prose = ({ locale, html }: { locale: Locale; html: string }) =>
  html.trim() ? <div className="prose" dangerouslySetInnerHTML={{ __html: articleHtml(locale, html) }} /> : null;

export default async function ContentPage({ params }: Props) {
  const item = await itemFor(params);
  const locale = item.locale;
  const t = getT(locale);
  const type = ROUTES[item.rid].type;
  const crumbs = crumbsFor(item, locale);
  const h1 = typo(locale, item.h1);
  const lede = typo(locale, item.description);
  /* Sentinelle de la pastille flottante : l'en-tête, sauf s'il a un encadré ou si un bloc prix suit (services). */
  const head = (wide: boolean, aside?: React.ReactNode, short = false, sentinel = !aside, extra?: React.ReactNode) => (
    <section className={short ? "phead phead--short" : "phead"} {...(sentinel ? { "data-dock-sentinel": "" } : {})}>
      <div className="wrap grid">
        <div className={wide ? "c-1-8" : "c-1-7"}>
          <h1 className="d-1">{h1}</h1>
          <p className="lede">{lede}</p>
          {extra}
          {(type === "guide" || type === "modele") && <p className="updated">{t("ui:page.updated")} <time dateTime={item.dateModified}>{formatDate(locale, item.dateModified)}</time></p>}
        </div>
        {aside}
      </div>
    </section>
  );
  /* Guides : sommaire des H2 (repliable sur mobile, colonne collante sur bureau). Services : bloc prix collant à droite
     sur bureau, juste après l'en-tête sur mobile (revues du 22.12 : colonne droite vide à 1440 px). */
  const g = type === "guide" ? sommaire(item.html) : { html: item.html, toc: [] as { id: string; text: string }[] };
  const tocList = g.toc.length > 2 ? <ol>{g.toc.map((x) => <li key={x.id}><a href={`#${x.id}`}>{typo(locale, x.text)}</a></li>)}</ol> : null;
  const guideTool = item.rid === "guide-premier-employe" ? "outil-charges-sociales"
    : item.rid === "guide-creer-sarl-geneve" ? "outil-cout-creation-societe"
    : item.rid === "guide-obligations-comptables-pme" || item.rid === "guide-tva-immatriculation" ? "outil-estimation-honoraires" : null;
  const intro = type === "guide" ? g.html.split("<h2", 1)[0]! : "";
  const summary = chiffresCles(intro);
  const reading = (
    <section className="sec">
      <div className="wrap read">
        {tocList && <details className="gtoc-m" id="sommaire-m"><summary>{t("ui:page.inGuide")} ({g.toc.length})</summary>{tocList}</details>}
        {(intro || guideTool) && <div className="guide-summary">
          {summary !== intro && <h2 className="d-3">{t("ui:keyFigures")}</h2>}
          <Prose locale={locale} html={summary} />
          {guideTool && <a className="more" href={hrefFor(guideTool, locale) + (PRESTATION_GUIDE[item.rid] ? `?prestation=${PRESTATION_GUIDE[item.rid]}` : "")}>{toolName(locale, guideTool).name}</a>}
        </div>}
        {tocList && <nav className="rail gtoc" aria-label={t("ui:page.inGuide")}><p className="gtoc-t">{t("ui:page.inGuide")}</p>{tocList}</nav>}
        {/* Sources repliées en fin d'article, sur mobile comme sur bureau (audit mobile 22.12 n° 5). */}
        {/* Études chiffrées : graphiques et encadré aux emplacements {{graphique:…}} / {{encadre:…}} (sinon prose seule). */}
        {type === "guide"
          ? <ProseGraphiques locale={locale} html={g.html.slice(intro.length)} rendre={(h) => guideHtml(locale, h)} offre={(id) => <OffreGuide locale={locale} id={id} />} />
          : <Prose locale={locale} html={g.html} />}
        {/* Un seul retour au sommaire, en fin d'article, sur mobile (Sam, 23.12 : plus de flèche avant chaque section). */}
        {tocList && <p className="gtoc-back"><a href="#sommaire-m">{t("ui:page.backToc")}</a></p>}
        <Faq locale={locale} faq={item.faq} />
        <Sources locale={locale} sources={item.sources} checked={item.dateVerification} />
      </div>
    </section>
  );

  let body: React.ReactNode;
  switch (type) {
    case "service": {
      /* Les deux rubriques de périmètre précèdent les étapes. Garder le texte intact
         si une page commence par une introduction ou suit un plan différent. */
      // Seul le paragraphe identique au délai de la carte est déplacé.
      const delai = delaiService(locale, item.rid);
      const html = delai ? item.html.replace("<p>" + delai.replaceAll("'", "&#39;") + "</p>", "") : item.html;
      const sections = html.trim().split(/(?=<h2[ >])/);
      const split = sections.length >= 4 && sections.at(-2)!.includes("<ol>");
      const scope = split ? sections.slice(0, -2) : [html];
      const paired = scope.length === 2 && scope.every((x) => x.startsWith("<h2") && x.includes("<ul>"));
      /* Rubriques côte à côte : les paragraphes qui suivent la liste d'une rubrique restent après elle dans le DOM
         (ordre de lecture, colonnes empilées), et passent sous les deux colonnes sur bureau (revue du 23.12 à 1440 px). */
      const finListe = (x: string) => {
        let n = 0;
        for (const m of x.matchAll(/<(\/?)ul[\s>]/g)) { n += m[1] ? -1 : 1; if (n === 0) return m.index! + 5; }
        return x.length;
      };
      const pair = (paired ? scope : []).map((x) => [x.slice(0, finListe(x)), x.slice(finListe(x)).trim()] as const);
      body = (
        <>
          {head(false, undefined, false, false)}
          <section className="sec service-scope">
            <div className="wrap read">
              <div className="rail"><PriceBlock locale={locale} id={item.rid} /></div>
              <div className={paired ? "scope-pair" : "scope"}>
                {paired ? pair.map(([liste, suite], i) => <Fragment key={i}>
                  <Prose locale={locale} html={liste} />
                  {suite && <div className={`scope-notes scope-notes--${i + 1}`}><Prose locale={locale} html={suite} /></div>}
                </Fragment>) : scope.map((html, i) => <Prose key={i} locale={locale} html={html} />)}
              </div>
              {/* Écran fictif animé de la prestation, après le contenu du forfait à toute largeur (revue du 23.12 : le contenu
                  commercial d'abord). */}
              <MaquetteService id={item.rid} locale={locale} />
            </div>
          </section>
          <section className="sec service-follow">
            <div className="wrap">
              {/* Mobile : l'écran fictif vient entre les étapes et « À voir aussi » (passe 10, défaut P) ; sur bureau, celui du
                  haut, à côté du forfait (celui-ci est masqué et ne prend aucune cellule de la grille). */}
              {split && <div className="service-next">
                <Prose locale={locale} html={sections.at(-2)!} />
                <MaquetteService id={item.rid} locale={locale} bas />
                <Prose locale={locale} html={sections.at(-1)!} />
              </div>}
              {!split && <MaquetteService id={item.rid} locale={locale} bas />}
              <Faq locale={locale} faq={item.faq} />
              <Sources locale={locale} sources={item.sources} checked={item.dateVerification} />
            </div>
          </section>
          <Cta locale={locale} prestation={item.rid.replace(/^service-/, "")} />
          <JsonLd data={serviceLd(item, serviceName(locale, item.rid), (() => { const p = prixService(item.rid); if (p.kind === "quote") return undefined;
            const une = { min: p.min, dès: p.kind !== "fixed", unite: uniteLabel(locale, p.unite), condition: condition(locale, item.rid) ?? undefined };
            /* Création : Sàrl et SA, chacune avec son prix et ses conditions (passe 10, défaut U). */
            return item.rid === "service-creation-entreprise" || item.rid === "service-startups"
              ? [{ ...une, min: montant("creation.sarl"), dès: false, nom: t("ui:offer.nomSarl") }, { ...une, min: montant("creation.sa"), dès: false, nom: t("ui:offer.nomSa"), condition: remplir(t("ui:offer.sa"), { f: String(FONDATEURS_MAX) }) }]
              : une; })())} />
        </>
      );
      break;
    }
    case "hub-services":
      body = (
        <>
          {head(true, undefined, true)}
          <section className="sec sec--sm"><div className="wrap"><Toc locale={locale} notes /></div></section>
          {item.html.trim() && <section className="sec sec--sm"><div className="wrap read"><Prose locale={locale} html={item.html} /></div></section>}
          <Cta locale={locale} />
        </>
      );
      break;
    case "tarifs":
      body = (
        <>
          {/* Réponse chiffrée dans l'en-tête, la grille suit directement (revues du 22.12 : premier prix trop bas). */}
          {head(true, <div className="c-9-12 end-d"><a className="more" href={hrefFor("outil-estimation-honoraires", locale)}>{toolName(locale, "outil-estimation-honoraires").name}</a></div>, true, true, item.html.trim() ? <div className="phead-more"><Prose locale={locale} html={item.html} /></div> : undefined)}
          <section className="sec sec--sm" id="grille"><div className="wrap"><TarifTables locale={locale} /></div></section>
          {/* Section rendue seulement si elle a un contenu (revues du 22.12 : bande vide avant le pied). */}
          {(item.sources.length > 0 || item.faq.length > 0) && <section className="sec"><div className="wrap read"><Sources locale={locale} sources={item.sources} checked={item.dateVerification} /><Faq locale={locale} faq={item.faq} /></div></section>}
          <BudgetExample locale={locale} />
        </>
      );
      break;
    case "hub-guides":
      body = (
        <>
          {head(true, undefined, true)}
          <section className="sec sec--sm">
            <div className="wrap">
              <Index items={loadAll().filter((g) => g.locale === locale && (GUIDE_IDS as readonly string[]).includes(g.id)).map((g) => ({ href: g.path, name: typo(locale, g.h1), desc: typo(locale, g.description) }))} />
              {/* Avertissement sous la liste, dans la même section (revue du 23.12 : section isolée, coupure inutile). */}
              {item.html.trim() && <div className="hub-note"><Prose locale={locale} html={item.html} /></div>}
            </div>
          </section>
          {/* Échéances : déplacées de l'accueil (audit mobile du 22.12.2026). Titre à gauche, liste à droite
              sur bureau, comme les questions fréquentes (revue du 23.12 : moitié droite vide à 1440 px). */}
          <section className="sec sec--sm">
            <div className="wrap cal-sec"><div><h2 className="d-2">{t("ui:accueil.calTitle")}</h2><p className="muted">{t("ui:accueil.calLede")}</p></div><Deadlines locale={locale} /></div>
          </section>
          {/* Bloc d'offre de clôture (notation du 25.12 : sommaire des guides sans bouton de demande). */}
          <Cta locale={locale} />
        </>
      );
      break;
    case "hub-modeles":
      body = (
        <>
          {head(true, undefined, true)}
          <section className="sec sec--sm">
            <div className="wrap">
              <Index items={loadAll().filter((g) => g.locale === locale && (MODELE_IDS as readonly string[]).includes(g.id)).map((g) => ({ href: g.path, name: typo(locale, g.h1), desc: typo(locale, g.description) }))} />
              {item.html.trim() && <div className="hub-note"><Prose locale={locale} html={item.html} /></div>}
            </div>
          </section>
          <Cta locale={locale} />
        </>
      );
      break;
    case "modele":
      body = (
        <>
          {head(false)}
          {reading}
          <Cta locale={locale} />
        </>
      );
      break;
    case "guide":
      body = (
        <>
          {head(false)}
          {reading}
          <Cta locale={locale} guide={item.rid} />
          <JsonLd data={articleLd(item)} />{PAGES_DONNEES[item.rid] && <JsonLd data={datasetLdCitable(item)!} />}{item.rid === GLOSSAIRE_ID && <JsonLd data={glossaireLd(item)} />}
          {item.rid === ETUDE_ID && <JsonLd data={datasetLd(item)} />}
          {item.rid === FORMES_ID && <JsonLd data={datasetLdFormes(item)} />}
        </>
      );
      break;
    case "contact":
      body = (
        <>
          {head(false, undefined, true)}
          {/* Page de conversion (critique design 2026-12-22) : formulaire en colonne principale, suite de la demande, e-mail et
              lien vers le déroulement du mandat dans la colonne de droite. */}
          <section className="sec sec--sm">
            <div className="wrap contact-grid">
              <div className="contact-main" id="formulaire">
              <ContactForm
                locale={locale}
                privacyHref={hrefFor("confidentialite", locale)}
                pagePath={hrefFor("contact", locale)}
                tarifs={{ href: hrefFor("tarifs", locale), label: t("ui:tarifs.gridName") }}
                consentVersion={versionConsentement(locale, [t("ui:form.consent"), t("ui:form.consentLink"), t("ui:form.notice")].join("\n"))}
                needs={[...SERVICE_IDS.map((id) => { const p = prixService(id); return ({ value: id.replace(/^service-/, ""), label: serviceName(locale, id), hint: consigneOffre(locale, id.replace(/^service-/, "")),
                  /* Rappel du prix publié près du formulaire (score7, fable) : même prix d'appel que la carte prix du service. */
                  ...(p.kind === "quote" ? {} : { prix: [`${serviceName(locale, id)}${locale === "fr" ? " : " : ": "}${p.kind === "from" ? t("ui:price.from") : t("ui:price.blockFrom")} CHF\u00a0${p.kind === "range" ? `${chf(p.min)}–${chf(p.max!)}` : chf(p.min)} ${uniteLabel(locale, p.unite)}.`,
                    t("ui:price.vatShort"),
                    /* Décomptes TVA mensuels hors forfait : même règle que l'estimateur et la grille (revue rev30). */
                    ...(id === "service-tva" ? [t("ui:tarifs.r_tva")] : [])].join(" ") }) }); }), { value: "autre", label: t("ui:form.needOther"), hint: consigneOffre(locale, "autre") }]}
                l={{
                  need: t("ui:form.need"), needOther: t("ui:form.needOther"), name: t("ui:form.name"), email: t("ui:form.email"), phone: t("ui:form.phone"),
                  company: t("ui:form.company"), message: t("ui:form.message"), messageHint: t("ui:form.messageHint"), messageSafe: t("ui:form.messageSafe"), optional: t("ui:form.optional"),
                  consent: t("ui:form.consent"), consentLink: t("ui:form.consentLink"), notice: t("ui:form.notice"), submit: t("ui:form.submit"),
                  sending: t("ui:form.sending"), errName: t("ui:form.errName"), errEmail: t("ui:form.errEmail"), errNeed: t("ui:form.errNeed"),
                  errMessage: t("ui:form.errMessage"), errConsent: t("ui:form.errConsent"), errSend: t("ui:form.errSend"), errSummary: t("ui:form.errSummary"),
                  okTitle: t("ui:form.okTitle"), okText: t("ui:form.okText"), prefill: t("ui:form.prefill"), attach: t("ui:form.attach"), remove: t("ui:form.remove"), expired: t("ui:form.expired"), lost: t("ui:form.lost"), optional1: t("ui:form.optional1"), optionalFilled: t("ui:form.optionalFilled"), optionalN: t("ui:form.optionalN"), optionalAlso: t("ui:form.optionalAlso"), estimGone: t("ui:form.estimGone"), recalc: t("ui:form.recalc"), honeypot: t("ui:form.honeypot"), choose: t("ui:form.choose"), more: t("ui:form.more"),
                }}
              />
              </div>
              <aside className="contact-side"><Prose locale={locale} html={item.html} /><Prose locale={locale} html={item.htmlAfter} /><a className="more" href={hrefFor("comment-ca-marche", locale)}>{t("ui:nav.mandat")}</a></aside>
            </div>
          </section>
        </>
      );
      break;
    case "espace-client":
      body = (
        <>
          <section className="phead">
            <div className="wrap grid">
              <div className="c-1-7">
                <h1 className="d-1">{h1}</h1>
                <p className="lede">{lede}</p>
                {/* Clients existants : comment obtenir ou retrouver l'accès (revue du 23.12). */}
                <p className="ec-acces">{typo(locale, t("ui:dejaClientAvant"))} <a href="mailto:info@justeo.ch">info@justeo.ch</a> {typo(locale, t("ui:dejaClientApres"))}</p>
                <div data-dock-sentinel="" />
              </div>
              <EspaceClientSommaire locale={locale} />
            </div>
          </section>
          <EspaceClientPage locale={locale} cta={<a className="btn" href={hrefFor("contact", locale)}>{t("ui:nav.cta")}</a>} />
        </>
      );
      break;
    default: /* information, legal */
      body = (
        <>
          {head(type === "legal", undefined, type === "legal")}
          {reading}
          {type === "information" && item.rid !== "ai-profile" && <Cta locale={locale} />}
        </>
      );
  }
  return (
    <Shell locale={locale} route={item.rid}>
      <main id="contenu">
        <Breadcrumb locale={locale} crumbs={crumbs} path={item.path} />
        {body}
      </main>
    </Shell>
  );
}

/* Ancres des H2 d'un guide : id explicite conservé, sinon dérivé du texte (ASCII minuscule, tirets), unique. */
function sommaire(html: string): { html: string; toc: { id: string; text: string }[] } {
  const toc: { id: string; text: string }[] = [];
  const vus = new Set<string>();
  const out = html.replace(/<h2(?: id="([a-z0-9-]+)")?>([\s\S]*?)<\/h2>/g, (_m, id: string | undefined, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "’").replace(/&quot;/g, "\"").trim();
    let a = id ?? (text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "section");
    while (vus.has(a)) a += "-2";
    vus.add(a);
    toc.push({ id: a, text });
    return `<h2 id="${a}">${inner}</h2>`;
  });
  return { html: out, toc };
}
