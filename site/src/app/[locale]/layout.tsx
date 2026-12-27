import { BRAND_ICONS, BRAND_MANIFEST, BRAND_THEME } from "@/lib/brand";
import "../globals.css";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { AnalyticsHead, GA4_ID } from "@/components/site/analytics-head";
import { ConsentBanner } from "@/components/site/consent";
import { PosthogLoader } from "@/components/site/posthog-loader";
import { HautDePage } from "@/components/site/haut-de-page";
import { POSTHOG_ACTIF } from "@/lib/posthog";
import { getT } from "@/lib/i18n";
import { siteGraph } from "@/lib/jsonld";
import { hrefFor } from "@/lib/routes";
import { isLocale, LOCALES, SITE_NAME, SITE_URL } from "@/lib/site";

/* Mise en page racine par langue : <html lang>, polices (préchargement de Newsreader seulement, police du titre LCP),
   amorçage GA4/consentement, JSON-LD du site. Le cadre commun (Shell) est posé par chaque page, qui connaît sa route.
   Pas de gabarit de titre : chaque page porte son titre complet (marque une seule fois). */
export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((locale) => ({ locale }));

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return {
    metadataBase: new URL(SITE_URL),
    applicationName: SITE_NAME,
    manifest: BRAND_MANIFEST,
    icons: BRAND_ICONS,
    openGraph: { siteName: SITE_NAME, type: "website", images: [{ url: `/og/og-${isLocale(locale) ? locale : "fr"}.png`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" },
  };
}
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: BRAND_THEME };

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getT(locale);
  return (
    <html lang={locale}>
      <head>
        <link rel="preload" href="/fonts/newsreader-var.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/public-sans-var.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <AnalyticsHead />
      </head>
      <body>
        <HautDePage />
        {children}
        <ConsentBanner
          enabled={Boolean(GA4_ID) || POSTHOG_ACTIF}
          l={{
            aria: t("ui:consent.aria"), text: t("ui:consent.text"), more: t("ui:consent.more"), moreHref: hrefFor("cookies", locale),
            accept: t("ui:consent.accept"), refuse: t("ui:consent.refuse"), settings: t("ui:consent.settings"), analytics: t("ui:consent.analytics"), posthog: POSTHOG_ACTIF ? t("ui:consent.posthog") : "", save: t("ui:consent.save"),
          }}
        />
        <PosthogLoader />
        <JsonLd data={siteGraph()} />
      </body>
    </html>
  );
}
