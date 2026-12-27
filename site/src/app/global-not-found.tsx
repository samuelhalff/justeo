import "./globals.css";
import type { Metadata, Viewport } from "next";
import { GA4_ID } from "@/components/site/analytics-head";
import { ConsentBanner } from "@/components/site/consent";
import { Shell } from "@/components/site/shell";
import { POSTHOG_ACTIF } from "@/lib/posthog";
import { getT } from "@/lib/i18n";
import { hasLocale, hrefFor } from "@/lib/routes";
import { LANGUAGE_NAMES, LOCALES, SITE_NAME, SITE_URL } from "@/lib/site";

/* Page 404 unique (out/404.html), servie par nginx avec le statut 404 pour toute adresse inconnue, quelle que soit la
   langue. Dans le cadre normal du site (en-tête, pied de page, critique design 2026-12-22) : texte français, trois
   liens de reprise (Tarifs, Services, Contact), puis les mêmes liens dans chaque autre langue, et bandeau de
   consentement (réglages des cookies accessibles). Jamais indexée. */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { absolute: `Page introuvable | ${SITE_NAME}` },
  robots: { index: false, follow: true },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

const liens = (l: (typeof LOCALES)[number]) => {
  const t = getT(l);
  const labels = { tarifs: t("ui:nav.tarifs"), services: t("ui:nav.services"), contact: t("ui:nav.contact") };
  return (["tarifs", "services", "contact"] as const).filter((id) => hasLocale(id, l)).map((id) => ({ href: hrefFor(id, l), label: labels[id] }));
};
const titre = (l: (typeof LOCALES)[number]) => {
  const t = getT(l);
  return t("ui:nf.title");
};

export default function GlobalNotFound() {
  const t = getT("fr");
  return (
    <html lang="fr">
      <head>
        <link rel="preload" href="/fonts/newsreader-var.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <Shell locale="fr">
          <main id="contenu" className="nf">
            <div className="wrap grid">
              <div className="c-1-7">
                <h1 className="d-1" data-dock-sentinel="">{t("ui:nf.title")}</h1>
                <p className="lede">{t("ui:nf.text")}</p>
                <ul className="nf-links">{liens("fr").map((x) => <li key={x.href}><a className="more" href={x.href}>{x.label}</a></li>)}</ul>
              </div>
              <nav className="c-9-12 side nf-langs" aria-label={t("ui:nf.otherLangs")}>
                <b>{t("ui:nf.otherLangs")}</b>
                <dl>
                  {LOCALES.filter((l) => l !== "fr").map((l) => (
                    <div key={l} lang={l}>
                      <dt>{LANGUAGE_NAMES[l]}</dt>
                      <dd>{titre(l)}. {liens(l).map((x, i) => <span key={x.href}>{i > 0 && " · "}<a href={x.href}>{x.label}</a></span>)}</dd>
                    </div>
                  ))}
                </dl>
              </nav>
            </div>
          </main>
        </Shell>
        {/* « Paramètres des cookies » du pied de page doit fonctionner ici aussi (revue Codex design n° 3). */}
        <ConsentBanner
          enabled={Boolean(GA4_ID) || POSTHOG_ACTIF}
          l={{
            aria: t("ui:consent.aria"), text: t("ui:consent.text"), more: t("ui:consent.more"), moreHref: hrefFor("cookies", "fr"),
            accept: t("ui:consent.accept"), refuse: t("ui:consent.refuse"), settings: t("ui:consent.settings"), analytics: t("ui:consent.analytics"), posthog: POSTHOG_ACTIF ? t("ui:consent.posthog") : "", save: t("ui:consent.save"),
          }}
        />
      </body>
    </html>
  );
}
