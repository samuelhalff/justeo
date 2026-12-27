import { abs, SITE_NAME, SITE_URL } from "./site.ts";

/* JSON-LD : Organization « Justeo » seule (docs/DECISIONS.md, identité révisée du 22.12.2026) : ni raison
   sociale, ni société liée, ni adresse postale. */
export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const CONTACT_EMAIL = "info@justeo.ch";

export function siteGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": ORG_ID, name: SITE_NAME, url: abs("/"), email: CONTACT_EMAIL },
      { "@type": "WebSite", "@id": WEBSITE_ID, name: SITE_NAME, url: abs("/"), publisher: { "@id": ORG_ID } },
    ],
  };
}

/* Sérialisation sûre dans <script type="application/ld+json"> (pas de « </script> » possible). */
export const jsonLdString = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
