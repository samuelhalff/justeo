/* Composants de contenu (DESIGN.md §6), rendus côté serveur. Prix : src/lib/prix.ts uniquement. */
import { resoudre } from "@/lib/jetons";
import { getT } from "@/lib/i18n";
import { breadcrumbLd, depassementTarif, faqLd, type Crumb } from "@/lib/jsonld-pages";
import { chf, chfExact, exempleAccueil, EXEMPLE_ACCUEIL, prixAffiche, prixService, type PrixAffiche } from "@/lib/prix";
import { hasLocale, hrefFor, OUTIL_IDS, ROUTES, SERVICE_IDS, type RouteId } from "@/lib/routes";
import { FONDATEURS_MAX, montant, tarif, TARIFS, TVA } from "@/lib/tarifs";
import { dateLongue, echeances, refLocale } from "@/lib/echeances";
import { remplir } from "@/lib/outils/messages";
import { ECRITURES_REFERENCE_AN } from "@/lib/outils/honoraires";
import { exposants, typo } from "@/lib/typo";
import type { Locale } from "@/lib/site";
import { JsonLd } from "@/components/json-ld";
import { familyCaption, serviceDesc, serviceName, tarifLabel, tarifTexte, toolName, uniteLabel } from "./labels";

export function Breadcrumb({ locale, crumbs, path }: { locale: Locale; crumbs: Crumb[]; path: string }) {
  const t = getT(locale);
  return (
    <div className="wrap">
      <nav className="crumb" aria-label={t("ui:crumb")}>
        <ol>
          {crumbs.map((c, i) => (i === crumbs.length - 1
            ? <li key={i} aria-current="page">{c.name}</li>
            : <li key={i}><a href={c.path}>{c.name}</a></li>))}
        </ol>
      </nav>
      <JsonLd data={breadcrumbLd(crumbs, path)} />
    </div>
  );
}

/* Prix en texte court : « dès CHF 149 », « CHF 2’500 », « CHF 80 à 150 », « sur devis ». */
export function PriceShort({ locale, p }: { locale: Locale; p: PrixAffiche }) {
  const t = getT(locale);
  if (p.kind === "quote") return <>{t("ui:price.quote")}</>;
  const unit = <small>{uniteLabel(locale, p.unite)}</small>;
  if (p.kind === "from") return <>{t("ui:price.from")} CHF{"\u00a0"}{chf(p.min)}{unit}</>;
  if (p.kind === "fixed") return <>CHF{"\u00a0"}{chf(p.min)}{unit}</>;
  return <>CHF{"\u00a0"}{chf(p.min)} {t("ui:price.range")} {chf(p.max!)}{unit}</>;
}

/* Sommaire à points de conduite des prestations. Accueil : sans note (demande de Sam, 22.12.2026) ; page des
   prestations : une note HT et la règle des devis. */
export function Toc({ locale, twoCol = true, notes = false, prices = true, ids = SERVICE_IDS }: { locale: Locale; twoCol?: boolean; notes?: boolean; prices?: boolean; ids?: readonly RouteId[] }) {
  const t = getT(locale);
  const profiles = ["service-independants", "service-startups"] as const;
  const list = (items: readonly RouteId[], price: boolean) => (
      <ol className={price ? "toc" : "toc noprice"}>
        {items.map((id) => {
          const p = prixService(id);
          return (
            <li key={id}>
              <a href={hrefFor(id, locale)}>
                <span className="n">{serviceName(locale, id)}</span>
                {price ? <><span className="lead" aria-hidden="true" /><span className={p.kind === "quote" ? "pr quote" : "pr"}><PriceShort locale={locale} p={p} /></span></> : <span className="lead" aria-hidden="true" />}
                <span className="d">{typo(locale, serviceDesc(locale, id))}</span>
              </a>
            </li>
          );
        })}
      </ol>
  );
  const directory = ids === SERVICE_IDS && twoCol;
  const main = directory ? ids.filter((id) => !profiles.some((x) => x === id)) : ids;
  const mid = Math.ceil(main.length / 2);
  return (
    <>
      {/* Mention hors TVA avant la liste des prix (revue du 23.12 : 1500 px plus bas sur mobile). */}
      {notes && <p className="small muted directory-note" style={{ marginBottom: 12 }}>{t("ui:price.vatShort")} {typo(locale, t("ui:price.tocNote"))} <a href={`${hrefFor("tarifs", locale)}#conditions`}>{t("ui:price.conditions")}</a></p>}
      {directory ? <div className="directory">{list(main.slice(0, mid), prices)}{list(main.slice(mid), prices)}</div> : list(main, prices)}
      {directory && <div className="profiles"><h2 className="d-2">{t("ui:offer.profiles")}</h2>{list(profiles, false)}</div>}
    </>
  );
}

/* Même engagement publié sur l’accueil et dans la carte du mandat. */
export function delaiService(locale: Locale, id: RouteId) {
  const token = id === "service-salaires" ? "{{tarif:salaires.par_collaborateur.delai}}"
    : ["service-comptabilite", "service-odoo", "service-independants"].includes(id) ? "{{tarif:comptabilite.suivi_simple.delai}}" : "";
  const errors: string[] = [];
  const text = resoudre(token, locale, errors);
  if (errors.length) throw new Error(errors.join(", "));
  return text;
}

/* Bloc prix d'une page service : un petit décompte. */
/* Condition d'application du prix d'appel, sous le montant (revue Codex du 22.12, n° 9). Clés littérales (i18n). */
export function condition(locale: Locale, id: RouteId): string | null {
  const t = getT(locale);
  switch (id) {
    case "service-creation-entreprise":
    case "service-startups": return remplir(t("ui:offer.sarl"), { f: String(FONDATEURS_MAX) });
    case "service-odoo": return remplir(t("ui:offer.odoo"), { n: String(ECRITURES_REFERENCE_AN) });
    case "service-salaires": {
      const errors: string[] = [];
      const text = resoudre(t("ui:tarifs.t_is") + (locale === "fr" ? " : " : ": ") + "{{tarif:salaires.impot_source.prix}}", locale, errors);
      if (errors.length) throw new Error(errors.join(", "));
      return `${text}. ${t("ui:offer.sourceCanton")}`;
    }
    case "service-fiscalite-entreprises": return t("ui:tarifs.t_fisc_i");
    case "service-independants":
    case "service-comptabilite": return remplir(t("ui:price.cond_comptabilite"), { ecritures: String(ECRITURES_REFERENCE_AN) });
    case "service-tva": return t("ui:price.cond_tva");
    case "service-domiciliation": return t("ui:price.cond_domiciliation");
    default: return null;
  }
}

export function serviceAction(locale: Locale, id: RouteId) {
  const t = getT(locale);
  const query = "?prestation=" + id.replace(/^service-/, "");
  if (prixService(id).kind === "quote") return { href: hrefFor("contact", locale) + query, label: t("ui:price.offer") };
  if (id === "service-creation-entreprise" || id === "service-startups")
    return { href: hrefFor("outil-cout-creation-societe", locale) + query, label: t("ui:offer.formation") }; // origine transmise (revue codex du 24.12)
  /* Un seul libellé pour l'estimateur, son nom (notation du 25.12 : trois libellés pour un outil) ; la prestation de la
     page est présélectionnée, salaires compris. */
  return { href: hrefFor("outil-estimation-honoraires", locale) + query, label: toolName(locale, "outil-estimation-honoraires").name };
}

/* Lien « Tarifs et conditions » d'une carte prix : groupe de la prestation dans la grille (revue du 23.12). */
function groupeTarif(id: RouteId): string {
  const g = id.replace(/^service-/, "");
  return ({ odoo: "g-comptabilite", independants: "g-comptabilite", startups: "g-creation-entreprise" } as Record<string, string>)[g]
    ?? (TARIFS.some((x) => x.service === g) ? `g-${g}` : "grille");
}

export function PriceBlock({ locale, id }: { locale: Locale; id: RouteId }) {
  const t = getT(locale);
  const p = prixService(id);
  const action = serviceAction(locale, id);
  const scope = condition(locale, id);
  const delai = delaiService(locale, id);
  return (
    <aside className="price-block" aria-label={t("ui:price.blockAria")} data-dock-sentinel>
      <h2 className="price-name">{serviceName(locale, id)}</h2>
      {/* Prestation sur devis : pas de carte « sur devis » vide (audit mobile du 22.12.2026), seulement les boutons. */}
      {p.kind !== "quote" && (
        <>
          <div className="from">{p.kind === "from" ? t("ui:price.from") : t("ui:price.blockFrom")}</div>
          <div className="p amount">CHF{"\u00a0"}{p.kind === "range" ? `${chf(p.min)}–${chf(p.max!)}` : chf(p.min)}</div>
          <div className="unit">{uniteLabel(locale, p.unite)}</div>
        </>
      )}
      {scope && <p className="unit cond">{typo(locale, scope)}</p>}
      {delai && <p className="unit cond">{typo(locale, delai)}</p>}
      {p.kind !== "quote" && <p className="unit vat">{t("ui:price.vatShort")} <a href={`${hrefFor("tarifs", locale)}#${groupeTarif(id)}`}>{t("ui:price.conditions")}</a></p>}
      {/* Sur devis : l'estimateur ne chiffre pas ces prestations, l'action est la demande d'offre (revues du 22.12). */}
      {p.kind === "quote" ? (
        <>
          <div className="p quote">{t("ui:price.quote")}</div>
          <p className="unit">{typo(locale, t("ui:price.quoteBlock"))}</p>
          <a className="btn" href={`${hrefFor("contact", locale)}?prestation=${id.replace(/^service-/, "")}`} style={{ marginTop: 16 }}>{t("ui:price.offer")}</a>
        </>
      ) : (
        <>
          <a className="btn" href={action.href}>{action.label}</a>
          <a className="alt more" href={`${hrefFor("contact", locale)}?prestation=${id.replace(/^service-/, "")}`}>{t("ui:price.offer")}</a>
        </>
      )}
    </aside>
  );
}

const depassement = depassementTarif;

/* Grille publiée : un seul tableau (en-tête unique, colonne de prix fixe), une ligne de groupe par famille de prestations,
   navigation de saut en tête (critique design 2026-12-22). */
export function TarifTables({ locale }: { locale: Locale }) {
  const t = getT(locale);
  const groupes = Map.groupBy(TARIFS, (x) => x.service);
  const lignes = [...groupes.keys()];
  const ancre = (f: string) => `g-${f}`;
  /* Page de la prestation de chaque groupe, liée depuis son titre (revue du 23.12 : grille sans lien vers le détail). */
  const pageDe = (f: string): RouteId | undefined => { const id = `service-${f}`; return id in ROUTES ? (id as RouteId) : undefined; };
  return (
    <>
      <p id="conditions" className="tarif-tax small muted">{typo(locale, t("ui:price.vatHourly"))}</p>
      <nav className="jump" aria-label={t("ui:tarifs.jump")}>
        <ul>{lignes.map((f) => <li key={f}><a href={`#${ancre(f)}`}>{familyCaption(locale, f)}</a></li>)}</ul>
      </nav>
      {/* Mobile : mêmes raccourcis, repliés (revue du 23.12 : page de plus de 4000 px sans accès direct). */}
      <details className="jump-m">
        <summary>{t("ui:tarifs.jumpOpen")}</summary>
        <nav aria-label={t("ui:tarifs.jump")}><ul>{lignes.map((f) => <li key={f}><a href={`#${ancre(f)}`}>{familyCaption(locale, f)}</a></li>)}</ul></nav>
      </details>
      <table className="tbl tbl--grid" aria-label={t("ui:tarifs.gridName")}>
        <colgroup><col className="c-n" /><col /><col className="c-p" /></colgroup>
        <thead><tr><th scope="col">{t("ui:tarifs.colService")}</th><th scope="col">{t("ui:tarifs.colIncl")}</th><th scope="col" className="amt">{t("ui:price.blockAria")}</th></tr></thead>
        {[...groupes].map(([f, tarifs]) => (
          <tbody key={f} id={ancre(f)}>
            {/* Titre de groupe sur chaque famille, même à une ligne (revues du 24.12 : domiciliation et ouverture de
                dossier semblaient rangées sous la création d'entreprise). */}
            {/* Titre navigable, rôle heading de niveau 2 directement sous le h1 de la page, sans casser l'association des cellules
                au groupe : une balise h3 est interdite dans un th (revue codex du 24.12). */}
            <tr className="grp"><th scope="rowgroup" colSpan={3}><span role="heading" aria-level={2}>{pageDe(f) ? <a href={hrefFor(pageDe(f)!, locale)}>{familyCaption(locale, f)}</a> : familyCaption(locale, f)}</span></th></tr>
            {tarifs.map((x) => {
              const p = prixAffiche(x);
              const lb = tarifLabel(locale, x.id);
              return (
                <tr key={x.id} data-tarif={x.id}>
                  <th scope="row">{typo(locale, lb.label)}</th>
                  <td className="w">{typo(locale, tarifTexte(locale, x.id, true)).replace(/\b(\d+) (?=\p{L})/gu, "$1\u00a0")}
                    {/* Forfait comptable : conditions au-delà du volume, repliées (revue du 23.12 : publiées seulement en FAQ). */}
                    {x.id === "comptabilite.suivi_simple" && <details className="t-cond"><summary>{t("ui:tarifs.beyond")}</summary><p>{depassement(locale, x.id)}</p></details>}</td>
                  <td className="amt">{p.kind === "from" ? `${t("ui:price.from")}\u00a0` : ""}{p.kind !== "quote" && <span className="cur">CHF{"\u00a0"}</span>}{p.kind === "range" ? `${chf(p.min)}–${chf(p.max!)}` : p.kind !== "quote" ? chf(p.min) : ""}<span>{p.kind !== "quote" ? uniteLabel(locale, p.unite) : ""}</span>{p.kind !== "quote" && p.ttc !== undefined && <span className="ttc">CHF{"\u00a0"}{chfExact(p.ttc)} {t("ui:price.ttc")}</span>}</td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
      <p className="small muted tarif-note">{typo(locale, remplir(t("outils:honoraires.noteTtc"), { ttc: t("ui:price.ttc"), arrondi: String(TVA.arrondi_centimes), taux: String(TVA.taux_normal).replace(".", locale === "en" ? "." : ",") }))}</p>
      <p id="accord" className="small muted tarif-note" style={{ marginTop: 16 }}>{typo(locale, t("ui:tarifs.note"))}</p>
    </>
  );
}

/* Ordinaux en exposant dans un texte brut, comme dans les articles ; le JSON-LD garde le texte plat. */
function avecExposants(locale: Locale, s: string) {
  return exposants(locale, s).map((x, i) => (i % 2 ? <sup key={i}>{x}</sup> : x));
}

/* FAQ visible (<details>, question en h3, toutes fermées : audit mobile 22.12 n° 15) et son JSON-LD FAQPage avec les
   mêmes textes. */
export function Faq({ locale, faq }: { locale: Locale; faq: { q: string; a: string }[] }) {
  const t = getT(locale);
  if (!faq.length) return null;
  const items = faq.map((f) => ({ q: typo(locale, f.q), a: typo(locale, f.a) }));
  return (
    <section className="faq-wrap" aria-labelledby="faq-t">
      <h2 className="d-2" id="faq-t">{t("ui:page.faq")}</h2>
      <div className="faq">
        {items.map((f, i) => (
          <details key={i}>
            <summary><h3>{avecExposants(locale, f.q)}</h3></summary>
            <div><p>{avecExposants(locale, f.a)}</p></div>
          </details>
        ))}
      </div>
      <JsonLd data={faqLd(items)} />
    </section>
  );
}

/* Sources officielles en fin d'article, repliées (audit mobile 22.12 n° 5) : « Sources (n) · Vérifié le … ». */
export function Sources({ locale, sources, checked }: { locale: Locale; sources: { titre: string; url: string; consulteLe?: string }[]; checked?: string }) {
  const t = getT(locale);
  if (!sources.length) return null;
  return (
    <details className="side src">
      <summary>{t("ui:page.sources")} ({sources.length}){checked && <>, {t("ui:page.checkedShort")} {formatDate(locale, checked).replaceAll(" ", "\u00a0")}</>}</summary>
      <ul>{sources.map((s) => <li key={s.url + s.titre}><a href={s.url} rel="noopener">{typo(locale, s.titre)}</a></li>)}</ul>
      <p style={{ margin: "8px 0 0" }}><a href={hrefFor("methode-sources", locale)}>{t("ui:page.method")}</a></p>
    </details>
  );
}

const MOIS: Record<Locale, string[]> = {
  fr: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  de: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
  es: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
  pt: ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"],
};
/* Date longue sans Intl (rendu identique au build et au navigateur). */
export function formatDate(locale: Locale, iso: string): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const mo = MOIS[locale][m - 1];
  if (locale === "en") return `${d} ${mo} ${y}`;
  if (locale === "de") return `${d}. ${mo} ${y}`;
  if (locale === "fr") return `${d === 1 ? "1er" : d} ${mo} ${y}`;
  return `${d} de ${mo} de ${y}`;
}

/* Bande d'appel : un seul bouton plein. */
/* Consigne de demande d'offre par prestation ou guide : bande finale des pages et aide du champ message du formulaire. */
export function consigneOffre(locale: Locale, subject?: string): string | undefined {
  const t = getT(locale);
  switch (subject) {
    case "salaires": case "guide-premier-employe": return t("ui:offer.staff");
    case "creation-entreprise": case "startups": case "guide-creer-sarl-geneve": return t("ui:offer.founders");
    case "impots-particuliers": case "fiscalite-entreprises": case "guide-declaration-impot-geneve":
    case "guide-frontaliers-quasi-residents-geneve": return t("ui:offer.tax");
    case "comptabilite": case "odoo": case "independants": case "guide-obligations-comptables-pme": return t("ui:offer.accounts");
    case "tva": case "guide-tva-immatriculation": return t("ui:offer.vat");
    case "domiciliation": return t("ui:offer.domicile");
    case "gestion-societe": return t("ui:offer.board");
    case "autre": return t("ui:offer.several");
    default: return undefined;
  }
}

/* Prestation présélectionnée dans le formulaire depuis un guide (revue du 23.12 : le choix se perdait). */
export const PRESTATION_GUIDE: Partial<Record<RouteId, string>> = {
  "guide-premier-employe": "salaires", "guide-creer-sarl-geneve": "creation-entreprise", "guide-declaration-impot-geneve": "impots-particuliers",
  "guide-frontaliers-quasi-residents-geneve": "impots-particuliers", "guide-obligations-comptables-pme": "comptabilite", "guide-tva-immatriculation": "tva",
};

export function Cta({ locale, prestation, guide }: { locale: Locale; prestation?: string; guide?: RouteId }) {
  const t = getT(locale);
  const text = consigneOffre(locale, prestation ?? guide) ?? t("ui:page.ctaText");
  const choix = prestation ?? (guide ? PRESTATION_GUIDE[guide] : undefined);
  const href = hrefFor("contact", locale) + (choix ? `?prestation=${choix}` : "");
  return (
    <section className="sec sec--sm sec--sheet cta">
      <div className="wrap grid">
        <div className="c-1-7"><h2 className="d-2">{t("ui:page.ctaTitle")}</h2><p className="muted" style={{ marginTop: 12 }}>{typo(locale, text)}</p></div>
        <div className="c-9-12 cta-act"><a className="btn" href={href}>{t("ui:page.ctaBtn")}</a></div>
      </div>
    </section>
  );
}

/* Offre compacte d'un guide, placée par {{offre:<id>}} juste après le tableau des frais (notation du 25.12 : guide Sàrl
   long, forfait cité dans un paragraphe sans bouton). Prix tiré de tarifs.json et textes de la carte prix des prestations,
   identiques dans les 5 langues ; le bouton ouvre le formulaire avec la prestation choisie. null : offre inconnue. */
export function OffreGuide({ locale, id }: { locale: Locale; id: string }) {
  if (id !== "creation-sarl") return null;
  const t = getT(locale), prestation = "creation-entreprise";
  return (
    <aside className="offre-guide" aria-label={t("ui:offer.nomSarl")}>
      <div>
        <p className="offre-guide-n">{t("ui:offer.nomSarl")}</p>
        <p className="offre-guide-p"><span className="from">{t("ui:price.blockFrom")}</span> <b>CHF{"\u00a0"}{chf(montant("creation.sarl"))}</b> <span className="unit">{uniteLabel(locale, tarif("creation.sarl").unite)}</span></p>
        <p className="unit">{typo(locale, remplir(t("ui:offer.sarl"), { f: String(FONDATEURS_MAX) }))} {t("ui:price.vatShort")} <a href={`${hrefFor("tarifs", locale)}#${groupeTarif("service-creation-entreprise")}`}>{t("ui:price.conditions")}</a></p>
      </div>
      <a className="btn" href={`${hrefFor("contact", locale)}?prestation=${prestation}`}>{t("ui:page.ctaBtn")}</a>
    </aside>
  );
}

/* Index des calculateurs. */
export function ToolIndex({ locale }: { locale: Locale }) {
  return (
    <ul className="tools">
      {OUTIL_IDS.filter((id) => hasLocale(id, locale)).map((id) => {
        const x = toolName(locale, id);
        return <li key={id}><a href={hrefFor(id, locale)}><span className="n">{typo(locale, x.name)}</span><span>{typo(locale, x.desc)}</span></a></li>;
      })}
    </ul>
  );
}

/* Échéances calculées depuis le registre de faits (lib/echeances.ts) : dates mises en forme par langue, période et
   référence légale injectées dans les textes traduits. Surligneur réservé à la date. */
export function Deadlines({ locale }: { locale: Locale }) {
  const t = getT(locale);
  const textes = {
    tva: [t("ui:cal.tva"), t("ui:cal.tvaSrc")], vd: [t("ui:cal.vd"), t("ui:cal.vdSrc")],
    gePp: [t("ui:cal.gePp"), t("ui:cal.gePpSrc")], gePm: [t("ui:cal.gePm"), t("ui:cal.gePmSrc")],
  } as const;
  return (
    <ul className="cal">
      {echeances().map((r) => (
        <li key={r.cle}>
          <time dateTime={r.d}><mark>{dateLongue(locale, r.d)}</mark></time>
          <div>{typo(locale, remplir(textes[r.cle][0], { annee: String(r.annee) }))}<div className="src"><a href={r.url} rel="noopener">{remplir(textes[r.cle][1], { ref: r.cle === "tva" ? refLocale(r, locale) : r.ref })}</a></div></div>
        </li>
      ))}
    </ul>
  );
}

/* Liste d'index générique (guides). */
export function Index({ items }: { items: { href: string; name: string; desc: string }[] }) {
  return (
    <ul className="idx">
      {items.map((x) => <li key={x.href}><a href={x.href}><span className="n">{x.name}</span><span className="d">{x.desc}</span></a></li>)}
    </ul>
  );
}


/* Même panier que le lien vers l’estimateur. La première année inclut les frais uniques. */
export function BudgetExample({ locale }: { locale: Locale }) {
  const t = getT(locale);
  const r = exempleAccueil();
  if (!r.mensuel || !r.annuel) throw new Error("Exemple de budget incomplet");
  const recurring = r.mensuel.min * 12 + r.annuel.min;
  const cost = (value: number) => t("ui:price.from") + " CHF\u00a0" + chf(value);
  return (
    <section className="sec sec--sm sec--plate" id="estimer">
      <div className="wrap budget">
        <div>
          <h2 className="d-2">{t("ui:offer.example")}</h2>
          <p>{typo(locale, remplir(t("ui:budgetScenario"), { n: String(EXEMPLE_ACCUEIL.pieces), m: String(EXEMPLE_ACCUEIL.pieces / 12) }))}</p>
        </div>
        <dl>
          <div><dt>{serviceName(locale, "service-comptabilite")} + {serviceName(locale, "service-salaires")}</dt><dd>{cost(r.mensuel.min)}<small>{t("ui:price.perMonth")}</small></dd></div>
          <div><dt>{serviceName(locale, "service-tva")} + {serviceName(locale, "service-fiscalite-entreprises")}</dt><dd>CHF{"\u00a0"}{chf(r.annuel.min)}<small>{t("ui:price.perYear")}</small></dd></div>
          <div><dt>{t("outils:commun.next")}</dt><dd>{cost(recurring)}<small>{t("ui:price.perYear")}</small></dd></div>
          {r.unique && <div><dt>{t("outils:honoraires.premiereAnnee")} <a href="#g-ouverture-dossier">{t("ui:firstYearOpening")}</a></dt><dd>{cost(recurring + r.unique.min)}</dd></div>}
        </dl>
        <div className="acts">
          <a className="btn" href={hrefFor("outil-estimation-honoraires", locale) + "?prestation=exemple"}>{toolName(locale, "outil-estimation-honoraires").name}</a>
          <a className="more" href={hrefFor("contact", locale)}>{t("ui:page.ctaBtn")}</a>
        </div>
      </div>
    </section>
  );
}
