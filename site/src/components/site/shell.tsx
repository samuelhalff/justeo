import { getT } from "@/lib/i18n";
import { hasLocale, hrefFor, ROUTES, slugFor, type RouteId } from "@/lib/routes";
import { pathFor } from "@/lib/paths";
import { HREFLANG, LANGUAGE_NAMES, LOCALES, type Locale } from "@/lib/site";
import { chf, prixService } from "@/lib/prix";
import { PRESTATION_GUIDE, serviceAction } from "./blocks";
import { uniteLabel } from "./labels";
import { Wordmark } from "./wordmark";
import { Chrome } from "./chrome";
import { CookieSettingsButton } from "./consent";

/* Cadre commun de toutes les pages, posé par chaque page (qui connaît sa route) : en-tête, menu mobile (dialogue),
   pied de page, barre d'action. La page fournit son <main id="contenu"> en enfant.
   Sélecteur de langue : en HTML statique, chaque lien mène à la page équivalente de la carte de routage
   (src/lib/routes.ts), à défaut à l'accueil de la langue. Lien actif de la navigation : calculé au build. */
const SECTION: Partial<Record<string, string>> = { "hub-services": "services", service: "services", tarifs: "tarifs", "hub-outils": "outils", outil: "outils", "hub-guides": "guides", guide: "guides", "hub-modeles": "guides", modele: "guides" };
export function Shell({ locale, route, children }: { locale: Locale; route?: RouteId; children: React.ReactNode }) {
  const t = getT(locale);
  const service = route && ROUTES[route].type === "service" ? route : null;
  const action = service ? serviceAction(locale, service) : null;
  const price = service && prixService(service);
  const section = route ? SECTION[ROUTES[route].type] : undefined;
  /* Rubrique active : « page » sur le hub lui-même, « true » sur une page de la rubrique. */
  const courant = (x: { k: string; id: RouteId }) => (route === x.id ? { "aria-current": "page" as const } : section === x.k ? { "aria-current": "true" as const } : {});
  const langHref = (l: Locale) => { const s = route ? slugFor(route, l) : undefined; return s === undefined ? `/${l}/` : pathFor(l, s); };
  /* Toutes les langues restent proposées ; quand la page n'existe pas dans une langue, le lien mène à son accueil et
     le dit (revue du 23.12 : es/pt menaient en silence à l'accueil). */
  const langues = LOCALES;
  const versAccueil = (l: Locale) => !!route && route !== "accueil" && slugFor(route, l) === undefined;
  const ACCUEIL: Record<Locale, string> = { fr: "accueil", en: "home", de: "Startseite", es: "inicio", pt: "início" };
  /* Action « Demander une offre » : prestation présélectionnée depuis une prestation ou un guide ; sur la page de
     contact, renvoi au formulaire plutôt qu'à la page elle-même (revue du 23.12). */
  const choix = service ? service.replace(/^service-/, "") : route ? PRESTATION_GUIDE[route] : undefined;
  /* Calculateurs : renvoi au résultat, dont le bouton transmet l'estimation (revue du 23.12). */
  const outil = !!route && ROUTES[route].type === "outil";
  const ctaHref = route === "contact" ? "#formulaire" : outil ? "#resultat" : hrefFor("contact", locale) + (choix ? `?prestation=${choix}` : "");
  /* Calculateurs : l'action d'en-tête mène au résultat et le dit (revue du 23.12 : « Demander une offre » ne demandait rien). */
  const ctaLong = outil ? t("ui:nav.ctaResult") : t("ui:nav.cta"), ctaCourt = outil ? t("ui:nav.ctaResultShort") : t("ui:nav.ctaShort");
  const links = ([
    { k: "services", id: "services", label: t("ui:nav.services") },
    { k: "tarifs", id: "tarifs", label: t("ui:nav.tarifs") },
    { k: "outils", id: "outils", label: t("ui:nav.outils") },
    { k: "guides", id: "guides", label: t("ui:nav.guides") },
  /* Rubriques absentes dans la langue (guides en es/pt) : masquées plutôt que de mener en silence à une autre langue
     (revue Codex n° 24). */
  ] satisfies { k: string; id: RouteId; label: string }[] as { k: string; id: RouteId; label: string }[]).filter((x) => hasLocale(x.id, locale));
  const langList = langues.map((l) => (
    <li key={l}>
      <a href={langHref(l)} data-lang={l} lang={l} hrefLang={HREFLANG[l]} {...(l === locale ? { "aria-current": "true" as const } : {})}>{LANGUAGE_NAMES[l]}{versAccueil(l) && <span className="lang-acc"> · {ACCUEIL[l]}</span>}</a>
    </li>
  ));
  return (
    <>
      <a className="skip" href="#contenu">{t("ui:skip")}</a>
      <header className="head">
        <div className="wrap">
          <div className="brand">
            <a className="wm" href={`/${locale}/`} aria-label={t("ui:homeAria")}><Wordmark /></a>
            <span className="tagline">{t("ui:nav.tagline")}</span>
          </div>
          <nav className="nav" aria-label={t("ui:nav.aria")}>
            {links.map((x) => <a key={x.id} href={hrefFor(x.id, locale)} {...courant(x)}>{x.label}</a>)}
          </nav>
          <details className="lang-sel">
            <summary aria-label={`${locale.toUpperCase()} – ${t("ui:nav.languageCurrent")}`}><span>{locale.toUpperCase()}</span><span className="chev" aria-hidden="true" /></summary>
            <ul aria-label={t("ui:nav.language")}>{langList}</ul>
          </details>
          <a className="btn btn--sm head-cta" href={ctaHref}><span className="cta-l">{ctaLong}</span><span className="cta-s">{ctaCourt}</span></a>
          <button className="menu-btn" type="button" aria-expanded="false" aria-controls="drawer" data-open={t("ui:nav.menu")} data-close={t("ui:nav.close")}>
            <span className="bars" aria-hidden="true"><i /><i /></span><span className="lbl">{t("ui:nav.menu")}</span>
          </button>
        </div>
      </header>
      {/* Sans JavaScript, le menu mobile ne s'ouvre pas : liens de navigation en ligne sous l'en-tête (revue du 23.12), et les
          langues, dont le sélecteur n'est affiché qu'au-delà de 1100 px (revue Codex n° 29) ; page non traduite : lien vers
          l'accueil de la langue, signalé comme sur le sélecteur (« · inicio », revue Codex n° 30). */}
      <noscript><style>{".menu-btn{display:none}"}</style><nav className="nav-nojs" aria-label={t("ui:nav.aria")}><ul>{links.map((x) => <li key={x.id}><a href={hrefFor(x.id, locale)}>{x.label}</a></li>)}<li><a href={hrefFor("contact", locale)}>{t("ui:nav.contact")}</a></li></ul><ul className="langs-nojs" aria-label={t("ui:nav.language")}>{langues.map((l) => <li key={l}><a href={langHref(l)} lang={l} hrefLang={HREFLANG[l]} title={LANGUAGE_NAMES[l]} {...(l === locale ? { "aria-current": "true" as const } : {})}>{l.toUpperCase()}{versAccueil(l) && <span className="lang-acc"> · {ACCUEIL[l]}</span>}</a></li>)}</ul></nav></noscript>
      {/* Menu mobile (critique de Sam 2026-12-22) : un seul bouton de fermeture (la croix de l'en-tête), quatre liens sans
          sous-titres, l'action principale, l'e-mail, une ligne de codes de langue. */}
      {/* Motif « disclosure » (bouton aria-expanded + aria-controls) : pas de dialogue modal, dont la croix serait hors du
          dialogue pour les lecteurs d'écran (revue du 23.12). Le focus reste piégé entre la croix et les liens. */}
      <div className="drawer" id="drawer" data-open="false" hidden>
        <nav aria-label={t("ui:nav.aria")}>
          <ul>
            {links.map((x) => <li key={x.id}><a href={hrefFor(x.id, locale)} {...courant(x)}>{x.label}</a></li>)}
          </ul>
        </nav>
        <a className="btn" href={ctaHref}>{ctaLong}</a>
        <div className="meta">
          <a href="mailto:info@justeo.ch">info@justeo.ch</a>
          <ul className="langs-m" aria-label={t("ui:nav.language")}>
            {langues.map((l) => (
              <li key={l}><a href={langHref(l)} data-lang={l} lang={l} hrefLang={HREFLANG[l]} title={versAccueil(l) ? `${LANGUAGE_NAMES[l]} · ${ACCUEIL[l]}` : LANGUAGE_NAMES[l]} {...(versAccueil(l) ? { "aria-label": `${LANGUAGE_NAMES[l]} · ${ACCUEIL[l]}` } : {})} {...(l === locale ? { "aria-current": "true" as const } : {})}>{l.toUpperCase()}</a></li>
            ))}
          </ul>
        </div>
      </div>
      {children}
      <footer className="foot">
        <div className="wrap">
          <div>
            <a className="wm" href={`/${locale}/`} aria-label={t("ui:homeAria")}><Wordmark /></a>
            <span className="tagline">{t("ui:footer.slogan")}</span>
            <p><a href="mailto:info@justeo.ch">info@justeo.ch</a></p>
          </div>
          <ul aria-label={t("ui:footer.links")}>
            <li><a href={hrefFor("services", locale)}>{t("ui:nav.services")}</a></li>
            <li><a href={hrefFor("tarifs", locale)}>{t("ui:nav.tarifs")}</a></li>
            <li><a href={hrefFor("outils", locale)}>{t("ui:nav.outils")}</a></li>
            {hasLocale("guides", locale) && <li><a href={hrefFor("guides", locale)}>{t("ui:nav.guides")}</a></li>}
            <li><a href={hrefFor("comment-ca-marche", locale)}>{t("ui:nav.mandat")}</a></li>
            <li><a href={hrefFor("espace-client", locale)}>{t("ui:nav.espace")}</a></li>
            <li><a href={hrefFor("contact", locale)}>{t("ui:nav.contact")}</a></li>
          </ul>
          <div className="legal">
            <a href={hrefFor("mentions-legales", locale)}>{t("ui:footer.legal")}</a>
            <a href={hrefFor("confidentialite", locale)}>{t("ui:footer.privacy")}</a>
            <a href={hrefFor("cookies", locale)}>{t("ui:footer.cookies")}</a>
            {hasLocale("methode-sources", locale) && <a href={hrefFor("methode-sources", locale)}>{t("ui:footer.method")}</a>}
            <CookieSettingsButton label={t("ui:footer.cookieSettings")} />
          </div>
        </div>
      </footer>
      {/* Action flottante mobile (critique de Sam 2026-12-22, remplace la barre à trois cases) : une seule pastille
          « Demander une offre », absente de la page contact, montrée après le haut de page, masquée sur le formulaire
          et le pied de page (src/components/site/chrome.tsx). */}
      {route !== "contact" && route !== "ai-profile" && <a className={service ? "dock dock-service" : "dock"} href={action?.href ?? ctaHref} data-show="false" inert>
        {price && price.kind !== "quote" && <span>{price.kind === "from" && t("ui:price.from")} CHF{"\u00a0"}{chf(price.min)} {t("outils:commun.ht")} <small>{uniteLabel(locale, price.unite)}</small></span>}
        {action?.label ?? (outil ? ctaLong : t("ui:dock.offre"))}
      </a>}
      <Chrome />
    </>
  );
}
