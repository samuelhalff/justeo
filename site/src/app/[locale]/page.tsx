import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Toc, ToolIndex } from "@/components/site/blocks";
import { MaquetteAccueil } from "@/components/site/espace-client/maquettes";
import { Shell } from "@/components/site/shell";
import { toolName } from "@/components/site/labels";
import { getItem, loadAll } from "@/lib/content";
import { getT } from "@/lib/i18n";
import { pageMetadata } from "@/lib/page-meta";
import { chf, prixService } from "@/lib/prix";
import { remplir } from "@/lib/outils/messages";
import { ECRITURES_REFERENCE_AN } from "@/lib/tarifs";
import { hrefFor } from "@/lib/routes";
import { isLocale } from "@/lib/site";
import { typo } from "@/lib/typo";

const CARTES = ["service-comptabilite", "service-salaires", "service-tva", "service-creation-entreprise", "service-fiscalite-entreprises", "service-impots-particuliers"] as const;
const ID = "accueil";
type Props = { params: Promise<{ locale: string }> };

async function itemFor(params: Props["params"]) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return getItem(locale, ID);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return pageMetadata(await itemFor(params));
}

export default async function Home({ params }: Props) {
  const item = await itemFor(params);
  const locale = item.locale;
  const t = getT(locale);
  const guides = ["guide-creer-sarl-geneve", "guide-tva-immatriculation", "guide-secteur-fiduciaire-chiffres"]
    .map((id) => loadAll().find((g) => g.locale === locale && g.id === id && g.indexable)).filter((g): g is NonNullable<typeof g> => !!g);
  const compta = prixService("service-comptabilite");
  return (
    <Shell locale={locale} route="accueil"><main id="contenu">
      <section className="open home-open">
        <div className="wrap">
          <h1 className="d-hero">{typo(locale, item.h1)}</h1>
          <div>
            <p className="lede">{typo(locale, t("ui:accueil.lede"))}</p>
            {compta.kind !== "quote" && (
              <p className="hero-sum"><span>{t("ui:accueil.hook")}</span> <strong>{compta.kind === "from" ? `${t("ui:price.from")} ` : ""}<span className="amount">CHF{"\u00a0"}{chf(compta.min)}</span> {remplir(t("ui:accueil.hookPer"), { n: String(ECRITURES_REFERENCE_AN) })}</strong></p>
            )}
            <div className="acts" data-dock-sentinel>
              <a className="btn btn--paper" href={hrefFor("contact", locale)}>{t("ui:accueil.heroCta")}</a>
              <a className="more" href={hrefFor("outil-estimation-honoraires", locale)}>{toolName(locale, "outil-estimation-honoraires").name}</a>
            </div>
          </div>
          {/* Écran fictif de l'espace client (pièces reçues, déclaration fiscale en cours) : colonne droite sur bureau, sous les
              actions sur mobile ; remplace la section espace client plus bas sur la page (Sam, 22.12 : moins de texte). */}
          <MaquetteAccueil locale={locale} />
        </div>
      </section>

      <section className="sec" id="prestations">
        <div className="wrap">
          <div className="grid sec-title"><div className="c-1-7"><h2 className="d-2">{t("ui:accueil.svcTitle")}</h2></div></div>
          <Toc locale={locale} ids={CARTES} prices={false} />
          <p className="home-svc-links"><a className="more" href={hrefFor("services", locale)}>{t("ui:page.allServices")}</a> <a className="home-odoo" href={hrefFor("service-odoo", locale)}>{t("ui:accueil.trust4")}</a></p>
        </div>
      </section>

      <section className="sec" id="mandat">
        <div className="wrap grid">
          <div className="c-1-4 stick"><h2 className="d-2">{t("ui:accueil.stepsTitle")}</h2></div>
          <div className="c-5-12">
            <ol className="steps">
              <li><div><p>{typo(locale, t("ui:accueil.step1"))}</p></div></li>
              <li><div><p>{typo(locale, t("ui:accueil.step2"))} <a href={hrefFor("tarifs", locale)}>{t("ui:accueil.trust1")}</a></p></div></li>
              <li><div><p>{typo(locale, t("ui:accueil.step3"))}</p></div></li>
            </ol>
          </div>
        </div>
      </section>

      <section className="sec sec--plate">
        <div className="wrap">
          <h2 className="d-2">{t("ui:accueil.toolsTitle")}</h2><p className="muted" style={{ margin: "12px 0 24px" }}>{typo(locale, t("ui:accueil.toolsLede"))}</p><ToolIndex locale={locale} />
          {/* Guides liés aux décisions les plus fréquentes (revue du 23.12 : aucun accès éditorial depuis l'accueil). */}
          {guides.length > 0 && <div className="home-guides">
            <h3>{t("ui:accueil.guidesTitle")}</h3>
            <ul>{guides.map((g) => <li key={g.id}><a href={g.path}>{typo(locale, g.h1)}</a></li>)}</ul>
          </div>}
        </div>
      </section>

      <section className="ask" id="demande">
        <div className="wrap">
          <div>
            <h2 className="d-2">{t("ui:accueil.askTitle")}</h2>
            <p style={{ marginTop: 12 }}>{typo(locale, t("ui:accueil.askText"))}</p>
          </div>
          <div><a className="btn btn--paper" href={hrefFor("contact", locale)}>{t("ui:accueil.askCta")}</a></div>
        </div>
      </section>
    </main></Shell>
  );
}

